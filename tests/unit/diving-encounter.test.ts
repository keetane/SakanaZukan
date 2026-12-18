import {describe,it,expect,vi} from 'vitest';
import {drawDivingEncounter} from '../../src/features/fishing/divingEncounter';
import {candidates,catchRank,drawCatch} from '../../src/features/fishing/catch';
import {divingAppearance} from '../../src/data/divingAppearance';
import {FishingGame} from '../../src/features/fishing/game';
import config from '../../src/data/diving.json';
import settings from '../../src/data/settings.json';
import type {FishCatch} from '../../src/types';
const score={correct:100,incorrect:0,points:100};
describe('consecutive diving encounters',()=>{
 it.each([0,.2,.999999])('never repeats species or appearance with constant RNG %s',value=>{
  let last:string|null=null;
  const rng=vi.fn(()=>value);
  for(let i=0;i<100;i++){
   const next:FishCatch=drawDivingEncounter(score,60,'JP1',last,rng)!;
   expect(next.fishId).not.toBe(last);
   if(last)expect(divingAppearance(next.fishId)).not.toBe(divingAppearance(last));
   expect(candidates('diving',catchRank('JP1',100)).map(f=>f.id)).toContain(next.fishId);
   last=next.fishId;
  }
  expect(rng).toHaveBeenCalledTimes(200);
 });
 it('keeps the first draw and remaining relative weights, sizes and rank restrictions',()=>{
  expect(drawDivingEncounter(score,60,'JP1',null,()=>.2)).toEqual(drawCatch(score,60,'JP1','diving',()=>.2).catch);
  const last='mesocentrotus-nudus',s={correct:1,incorrect:0,points:1};
  const excluded=candidates('diving',1).filter(f=>divingAppearance(f.id)===divingAppearance(last)).map(f=>f.id);
  for(const value of [0,.1,.3,.7,.999999])expect(drawDivingEncounter(s,60,'JP1',last,()=>value)).toEqual(drawCatch(s,60,'JP1','diving',()=>value,excluded).catch);
 });
 it('keeps the special starfish outcome and hides an exhausted eligible pool without retry loops',()=>{
  for(const s of [{correct:0,incorrect:0,points:0},{correct:1,incorrect:20,points:0}])expect(drawDivingEncounter(s,60,'JP1','mesocentrotus-nudus',()=>0)?.fishId).toBe('starfish');
  const ids=[...config.speciesIds],rng=vi.fn(()=>0);
  try{config.speciesIds.splice(0,config.speciesIds.length,'mesocentrotus-nudus');expect(drawDivingEncounter(score,60,'JP1','mesocentrotus-nudus',rng)).toBeNull();expect(rng).not.toHaveBeenCalled();}
  finally{config.speciesIds.splice(0,config.speciesIds.length,...ids);}
 });
 it('changes only on full completion, remembers through pauses/misses and confirms one final candidate',()=>{
  let now=0;const g=new FishingGame({spotId:'diving',levelId:'EN3',durationSeconds:30,mode:'normal'},{},()=>now,()=>.2,'no-repeat');
  g.start();now=settings.animationMs.casting+settings.animationMs.waitingForBite;g.advance();
  let last:string|null=null;
  for(let i=0;i<20;i++){
   const before=g.previewCatch,n=g.completedQuestions;
   g.key({key:g.engine.remaining[0]});expect(g.completedQuestions).toBe(n);expect(g.previewCatch).toBe(before);
   g.key({key:g.engine.remaining[0]==='z'?'x':'z'});expect(g.previewCatch).toBe(before);expect(g.score.combo).toBe(0);
   g.pause();g.key({key:g.engine.remaining[0]});expect(g.previewCatch).toBe(before);g.resume();
   while(g.completedQuestions===n)g.key({key:g.engine.remaining[0]});
   const id=g.previewCatch!.fishId;expect(id).not.toBe(last);if(last)expect(divingAppearance(id)).not.toBe(divingAppearance(last));last=id;
   expect(g.session).toBeNull();
  }
  const final=g.previewCatch;now+=31000;g.advance();expect(g.session!.catch).toEqual(final);
  const session=g.session;g.advance();expect(g.session).toBe(session);expect(g.session!.comboUnit).toBe('question');
  expect(g.session).not.toHaveProperty('lastEncounterFishId');
 });
});
