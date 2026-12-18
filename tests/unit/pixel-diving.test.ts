import {describe,it,expect,vi} from 'vitest';
import {DivingAnimation,divingTarget} from '../../src/rendering/pixel2d/DivingAnimation';
import type {SceneSnapshot} from '../../src/rendering/immersive/SceneController';
import {FishingGame} from '../../src/features/fishing/game';
import {collection,recordSession} from '../../src/features/statistics/aggregate';
import {newProfile} from '../../src/storage/repository';
import art from '../../src/data/pixelDiving.json';
import {fishById,candidates} from '../../src/features/fishing/catch';
const snap=(s:Partial<SceneSnapshot>={}):SceneSnapshot=>({phase:'playing',points:10,correct:10,incorrect:0,combo:10,reel:10,completedQuestions:10,paused:false,...s});
function run(a:DivingAnimation,s:SceneSnapshot,seconds:number){for(let t=0;t<seconds;t+=.02)a.update(s,.02);}
describe('diving animation is a read-only presentation',()=>{
 it('keeps swimming across completed questions and retracts on mistakes',()=>{
  const a=new DivingAnimation();a.update(snap(),.02);a.update(snap({completedQuestions:11}),.02);expect(a.phase).toBe('swim');for(let n=12;n<30;n++){a.update(snap({completedQuestions:n}),.02);expect(a.phase).toBe('swim');}run(a,snap({completedQuestions:11}),1);expect(a.phase).toBe('swim');a.update(snap({completedQuestions:11,incorrect:1}),.02);expect(a.mistake).toBeGreaterThan(.9);expect(a.phase).toBe('swim');run(a,snap({completedQuestions:11,incorrect:1}),1);expect(a.mistake).toBeLessThan(.1);
 });
 it('aims, thrusts, contacts, retrieves and finishes only on the existing landing phase',()=>{
  const a=new DivingAnimation(),s=snap({phase:'landing',catchFishId:'mesocentrotus-nudus'});a.update(s,.02);expect(a.phase).toBe('aim');expect(a.target?.asset).toBe('sea_urchin_black');run(a,s,.30);expect(a.phase).toBe('thrust');run(a,s,.40);expect(a.phase).toBe('recover');expect(a.thrust).toBe(1);run(a,s,1);expect(a.phase).toBe('caught');expect(a.recovery).toBe(1);
 });
 it('freezes every animation field while paused, including landing, and resumes the same target',()=>{
  const a=new DivingAnimation(),s=snap({phase:'landing',catchFishId:'octopus-sinensis'});a.update(s,.02);run(a,s,.4);const before=JSON.stringify(a);run(a,{...s,paused:true},10);expect(JSON.stringify(a)).toBe(before);run(a,s,.4);expect(a.phase).toBe('recover');expect(a.targetFishId).toBe('octopus-sinensis');
 });
 it('accepts frozen snapshots and preserves identity of reduced-motion input',()=>{const s=Object.freeze(snap({previewFishId:'turbo-sazae'})),a=new DivingAnimation(true);run(a,s,2);expect(a.reduced).toBe(true);expect(a.target?.asset).toBe('turban_shell_sazae');expect(s).toEqual(snap({previewFishId:'turbo-sazae'}));});
 it('maps existing IDs only, supports all seven independent images and never calls a starfish an urchin',()=>{
  expect(new Set(art.ambient.map(a=>a.asset)).size).toBe(7);for(const id of Object.keys(art.bySpecies))expect(fishById.has(id)).toBe(true);expect(divingTarget('starfish')).toBeNull();expect(divingTarget(null)).toBeNull();expect(divingTarget()).toBeNull();expect(divingTarget('panulirus-japonicus')?.asset).toBe('spiny_lobster');expect(divingTarget('epinephelus-akaara')).toEqual({asset:'parrotfish_tropical',representation:'generic'});expect(candidates('diving',5).some(f=>f.id==='panulirus-japonicus')).toBe(false);
 });
 it('leaves identical input, mistakes, RNG, combo, final catch and collection unchanged',()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-12T08:00:00Z'));
  try{let t=0;const options={spotId:'diving' as const,levelId:'EN1' as const,durationSeconds:30 as const,mode:'normal' as const};const a=new FishingGame(options,{},()=>t,()=>.2,'same'),b=new FishingGame(options,{},()=>t,()=>.2,'same'),d=new DivingAnimation();a.start();b.start();t=2300;a.advance();b.advance();
   for(let i=0;i<80;i++){const key=i===20?'!':a.engine.remaining[0];a.key({key});b.key({key});d.update(Object.freeze(snap({...a.score,phase:a.phase,completedQuestions:a.completedQuestions,previewFishId:a.previewCatch?.fishId})),.06);}
   // Supply the same preview candidate to both synthetic games; its private stream is intentionally independent.
   b.previewCatch=structuredClone(a.previewCatch);t+=31000;a.advance();b.advance();run(d,snap({...a.score,phase:a.phase,catchFishId:a.session!.catch.fishId}),2);expect(a.session).toEqual(b.session);expect(collection(recordSession(newProfile('test','fish'),a.session!).sessions)).toEqual(collection(recordSession(newProfile('test','fish'),b.session!).sessions));
  }finally{vi.useRealTimers();}
 });
});
