import {describe,it,expect,vi} from 'vitest';
import {SceneController,sceneRandom,visualProgress,type SceneSnapshot} from '../../src/rendering/immersive/SceneController';
import {qualityPreset,resolveQuality,isQuality,FrameMetrics} from '../../src/rendering/immersive/QualityManager';
import {newProfile,emptySave,validateSave,migrate} from '../../src/storage/repository';
import {FishingGame} from '../../src/features/fishing/game';
import {createRandomStream} from '../../src/utils/random';
import * as THREE from 'three';
import {FishingRig} from '../../src/rendering/immersive/FishingRig';
import {AssetManager} from '../../src/rendering/immersive/AssetManager';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const state=(overrides:Partial<SceneSnapshot>={}):SceneSnapshot=>({phase:'playing',points:0,correct:0,incorrect:0,combo:0,reel:0,paused:false,...overrides});
describe('reel winding and hand contact',()=>{
 it('winds in the corrected direction, reverses on a mistake and keeps the hand with the knob',()=>{
  const assets=new AssetManager(),camera=new THREE.PerspectiveCamera(),rig=new FishingRig(camera,assets),c=new SceneController('rocks');
  const crank=rig.root.getObjectByName('reel-crank')!,rotor=rig.root.getObjectByName('reel-rotor')!,knob=rig.root.getObjectByName('reel-knob')!,hand=rig.root.getObjectByName('left-hand')!;
  try{
   rig.update(c);camera.updateMatrixWorld(true);const before=knob.getWorldPosition(new THREE.Vector3());
   c.reelAngle=.6;rig.update(c);camera.updateMatrixWorld(true);
   expect(crank.rotation.x).toBeLessThan(0);expect(rotor.rotation.z).toBeLessThan(crank.rotation.x);
   expect(knob.getWorldPosition(new THREE.Vector3()).z).toBeGreaterThan(before.z);
   const wound=crank.rotation.x;c.reelAngle=.3;rig.update(c);expect(crank.rotation.x).toBeGreaterThan(wound);
   for(const angle of [0,.5,1,2,3,4,5,6,14]){c.reelAngle=angle;rig.update(c);camera.updateMatrixWorld(true);expect(hand.getWorldPosition(new THREE.Vector3()).distanceTo(knob.getWorldPosition(new THREE.Vector3()))).toBeCloseTo(Math.hypot(.022,.012,.015),5);}
  }finally{assets.dispose();}
 });
});
describe('rendering state is presentation only',()=>{
 it('has bounded monotonic visual progress without a score cap',()=>{expect(visualProgress(-2)).toBe(0);expect(visualProgress(0)).toBe(0);expect(visualProgress(10)).toBeLessThan(visualProgress(100));expect(visualProgress(100000)).toBeLessThanOrEqual(1);});
 it('accumulates a burst of accepted reel movement without a per-letter queue',()=>{const c=new SceneController('rocks');c.update(state(),.016);c.update(state({points:150,correct:100,combo:100,reel:100}),.016);expect(c.reelTarget).toBeCloseTo(42);expect(c.reelAngle).toBeGreaterThan(0);expect(c.reelAngle).toBeLessThan(42);expect(c.splash).toBeGreaterThan(0);for(let i=0;i<200;i++)c.update(state({points:150,correct:100,combo:100,reel:100}),.016);expect(c.reelAngle).toBeCloseTo(42,4);});
 it('rewinds for a scored mistake and stops reacting once score is zero',()=>{const c=new SceneController('rocks');c.update(state(),.016);c.update(state({points:1,correct:1,reel:1}),.016);const target=c.reelTarget;c.update(state({incorrect:1,correct:1,reel:0}),.016);expect(c.reelTarget).toBeLessThan(target);expect(c.impulse).toBeLessThan(0);for(let i=0;i<200;i++)c.update(state({incorrect:1+i,correct:1,reel:0}),.016);expect(c.progress).toBeGreaterThanOrEqual(0);expect(c.reelTarget).toBe(0);expect(Math.abs(c.impulse)).toBeLessThan(.001);});
 it('freezes time, tension and reel while paused',()=>{const c=new SceneController('rocks');c.update(state({points:40,correct:30,reel:30}),.016);const before=[c.time,c.reelAngle,c.tension,c.phaseTime];for(let i=0;i<10;i++)c.update(state({points:40,correct:30,reel:30,paused:true}),1);expect([c.time,c.reelAngle,c.tension,c.phaseTime]).toEqual(before);});
 it('does not wind autonomously during idle input',()=>{const c=new SceneController('rocks');c.update(state(),.016);for(let i=0;i<120;i++)c.update(state(),.016);expect(c.reelAngle).toBe(0);expect(c.progress).toBe(0);});
 it('uses reproducible rendering randomness independently of the game stream',()=>{const a=sceneRandom(5),b=sceneRandom(5),c=sceneRandom(7);expect(Array.from({length:20},()=>a())).toEqual(Array.from({length:20},()=>b()));expect(c()).not.toBe(a());});
 it('uses a private game stream even when Three UUIDs consume global randomness',()=>{const a=createRandomStream(91),b=createRandomStream(91);for(let i=0;i<200;i++){const n=a();for(let j=0;j<100;j++)Math.random();expect(b()).toBe(n);expect(n).toBeGreaterThanOrEqual(0);expect(n).toBeLessThan(1);}const spy=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('global randomness leaked');});try{const game=new FishingGame({spotId:'rocks',levelId:'JP1',durationSeconds:30,mode:'normal'});expect(game.engine.question.levelId).toBe('JP1');}finally{spy.mockRestore();}});
 it('observing a game thousands of times does not mutate rules or consume RNG',()=>{let time=0,calls=0;const game=new FishingGame({spotId:'rocks',levelId:'JP1',durationSeconds:30,mode:'normal'},{},()=>time,()=>{calls++;return .5;},'render-observed');game.start();time=5200;game.advance();const before=JSON.stringify(game.score),rngCalls=calls,c=new SceneController('rocks');for(let i=0;i<2000;i++)c.update(state({phase:game.phase,points:game.score.points,reel:game.reel}),.016);expect(JSON.stringify(game.score)).toBe(before);expect(calls).toBe(rngCalls);expect(game.phase).toBe('ready');expect(game.session).toBeNull();});
 it('can skip only a confirmed landing without redrawing the catch',()=>{let time=0;const game=new FishingGame({spotId:'pier',levelId:'JP1',durationSeconds:30,mode:'normal'},{},()=>time,()=>.5,'skip');game.start();time=5200;game.advance();game.key({key:game.engine.remaining[0]});expect(game.skipLanding()).toBe(false);time=36200;game.advance();const result=game.session;expect(game.skipLanding()).toBe(true);expect(game.session).toBe(result);expect(game.phase).toBe('result');expect(game.skipLanding()).toBe(false);});
 it('keeps cast/splash/landing on the existing phase machine',()=>{const c=new SceneController('rocks');c.update(state({phase:'casting'}),.06);expect(c.cast).toBeGreaterThan(0);c.update(state({phase:'waitingForBite'}),.016);expect(c.splash).toBeGreaterThan(.9);expect(c.cast).toBe(1);c.update(state({phase:'landing'}),.06);expect(c.landing).toBeGreaterThan(0);});
 it('finishes the lift in 1.8 seconds and holds the caught pose during the extra two seconds',()=>{const c=new SceneController('rocks');for(let i=0;i<31;i++)c.update(state({phase:'landing'}),.06);expect(c.landing).toBe(1);for(let i=0;i<30;i++)c.update(state({phase:'landing'}),.06);expect(c.landing).toBe(1);});
});
describe('quality and legacy save boundary',()=>{
 it('resolves defaults and limits expensive features on light',()=>{expect(resolveQuality('auto',1,8)).toBe('standard');expect(resolveQuality('auto',3,8)).toBe('light');expect(resolveQuality('high',3,2)).toBe('high');expect(qualityPreset('light').reflectionSize).toBe(0);expect(qualityPreset('light').fps).toBe(30);});
 it('retains old profiles without rendering settings and validates new settings',()=>{const p=newProfile('A','fish'),old={...emptySave(),profiles:[p],activeProfileId:p.id};expect(migrate(old)).toEqual(old);for(const q of ['auto','high','standard','light'] as const){const data=structuredClone(old);data.profiles[0].settings.renderQuality=q;data.profiles[0].settings.reducedMotion=true;expect(validateSave(data)).toBe(true);}});
 it.each([null,{},'ultra',1])('rejects unknown quality %s without migrating over it',q=>{expect(isQuality(q)).toBe(false);const p=newProfile('A','fish');(p.settings as any).renderQuality=q;expect(validateSave({...emptySave(),profiles:[p]})).toBe(false);});
 it('rejects malformed reduced motion preference',()=>{const p=newProfile('A','fish');(p.settings as any).reducedMotion='false';expect(validateSave({...emptySave(),profiles:[p]})).toBe(false);});
 it('measures frame timings without retaining an unbounded history',()=>{const m=new FrameMetrics();for(let i=0;i<1000;i++)m.add(1000/60);expect(m.summary().samples).toBe(240);expect(m.summary().fps).toBeCloseTo(60);expect(m.summary().frameP95).toBeCloseTo(1000/60);});
});

describe('bundled environment provenance',()=>{
 it('matches every reviewed CC0 texture and model byte-for-byte',()=>{const source=JSON.parse(fs.readFileSync('docs/3d-asset-provenance.json','utf8'));expect(source.license).toBe('CC0-1.0');expect(source.model.license).toBe('CC0-1.0');const files=[...source.files,...source.model.files];expect(files).toHaveLength(8);for(const f of files){const data=fs.readFileSync(f.local);expect(data.byteLength).toBe(f.bytes);expect(createHash('sha256').update(data).digest('hex')).toBe(f.sha256);}expect(files.reduce((s:number,f:any)=>s+f.bytes,0)).toBeLessThan(20_000_000);});
 it('allows only listed local glTF buffer and image URIs',()=>{const source=JSON.parse(fs.readFileSync('docs/3d-asset-provenance.json','utf8')),gltf=JSON.parse(fs.readFileSync('public/assets/environment/rock-face-01/rock_face_01_1k.gltf','utf8'));expect(gltf.extensionsUsed??[]).toEqual([]);for(const entry of [...gltf.buffers,...gltf.images]){expect(entry.uri).not.toMatch(/^(https?:|data:|\/)|\.\./);expect(source.model.files.some((f:any)=>f.local==='public/assets/environment/rock-face-01/'+entry.uri)).toBe(true);}});
});
