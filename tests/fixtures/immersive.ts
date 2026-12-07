import {FishingScene} from '../../src/rendering/immersive/FishingScene';
import type {SceneSnapshot} from '../../src/rendering/immersive/SceneController';
const snapshot:SceneSnapshot={phase:'playing',points:40,correct:30,incorrect:0,combo:10,reel:30,paused:false};
const host=document.getElementById('scene')!;
const scene=new FishingScene(host,'rocks','high',()=>snapshot);
await scene.prepare();scene.startLoop();
Object.assign(window,{fixtureScene:scene,fixtureSnapshot:snapshot});
