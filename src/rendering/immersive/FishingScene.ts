import * as T from 'three';
import type {SpotId} from '../../types';
import config from '../../data/rendering.json';
import style from '../../data/voxel.json';
import {VoxelParts} from './VoxelParts';
import {VoxelRig} from './VoxelRig';
import {buildVoxelWorld} from './VoxelWorld';
import {SceneController,sceneRandom,type SceneSnapshot} from './SceneController';
import {FrameMetrics,qualityPreset,type ResolvedQuality} from './QualityManager';
/** Read-only scene adapter: no game RNG, clock, input or persistence calls. */
export class FishingScene {
 readonly renderer:T.WebGLRenderer;readonly controller:SceneController;readonly camera:T.PerspectiveCamera;readonly scene=new T.Scene();readonly metrics=new FrameMetrics();
 private parts=new VoxelParts();private rig:VoxelRig;private waves:T.InstancedMesh;private drops:T.InstancedMesh;private clouds:T.Group;private terrain:T.InstancedMesh;
 private ripples=new T.Group();private float=new T.Group();private fish=new T.Group();private line:T.Line;private positions=new T.BufferAttribute(new Float32Array(33*3),3);private dummy=new T.Object3D();
 private waveData:{x:number;z:number;w:number}[]=[];private rng=sceneRandom(9572);private observer:ResizeObserver|undefined;private raf=0;private previous=0;private frame=0;private disposed=false;
 constructor(private host:HTMLElement,readonly spot:SpotId,readonly quality:ResolvedQuality,private read:()=>SceneSnapshot,reduced=false,private onFault=()=>{}){
  this.controller=new SceneController(spot,reduced);this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  try {
  this.camera=new T.PerspectiveCamera(config.fov,1,config.near,500);this.camera.position.set(0,config.spots[spot].eyeHeight,5);if(spot==='diving'){this.camera.position.y=-.8;this.camera.lookAt(0,-1.5,-20);}else this.camera.lookAt(0,1,-20);this.scene.add(this.camera);
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,qualityPreset(quality).pixelRatio));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.scene.background=new T.Color(spot==='diving'?'#398fa8':spot==='deep'?'#07142b':style.sky);this.scene.fog=new T.Fog(this.scene.background,90,220);
  this.scene.add(new T.HemisphereLight('#ffffff','#7693a0',2));const sun=new T.DirectionalLight('#fff0d4',2.1);sun.position.set(-30,55,25);this.scene.add(sun);
  const world=buildVoxelWorld(this.scene,this.parts,spot);this.clouds=world.clouds;this.terrain=world.terrain;
  const b=this.parts.box.bind(this.parts);
  b(this.scene,spot==='deep'?'#235783':style.seaDeep,0,-.13,-100,600,.2,600);
  if(spot!=='diving')b(this.scene,spot==='deep'?'#286894':style.seaNear,0,-.06,-12,120,.1,90);
  if(spot==='beach')b(this.scene,style.shallows,0,-.005,1,25,.02,10);
  const count=quality==='light'?style.waveCountLight:style.waveCount;
  this.waves=new T.InstancedMesh(this.parts.geometry,this.parts.material('#84d7e7'),count);this.waves.frustumCulled=false;this.scene.add(this.waves);
  for(let i=0;i<count;i++)this.waveData.push({x:(this.rng()-.5)*120,z:5-this.rng()*130,w:.3+this.rng()*1.7});
  b(this.float,'#f5faff',0,.12,0,.18,.22,.18);b(this.float,style.floatRed,0,.32,0,.18,.18,.18);b(this.float,'#ffd54f',0,.49,0,.055,.18,.055);this.scene.add(this.float);
  for(let i=0;i<4;i++){const r=b(this.ripples,style.foam,0,0,0,1,1,1);r.userData.side=i;}this.scene.add(this.ripples);
  b(this.fish,'#235570',0,0,0,.8,.25,.25);b(this.fish,'#235570',.48,0,0,.25,.45,.12);b(this.fish,'#235570',0,.2,0,.25,.2,.1);this.scene.add(this.fish);
  const geo=new T.BufferGeometry();geo.setAttribute('position',this.positions);this.line=new T.Line(geo,new T.LineBasicMaterial({color:'#fff9dd'}));this.line.frustumCulled=false;this.scene.add(this.line);
  this.drops=new T.InstancedMesh(this.parts.geometry,this.parts.material(style.foam),Math.min(qualityPreset(quality).particles,style.particleLimit));this.drops.frustumCulled=false;this.scene.add(this.drops);
  this.rig=new VoxelRig(this.camera,this.parts,spot==='diving');this.line.visible=this.float.visible=spot!=='diving';
  this.renderer.domElement.setAttribute('aria-hidden','true');this.renderer.domElement.addEventListener('webglcontextlost',this.lost);host.appendChild(this.renderer.domElement);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  } catch(error) {
   this.observer?.disconnect();this.releaseResources();this.renderer.domElement.removeEventListener('webglcontextlost',this.lost);this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();throw error;
  }
 }
 private lost=(e:Event)=>{e.preventDefault();cancelAnimationFrame(this.raf);if(!this.disposed)this.onFault();};
 private resize(){const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.fov=w/h<1?67:config.fov;this.camera.updateProjectionMatrix();}
 async prepare(){this.tick(0);}
 startLoop(){this.previous=performance.now();const draw=(now:number)=>{if(this.disposed)return;this.raf=requestAnimationFrame(draw);const dt=(now-this.previous)/1000;if(dt<1/qualityPreset(this.quality).fps-.002)return;this.previous=now;try{this.tick(dt);this.metrics.add(dt*1000);if(++this.frame%30===0){const m=this.metrics.summary();Object.assign(this.host.dataset,{fps:m.fps.toFixed(1),frameP95:m.frameP95.toFixed(1),triangles:String(this.renderer.info.render.triangles),drawCalls:String(this.renderer.info.render.calls),style:'voxel'});}}catch{cancelAnimationFrame(this.raf);this.onFault();}};this.raf=requestAnimationFrame(draw);}
 tick(dt:number){
  this.controller.update(this.read(),dt);const c=this.controller,time=c.reducedMotion?0:c.time;this.rig.update(c);
  this.clouds.position.x=Math.sin(time*.025)*4;
  this.waveData.forEach((v,i)=>{this.dummy.position.set(v.x, .02+Math.sin(time*1.5+i)*.012,v.z+Math.sin(time*.3+i)*.35);this.dummy.scale.set(v.w,.012,.035+v.w*.045);this.dummy.updateMatrix();this.waves.setMatrixAt(i,this.dummy.matrix);});this.waves.instanceMatrix.needsUpdate=true;
  const target=new T.Vector3(1.2+Math.sin(time)*.12,this.spot==='diving'?-1.8:.03,-14+c.progress*7),lure=target.clone();
  if(c.phase==='casting'){const p=Math.max(0,(c.cast-.3)/.7);lure.set(.5,1.7,2).lerp(target,p);lure.y+=Math.sin(p*Math.PI)*4;}
  if(c.phase==='landing')lure.lerp(new T.Vector3(.4,2,-1),c.landing);
  this.float.position.copy(lure);this.float.position.y+=Math.sin(time*2)*.055;this.float.visible=this.spot!=='diving'&&c.phase!=='idle'&&c.phase!=='landing';
  this.ripples.position.set(lure.x,.065,lure.z);this.ripples.visible=this.float.visible;const radius=.3+(1-c.splash)*.4;this.ripples.children.forEach((r,i)=>{r.position.set(i<2?(i===0?-radius:radius):0,0,i>=2?(i===2?-radius:radius):0);r.scale.set(i<2?.025:radius*2,.015,i<2?radius*2:.025);});
  for(let i=0;i<=32;i++){const u=i/32;this.positions.setXYZ(i,T.MathUtils.lerp(this.rig.tip.x,lure.x,u),T.MathUtils.lerp(this.rig.tip.y,lure.y,u)-Math.sin(u*Math.PI)*(.08+(1-c.tension)*.4),T.MathUtils.lerp(this.rig.tip.z,lure.z,u));}this.positions.needsUpdate=true;
  this.fish.visible=c.phase==='playing'||c.phase==='landing';this.fish.position.copy(lure);this.fish.position.y=c.phase==='landing'?lure.y+Math.sin(c.landing*Math.PI)*1.5:this.spot==='diving'?-1.8:.025;this.fish.position.x+=.65;this.fish.rotation.y=Math.sin(time*3)*.15;this.fish.scale.setScalar(.6+c.progress);
  const age=-Math.log(Math.max(c.splash,.001))/2.2;this.drops.visible=c.splash>.03&&!c.reducedMotion;
  for(let i=0;i<this.drops.count;i++){const a=i*2.39996,s=.5+(i%7)*.18;this.dummy.position.set(target.x+Math.cos(a)*age*s,Math.max(.02,age*(1+i%3*.4)-age*age*3),target.z+Math.sin(a)*age*s);this.dummy.scale.setScalar(.06*c.splash);this.dummy.updateMatrix();this.drops.setMatrixAt(i,this.dummy.matrix);}this.drops.instanceMatrix.needsUpdate=true;
  const bonus=c.comboPulse>.03;this.drops.material=this.parts.material(bonus?style.combo:style.foam);
  this.renderer.render(this.scene,this.camera);
 }
 private releaseResources(){this.scene.traverse(object=>{if(object instanceof T.InstancedMesh)object.dispose();if(object instanceof T.Line){object.geometry.dispose();for(const m of Array.isArray(object.material)?object.material:[object.material])m.dispose();}});this.parts.dispose();}
 dispose(){if(this.disposed)return;this.disposed=true;cancelAnimationFrame(this.raf);this.observer?.disconnect();this.renderer.domElement.removeEventListener('webglcontextlost',this.lost);this.releaseResources();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
