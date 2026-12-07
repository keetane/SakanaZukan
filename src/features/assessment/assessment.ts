import rawConfig from "../../data/assessment.json";
import type { AdaptiveAssessmentRecord, AssessmentRecord, AssessmentResponse, AssessmentStage, Duration, Language, LevelId, PlayerProfile, StoredAssessment } from "../../types";
import { PlayClock } from "../fishing/clock";
import { TypingEngine, type KeyLike } from "../typing/engine";
import { QuestionDeck } from "../typing/questions";
import { createRandomStream } from "../../utils/random";

export const assessmentConfig = rawConfig;
export const trackLevels = (track: Language, legacy = false) => (legacy ? rawConfig.legacyTracks[track] : rawConfig.tracks[track]) as LevelId[];
export function stagePassed(stage: Pick<AssessmentStage, "correct" | "accuracy" | "cpm" | "minimumCpm">, criteria: AssessmentRecord["criteria"]) {
  return stage.correct >= criteria.minimumCorrectKeys && stage.accuracy >= criteria.minimumAccuracy && stage.cpm >= stage.minimumCpm;
}
export function recommendedLevel(stages: AssessmentStage[], criteria: AssessmentRecord["criteria"]): LevelId | null {
  const passed = stages.filter(stage => stagePassed(stage, criteria));
  return passed.at(-1)?.levelId ?? (stages[0] && stages[0].correct + stages[0].incorrect >= criteria.minimumCorrectKeys ? stages[0].levelId : null);
}
// Use answered-question levels, not the highest transient level. For an even
// sample choose the lower middle to avoid recommending an unproven harder level.
export function settledLevel(responses: AssessmentResponse[], criteria: Pick<AdaptiveAssessmentRecord["criteria"], "settlingResponses" | "minimumResponses">, track: Language, levelIds = trackLevels(track)): LevelId | null {
  if (responses.length < criteria.minimumResponses) return null;
  const levels = levelIds;
  const tail = responses.slice(-criteria.settlingResponses).map(r => levels.indexOf(r.levelId)).sort((a, b) => a - b);
  return levels[tail[Math.floor((tail.length - 1) / 2)]];
}
export function recordAssessment(profile: PlayerProfile, result: StoredAssessment): PlayerProfile {
  if (profile.assessments?.some(record => record.id === result.id)) return profile;
  return { ...profile, assessments: [...(profile.assessments ?? []), result],
    ...(result.recommendedLevelId ? { lastLevelId: result.recommendedLevelId } : {}) };
}
export function defaultPracticeLevel(profile?: PlayerProfile): LevelId {
  if (profile?.lastLevelId) return profile.lastLevelId;
  // Older profiles had no explicit preference; recover the newest usable record.
  const records = [
    ...(profile?.sessions.map(s => ({ endedAt: s.endedAt, levelId: s.levelId })) ?? []),
    ...(profile?.assessments?.filter(a => a.recommendedLevelId).map(a => ({ endedAt: a.endedAt, levelId: a.recommendedLevelId! })) ?? []),
  ].sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt));
  return records[0]?.levelId ?? "JP1";
}
export class LevelAssessment {
  phase: "ready" | "waiting" | "playing" | "complete" | "aborted" = "ready";
  paused = false;
  index = 0;
  correct = 0;
  incorrect = 0;
  questionHadMistake = false;
  responses: AssessmentResponse[] = [];
  peakIndex = 0;
  engine: TypingEngine;
  clock: PlayClock;
  readonly criteria: AdaptiveAssessmentRecord["criteria"];
  private decks = new Map<LevelId, QuestionDeck>();
  private result: AdaptiveAssessmentRecord | null = null;
  constructor(readonly track: Language, duration: Duration = rawConfig.defaultDurationSeconds as Duration, private now = () => performance.now(), private rng = createRandomStream(), private id: string = crypto.randomUUID()) {
    this.criteria = { version: 4, levelIds: [...trackLevels(track)], durationSeconds: duration, settlingResponses: rawConfig.settlingResponses, minimumResponses: rawConfig.minimumResponses };
    this.engine = this.nextQuestion();
    this.clock = new PlayClock(duration * 1000, now);
  }
  private nextQuestion() {
    let deck = this.decks.get(this.levelId);
    if (!deck) { deck = new QuestionDeck(this.levelId, "normal", {}, this.rng); this.decks.set(this.levelId, deck); }
    return new TypingEngine(deck.next());
  }
  get levelId() { return trackLevels(this.track)[this.index]; }
  get accuracy() { return this.correct + this.incorrect ? this.correct * 100 / (this.correct + this.incorrect) : 0; }
  start() { if (this.phase === "ready") this.phase = "waiting"; }
  advance() {
    if (!this.paused && this.phase === "playing" && this.clock.expired) {
      this.clock.pause(); this.phase = "complete";
    }
  }
  key(event: KeyLike): "correct" | "incorrect" | null {
    this.advance();
    if (!["waiting", "playing"].includes(this.phase) || this.paused || !this.engine.acceptsEvent(event)) return null;
    if (this.phase === "waiting") { this.phase = "playing"; this.clock.start(); }
    const correct = this.engine.input(event.key);
    if (correct) this.correct++;
    else { this.incorrect++; this.questionHadMistake = true; }
    if (this.engine.done) {
      const passed = !this.questionHadMistake;
      this.responses.push({ levelId: this.levelId, outcome: passed ? "correct" : "incorrect" });
      this.index = Math.max(0, Math.min(trackLevels(this.track).length - 1, this.index + (passed ? 1 : -1)));
      this.peakIndex = Math.max(this.peakIndex, this.index);
      this.engine = this.nextQuestion();
      this.questionHadMistake = false;
    }
    return correct ? "correct" : "incorrect";
  }
  pause() {
    this.advance();
    if (this.paused || !["playing", "waiting"].includes(this.phase)) return;
    this.paused = true;
    if (this.phase === "playing") this.clock.pause();
  }
  resume() {
    if (!this.paused) return;
    if (this.phase === "playing") this.clock.resume();
    this.paused = false;
  }
  abort() { this.clock.pause(); this.phase = "aborted"; this.paused = false; }
  complete(): AdaptiveAssessmentRecord | null {
    if (this.phase !== "complete") return null;
    return this.result ??= {
      id: this.id, endedAt: new Date().toISOString(), track: this.track,
      criteria: { ...this.criteria }, responses: this.responses.map(r => ({ ...r })),
      correctKeys: this.correct, incorrectKeys: this.incorrect,
      finalLevelId: this.levelId, peakLevelId: trackLevels(this.track)[this.peakIndex],
      recommendedLevelId: settledLevel(this.responses, this.criteria, this.track),
    };
  }
}
