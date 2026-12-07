import { describe, it, expect } from "vitest";
import { LevelAssessment, assessmentConfig, trackLevels, settledLevel, recordAssessment, defaultPracticeLevel } from "../../src/features/assessment/assessment";
import { validAssessment } from "../../src/storage/assessment";
import { emptySave, newProfile, validateSave, migrate, LocalRepository, STORAGE_KEY } from "../../src/storage/repository";
import { FishingGame } from "../../src/features/fishing/game";
import { recordSession } from "../../src/features/statistics/aggregate";
import type { Language, Duration, AssessmentRecord, AssessmentResponse, LevelId } from "../../src/types";
const setup = (track: Language = "ja", duration: Duration = 60) => {
  let time = 0; const run = new LevelAssessment(track, duration, () => time, () => 0.5, "measurement");
  run.start(); return { run, add(ms: number) { time += ms; run.advance(); } };
};
function answer(run: LevelAssessment, correct = true) {
  if (!correct) run.key({ key: [..."abcdefghijklmnopqrstuvwxyz"].find(k => !run.engine.nextKeys.includes(k))! });
  const n = run.responses.length;
  for (let guard = 0; run.responses.length === n && guard < 500; guard++) run.key({ key: run.engine.remaining[0] });
  expect(run.responses.length).toBe(n + 1);
}
function sample() { const { run, add } = setup(); answer(run); answer(run); answer(run, false); answer(run); answer(run, false); answer(run); add(60000); return run.complete()!; }
const legacy = (): AssessmentRecord => ({ id: "legacy", endedAt: "2026-12-01T00:00:00.000Z", track: "ja", criteria: { version: 1, stageSeconds: 20, minimumAccuracy: 90, minimumCorrectKeys: 15 }, stages: [{ levelId: "JP1", correct: 1, incorrect: 0, accuracy: 100, cpm: 3, minimumCpm: 30, passed: false }], recommendedLevelId: null });
describe("adaptive question assessment", () => {
  it("keeps provisional thresholds in config", () => { expect(assessmentConfig.version).toBe(4); expect(assessmentConfig.durations).toEqual([30,60,90]); expect(assessmentConfig.settlingResponses).toBe(5); expect(assessmentConfig.minimumResponses).toBe(3); });
  it.each(["ja", "en"] as const)("starts at %s level 1 and moves up/down once after completing each question", track => {
    const { run } = setup(track); const ids = trackLevels(track);
    expect(run.levelId).toBe(ids[0]); answer(run); expect(run.levelId).toBe(ids[1]);
    answer(run, false); expect(run.levelId).toBe(ids[0]);
    expect(run.responses).toEqual([{levelId: ids[0], outcome: "correct"}, {levelId: ids[1], outcome: "incorrect"}]);
    answer(run, false); expect(run.levelId).toBe(ids[0]);
    for (let i=0; i<ids.length+2; i++) answer(run);
    expect(run.levelId).toBe(ids.at(-1)); expect(run.peakIndex).toBe(ids.length-1);
  });
  it.each(["ja", "en"] as const)("keeps a partly typed %s question through multiple mistakes, then lowers once", track => {
    const {run,add}=setup(track); answer(run); answer(run);
    const engine=run.engine, level=run.levelId, count=run.responses.length;
    expect(engine.remaining.length).toBeGreaterThan(1);
    run.key({key:engine.remaining[0]}); const prefix=engine.typed, remaining=engine.remaining;
    const wrong=[..."abcdefghijklmnopqrstuvwxyz"].find(k=>!engine.nextKeys.includes(k))!;
    expect(run.key({key:wrong})).toBe("incorrect");expect(run.key({key:wrong})).toBe("incorrect");
    expect(run.engine).toBe(engine);expect(engine.typed).toBe(prefix);expect(engine.remaining).toBe(remaining);expect(run.levelId).toBe(level);expect(run.responses).toHaveLength(count);expect(run.questionHadMistake).toBe(true);
    add(1000);run.pause();add(100000);run.resume();expect(run.questionHadMistake).toBe(true);expect(run.engine).toBe(engine);
    answer(run);expect(run.levelId).toBe(trackLevels(track)[1]);expect(run.responses.at(-1)).toEqual({levelId:level,outcome:"incorrect"});expect(run.incorrect).toBe(2);expect(run.questionHadMistake).toBe(false);expect(run.engine).not.toBe(engine);
    answer(run);expect(run.levelId).toBe(level);expect(run.responses.at(-1)!.outcome).toBe("correct");
    add(59000);expect(validAssessment(run.complete())).toBe(true);
  });
  it("keeps the first question at level 1 until complete, even after several errors", () => {
    const {run}=setup();const engine=run.engine;const wrong=[..."abcdefghijklmnopqrstuvwxyz"].find(k=>!engine.nextKeys.includes(k))!;
    for(let i=0;i<5;i++)run.key({key:wrong});expect(run.engine).toBe(engine);expect(run.responses).toEqual([]);expect(run.levelId).toBe("JP1");expect(run.incorrect).toBe(5);
    answer(run);expect(run.levelId).toBe("JP1");expect(run.responses).toEqual([{levelId:"JP1",outcome:"incorrect"}]);expect(run.questionHadMistake).toBe(false);
  });
  it("does not grade or move down for an unfinished mistaken question at the deadline", () => {
    const{run,add}=setup("en");answer(run);const level=run.levelId;
    run.key({key:run.engine.remaining[0]});const wrong=[..."abcdefghijklmnopqrstuvwxyz"].find(k=>!run.engine.nextKeys.includes(k))!;run.key({key:wrong});add(60000);
    const result=run.complete()!;expect(result.responses).toHaveLength(1);expect(result.finalLevelId).toBe(level);expect(result.incorrectKeys).toBe(1);expect(result.recommendedLevelId).toBeNull();expect(validAssessment(result)).toBe(true);
    expect(run.key({key:run.engine.remaining[0]})).toBeNull();expect(result.responses).toHaveLength(1);
  });
  it("can finish after only mistyped input without fabricating an answered question", () => {
    const{run,add}=setup();const wrong=[..."abcdefghijklmnopqrstuvwxyz"].find(k=>!run.engine.nextKeys.includes(k))!;run.key({key:wrong});add(60000);
    expect(run.complete()).toMatchObject({criteria:{version:4},responses:[],correctKeys:0,incorrectKeys:1,finalLevelId:"JP1",recommendedLevelId:null});expect(validAssessment(run.complete())).toBe(true);
  });
  it.each([30,60,90] as const)("uses one %s-second clock, starting on the first accepted input", duration => {
    const { run, add } = setup("ja", duration); add(120000); expect(run.phase).toBe("waiting"); expect(run.clock.elapsed).toBe(0);
    answer(run); add(1000); answer(run, false); expect(run.clock.remaining).toBe(duration*1000-1000);
    add(duration*1000-1001); expect(run.phase).toBe("playing"); add(1); expect(run.phase).toBe("complete");
    const n=run.correct; expect(run.key({key:"a"})).toBeNull(); expect(run.correct).toBe(n); expect(run.complete()).toBe(run.complete()); expect(validAssessment(run.complete())).toBe(true);
  });
  it("uses the late median rather than peak/final, with a conservative even middle", () => {
    const result=sample(); expect(result.peakLevelId).toBe("JP3"); expect(result.finalLevelId).toBe("JP3"); expect(result.recommendedLevelId).toBe("JP2");
    const criteria={settlingResponses:5, minimumResponses:3};
    const responses = (["JP1","JP2","JP3","JP4","JP5","JP4","JP3","JP2","JP1"] as LevelId[]).map(levelId => ({levelId,outcome:"correct" as const}));
    expect(settledLevel(responses,criteria,"ja")).toBe("JP3");
    expect(settledLevel(responses.slice(0,4),criteria,"ja")).toBe("JP2");
    expect(settledLevel(responses.slice(0,2),criteria,"ja")).toBeNull();
  });
  it("can save an incomplete first question as inconclusive", () => { const {run,add}=setup("en"); run.key({key:run.engine.remaining[0]}); add(60000); expect(run.complete()!.responses).toEqual([]); expect(run.complete()!.recommendedLevelId).toBeNull(); expect(validAssessment(run.complete())).toBe(true); });
  it("ignores repeat, IME, modifiers and navigation before timer start", () => {
    const {run,add}=setup(); for(const event of [{key:"a",repeat:true},{key:"a",isComposing:true},{key:"a",ctrlKey:true},{key:"a",metaKey:true},{key:"a",altKey:true},{key:"Backspace"}]) expect(run.key(event)).toBeNull();
    add(100000); expect(run.phase).toBe("waiting"); answer(run,false); expect(run.incorrect).toBe(1); expect(run.clock.elapsed).toBe(0);
  });
  it("excludes paused time while waiting and playing and requires explicit resume", () => {
    const {run,add}=setup(); run.pause(); add(100000); expect(run.key({key:"a"})).toBeNull(); run.resume(); add(100000); expect(run.phase).toBe("waiting");
    answer(run); add(5000); run.pause(); add(100000); expect(run.clock.remaining).toBe(55000); run.resume(); add(55000); expect(run.phase).toBe("complete");
  });
  it("never saves an aborted measurement", () => { const{run,add}=setup(); answer(run); run.abort(); add(100000); expect(run.complete()).toBeNull(); });
});
describe("assessment and preferred-level storage", () => {
  it("round-trips legacy and new measurements without changing old data or other captains", async () => {
    const a=newProfile("A","fish"), b=newProfile("B","whale"); delete a.assessments;
    const original={...emptySave(),activeProfileId:a.id,profiles:[a,b]}; expect(migrate(original)).toEqual(original);
    const next=recordAssessment(recordAssessment(a,legacy()),sample()); expect(next.lastLevelId).toBe("JP2"); expect(next.sessions).toEqual([]); expect(b.assessments).toEqual([]);
    expect(next.assessments![0]).toEqual(legacy()); expect(recordAssessment({...next,lastLevelId:"JP5"},sample()).lastLevelId).toBe("JP5");
    const store=new Map<string,string>(); const repo=new LocalRepository({getItem:k=>store.get(k)??null,setItem:(k,v)=>{store.set(k,v);},removeItem:k=>{store.delete(k);}});
    const saved=await repo.save({...original,profiles:[next,b]},0); expect(repo.load()).toEqual(saved);
  });
  it("keeps immediate-error v2 history unchanged alongside v1 and completed-answer v3", async () => {
    const v2=structuredClone(sample());v2.id="old-v2";v2.criteria.version=2;expect(validAssessment(v2)).toBe(true);
    const invalid=structuredClone(v2);invalid.incorrectKeys++;expect(validAssessment(invalid)).toBe(false);
    const profile=recordAssessment(recordAssessment(recordAssessment(newProfile("A","fish"),legacy()),v2),sample());
    const store=new Map<string,string>();const repo=new LocalRepository({getItem:k=>store.get(k)??null,setItem:(k,v)=>{store.set(k,v);},removeItem:k=>{store.delete(k);}});
    const saved=await repo.save({...emptySave(),activeProfileId:profile.id,profiles:[profile]},0);expect(repo.load()).toEqual(saved);expect(repo.load().profiles[0].assessments![1]).toEqual(v2);
  });
  it("rejects v3 counts that imply a completed question without any correct input", () => {
    const r=sample();r.correctKeys=r.responses.length-1;expect(validAssessment(r)).toBe(false);
  });
  it("does not replace the last level with an inconclusive measurement", () => { const p={...newProfile("A","fish"),lastLevelId:"EN3" as const}; expect(recordAssessment(p,legacy()).lastLevelId).toBe("EN3"); });
  it("restores explicit preferences and derives defaults from older records", () => {
    const p=newProfile("A","fish"); expect(defaultPracticeLevel(p)).toBe("JP1"); expect(defaultPracticeLevel({...p,assessments:[sample()]})).toBe("JP2"); expect(defaultPracticeLevel({...p,lastLevelId:"EN3",assessments:[sample()]})).toBe("EN3");
  });
  it.each(["order","outcome","duration","window","minimum","nan","negative","correct-count","incorrect-count","peak","final","recommendation","track","version"])("rejects invalid adaptive record: %s", kind => {
    const r:any=structuredClone(sample());
    if(kind==="order")r.responses[0].levelId="JP2";
    if(kind==="outcome")r.responses[0].outcome="yes";
    if(kind==="duration")r.criteria.durationSeconds=0;
    if(kind==="window")r.criteria.settlingResponses=0;
    if(kind==="minimum")r.criteria.minimumResponses=Infinity;
    if(kind==="nan")r.correctKeys=NaN;
    if(kind==="negative")r.incorrectKeys=-1;
    if(kind==="correct-count")r.correctKeys=0;
    if(kind==="incorrect-count")r.incorrectKeys=1;
    if(kind==="peak")r.peakLevelId="JP1";
    if(kind==="final")r.finalLevelId="JP1";
    if(kind==="recommendation")r.recommendedLevelId="JP7";
    if(kind==="track")r.track="en";
    if(kind==="version")r.criteria.version=999;
    expect(validAssessment(r)).toBe(false);
  });
  it("uses the latest actual play over measurement, including legacy fallback", () => {
    let time=0; const game=new FishingGame({spotId:"pier",levelId:"EN3",durationSeconds:30,mode:"normal"},{},()=>time,()=>0.5,"game");game.start();time=2100;game.key({key:game.engine.remaining[0]});time+=30000;game.advance();
    // Keep historical fixture ordering independent of the day this test runs.
    const measurement=sample();measurement.endedAt="2026-12-05T23:00:00.000Z";
    const measured=recordAssessment(newProfile("A","fish"),measurement);const played=recordSession(measured,game.session!);expect(played.lastLevelId).toBe("EN3");expect(defaultPracticeLevel(played)).toBe("EN3");
    const old={...played};delete old.lastLevelId;old.sessions[0].endedAt="2026-12-06T00:00:00.000Z";expect(defaultPracticeLevel(old)).toBe("EN3");
    expect(recordSession({...played,lastLevelId:"JP4"},game.session!).lastLevelId).toBe("JP4");
  });
  it.each([null,"JP0","EN7",{},1])("rejects invalid preferred level %s without touching storage", lastLevelId => {
    const p=newProfile("A","fish"); const data={...emptySave(),activeProfileId:p.id,profiles:[{...p,lastLevelId}]}; expect(validateSave(data)).toBe(false);
    const raw=JSON.stringify(data); const repo=new LocalRepository({getItem:()=>raw,setItem:()=>{throw Error("must not write");},removeItem:()=>{throw Error("must not delete");}}); expect(()=>repo.load()).toThrow();
  });
  it("rejects duplicate assessment IDs and malformed legacy records", () => { const p=recordAssessment(newProfile("A","fish"),sample()); p.assessments!.push(sample()); expect(validateSave({...emptySave(),profiles:[p]})).toBe(false); const old=legacy(); old.stages[0].cpm=100; expect(validAssessment(old)).toBe(false); });
  it("refuses oversized saves while preserving previous bytes", async () => {
    const store=new Map<string,string>(); const repo=new LocalRepository({getItem:k=>store.get(k)??null,setItem:(k,v)=>{store.set(k,v);},removeItem:k=>{store.delete(k);}}); const saved=await repo.save(emptySave(),0), before=store.get(STORAGE_KEY);
    await expect(repo.save({...saved,oversized:"x".repeat(20000001)} as typeof saved,saved.revision)).rejects.toMatchObject({code:"quota"}); expect(store.get(STORAGE_KEY)).toBe(before);
  });
});
