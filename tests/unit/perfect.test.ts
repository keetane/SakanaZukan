import {describe,it,expect} from 'vitest';
import {isPerfect} from '../../src/features/fishing/perfect';
import {drawCatch,fishById,candidates} from '../../src/features/fishing/catch';
import {FishingGame} from '../../src/features/fishing/game';
import {createRandomStream} from '../../src/utils/random';
describe('perfect reward',()=>{
 it('requires positive input and zero real errors, not rounded accuracy',()=>{
  expect(isPerfect({correct:0,incorrect:0})).toBe(false);
  expect(isPerfect({correct:1,incorrect:0})).toBe(true);
  expect(isPerfect({correct:10000,incorrect:1})).toBe(false);
 });
 it('increases high-rarity probability with the same score and eligible fish',()=>{
  const score={correct:200,incorrect:0,points:200};
  for(const spot of ['pier','diving','offshore','deep'] as const){
   const rng=createRandomStream(7),boostRng=createRandomStream(7);let normal=0,boost=0;
   for(let i=0;i<4000;i++){
    const a=drawCatch(score,30,'JP1',spot,rng),b=drawCatch(score,30,'JP1',spot,boostRng,[],true);
    expect(b.catchRank).toBe(a.catchRank);expect(candidates(spot,b.catchRank!).some(f=>f.id===b.catch.fishId)).toBe(true);
    normal+=fishById.get(a.catch.fishId)!.rarity;boost+=fishById.get(b.catch.fishId)!.rarity;
   }
   expect(boost).toBeGreaterThan(normal);
  }
 });
 it('never grants a bonus to errors or no input',()=>{
  for(const score of [{correct:0,incorrect:0,points:0},{correct:100,incorrect:1,points:100}])expect(drawCatch(score,30,'JP1','pier',()=>.6,[],true)).toEqual(drawCatch(score,30,'JP1','pier',()=>.6));
 });
 it.each(['pier','diving'] as const)('applies exactly once at completion in %s',spotId=>{
  let now=0;const g=new FishingGame({spotId,levelId:'JP1',durationSeconds:30,mode:'normal'},{},()=>now,createRandomStream(8));
  g.start();now=2200;g.advance();g.key({key:g.engine.remaining[0]});now+=31000;g.advance();
  expect(g.session!.perfectBonusApplied).toBe(true);const result=g.session;g.advance();expect(g.session).toBe(result);
 });
});
