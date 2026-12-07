import * as THREE from "three";
import config from "../../data/rendering.json";
import type { SpotId } from "../../types";
import { AssetManager } from "./AssetManager";
import { SceneController, sceneRandom, type SceneSnapshot } from "./SceneController";
import { FishingRig } from "./FishingRig";
import { buildLandscape } from "./Landscape";
import { FrameMetrics, qualityPreset, type ResolvedQuality } from "./QualityManager";
import { skyFragment, skyVertex, waterFragment, waterVertex } from "./shaders";
export class FishingScene {
  readonly renderer:THREE.WebGLRenderer;
  readonly controller:SceneController;
  readonly camera:THREE.PerspectiveCamera;
  readonly scene=new THREE.Scene();
  readonly metrics=new FrameMetrics();
  private assets=new AssetManager();
  private rig:FishingRig;
  private water:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
  private reflection:THREE.WebGLRenderTarget|null=null;
  private mirror=new THREE.PerspectiveCamera();
  private reflectionMatrix=new THREE.Matrix4();
  private fish=new THREE.Group();
  private tail=new THREE.Group();
  private float=new THREE.Group();
  private line:THREE.Line;
  private linePositions:THREE.BufferAttribute;
  private particles:THREE.InstancedMesh;
  private drops:{angle:number;speed:number;lift:number}[]=[];
  private frame=0;private raf=0;private previous=0;private disposed=false;private animationTime=0;
  private start:THREE.Vector3;
  private target=new THREE.Vector3(0,.02,-14);
  private lure=new THREE.Vector3();
  private dummy=new THREE.Object3D();
  private resizeObserver:ResizeObserver;
  constructor(private host:HTMLElement,readonly spot:SpotId,readonly quality:ResolvedQuality,private read:()=>SceneSnapshot,reducedMotion=false,private onFault:()=>void=()=>{}){
    const p=qualityPreset(quality),s=config.spots[spot];
    this.controller=new SceneController(spot,reducedMotion);
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
    let observer:ResizeObserver|undefined;
    try {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,p.pixelRatio));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;
    this.renderer.shadowMap.enabled=p.shadowSize>0;this.renderer.shadowMap.type=THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute('aria-hidden','true');this.renderer.domElement.addEventListener('webglcontextlost',this.contextLost);
    this.renderer.debug.onShaderError=()=>{throw new Error('Scene shader failed');};
    host.appendChild(this.renderer.domElement);
    this.camera=new THREE.PerspectiveCamera(config.fov,1,config.near,config.far);this.camera.position.set(0,s.eyeHeight,5);this.camera.lookAt(0,6,-20);this.scene.add(this.camera);
    this.start=new THREE.Vector3(0,s.eyeHeight+.3,1);
    this.scene.fog=new THREE.FogExp2(s.haze,.005);
    const sunlight=new THREE.Vector3(.65,.70,-.2).normalize();
    const skyMaterial=this.assets.own(new THREE.ShaderMaterial({uniforms:{skyColor:{value:new THREE.Color(s.sky)},hazeColor:{value:new THREE.Color(s.haze)},sunDirection:{value:sunlight}},vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false}));
    const sky=new THREE.Mesh(this.assets.own(new THREE.SphereGeometry(650,32,16)),skyMaterial);this.scene.add(sky);
    const envScene=new THREE.Scene();envScene.add(new THREE.Mesh(sky.geometry,skyMaterial));const pmrem=new THREE.PMREMGenerator(this.renderer);const environment=this.assets.own(pmrem.fromScene(envScene,.025,.1,800));this.scene.environment=environment.texture;pmrem.dispose();
    this.scene.environmentIntensity=.38;
    const ambient=new THREE.HemisphereLight('#c4dbe9','#333b25',.62);this.scene.add(ambient);
    const sun=new THREE.DirectionalLight('#fff1d6',2.6);sun.position.copy(sunlight).multiplyScalar(70);sun.castShadow=p.shadowSize>0;sun.shadow.mapSize.setScalar(p.shadowSize||512);sun.shadow.camera.left=-23;sun.shadow.camera.right=23;sun.shadow.camera.top=25;sun.shadow.camera.bottom=-25;sun.shadow.camera.far=150;sun.shadow.normalBias=.08;sun.shadow.bias=-.0002;this.scene.add(sun);this.assets.own(sun.shadow);
    buildLandscape(this.scene,this.assets,spot,p.vegetation);
    const waterMat=this.assets.own(new THREE.ShaderMaterial({uniforms:{time:{value:0},waveHeight:{value:s.wave},waterColor:{value:new THREE.Color(s.water)},deepColor:{value:new THREE.Color(s.deep)},hazeColor:{value:new THREE.Color(s.haze)},sunDirection:{value:sunlight},reflectionTexture:{value:null},reflectionMatrix:{value:this.reflectionMatrix},hasReflection:{value:p.reflectionSize?1:0},splashCenter:{value:this.target},splashPower:{value:0},shoreType:{value:spot==='rocks'?1:spot==='beach'?2:0}},vertexShader:waterVertex,fragmentShader:waterFragment,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
    const waterGeo=this.assets.own(new THREE.PlaneGeometry(650,650,p.waterSegments,p.waterSegments));waterGeo.rotateX(-Math.PI/2);const wp=waterGeo.attributes.position;for(let i=0;i<wp.count;i++){const x=wp.getX(i)/325,z=wp.getZ(i)/325;wp.setXYZ(i,Math.sign(x)*Math.pow(Math.abs(x),1.8)*325,0,5+Math.sign(z)*Math.pow(Math.abs(z),2)*325);}this.water=new THREE.Mesh(waterGeo,waterMat);this.water.position.z=0;this.water.renderOrder=3;this.scene.add(this.water);
    if(p.reflectionSize){this.reflection=this.assets.own(new THREE.WebGLRenderTarget(p.reflectionSize,p.reflectionSize,{type:THREE.HalfFloatType,depthBuffer:true}));waterMat.uniforms.reflectionTexture.value=this.reflection.texture;}
    this.rig=new FishingRig(this.camera,this.assets);
    const shadowMat=this.assets.material('#103f3d',1),body=new THREE.Mesh(this.assets.own(new THREE.SphereGeometry(1,20,12)),shadowMat);body.scale.set(.48,.12,.16);this.fish.add(body);
    const tailGeo=this.assets.own(new THREE.BufferGeometry());tailGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.35,.02,.22,.3,.02,-.22],3));tailGeo.computeVertexNormals();shadowMat.side=THREE.DoubleSide;this.tail.position.x=.4;this.tail.add(new THREE.Mesh(tailGeo,shadowMat));this.fish.add(this.tail);this.fish.position.y=-.4;this.scene.add(this.fish);
    const floatMat=this.assets.material('#eee8d2',.4),tipMat=this.assets.material('#be6545',.4);
    const floatBody=new THREE.Mesh(this.assets.own(new THREE.SphereGeometry(.045,12,8)),floatMat);floatBody.scale.y=2;this.float.add(floatBody);const floatTip=new THREE.Mesh(this.assets.own(new THREE.CylinderGeometry(.012,.014,.14,8)),tipMat);floatTip.position.y=.13;this.float.add(floatTip);this.scene.add(this.float);
    const lineGeo=this.assets.own(new THREE.BufferGeometry());this.linePositions=new THREE.BufferAttribute(new Float32Array(33*3),3);lineGeo.setAttribute('position',this.linePositions);this.line=new THREE.Line(lineGeo,this.assets.own(new THREE.LineBasicMaterial({color:'#e4e1c4',transparent:true,opacity:.74})));this.line.frustumCulled=false;this.line.renderOrder=4;this.scene.add(this.line);
    const dropGeo=this.assets.own(new THREE.SphereGeometry(.026,4,4)),dropMat=this.assets.material('#e0eeea',.18,.12);this.particles=new THREE.InstancedMesh(dropGeo,dropMat,p.particles);this.particles.frustumCulled=false;this.scene.add(this.particles);const rng=sceneRandom(25891);for(let i=0;i<p.particles;i++)this.drops.push({angle:rng()*Math.PI*2,speed:.4+rng()*1.8,lift:1+rng()*1.5});
    this.resizeObserver=observer=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.resize();
    } catch(error) { observer?.disconnect();this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);this.assets.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();throw error; }
  }
  private contextLost=(event:Event)=>{event.preventDefault();cancelAnimationFrame(this.raf);if(!this.disposed)this.onFault();};
  private resize(){const width=Math.max(1,this.host.clientWidth),height=Math.max(1,this.host.clientHeight);this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.fov=this.camera.aspect<1?67:config.fov;this.camera.updateProjectionMatrix();}
  async prepare(){await this.assets.prepare(this.spot);if(this.spot==='rocks')this.assets.addScannedRocks(this.scene,this.quality==='light'?2:4);this.tick(0);}
  startLoop(){this.previous=performance.now();const draw=(now:number)=>{if(this.disposed)return;this.raf=requestAnimationFrame(draw);const dt=(now-this.previous)/1000;if(dt<1/qualityPreset(this.quality).fps-.002)return;this.previous=now;
    try{this.tick(dt);this.metrics.add(dt*1000);if(++this.frame%45===0){const m=this.metrics.summary();this.host.dataset.fps=m.fps.toFixed(1);this.host.dataset.frameP95=m.frameP95.toFixed(1);this.host.dataset.triangles=String(this.renderer.info.render.triangles);this.host.dataset.drawCalls=String(this.renderer.info.render.calls);}}catch{cancelAnimationFrame(this.raf);this.onFault();}
  };this.raf=requestAnimationFrame(draw);}
  tick(delta:number){
    const snapshot=this.read();this.controller.update(snapshot,delta);const c=this.controller;this.animationTime=c.time;
    this.rig.update(c);this.camera.position.y=config.spots[this.spot].eyeHeight+(c.reducedMotion?0:Math.sin(c.time*.8)*.005);this.camera.updateMatrixWorld();
    this.target.set(Math.sin(c.time*1.2)*.45,-.02,-14+c.progress*7);
    if(c.phase==='casting'){
      const p=Math.max(0,(c.cast-.3)/.7);this.lure.copy(this.start).lerp(this.target,p);this.lure.y+=Math.sin(p*Math.PI)*3.4;
    }else this.lure.copy(this.target);
    if(c.phase==='landing')this.lure.lerp(new THREE.Vector3(0,config.spots[this.spot].eyeHeight+.4,-1),c.landing);
    this.float.position.copy(this.lure);this.float.visible=c.phase!=='idle'&&c.phase!=='landing';this.float.position.y+=Math.sin(c.time*2)*.025;this.float.rotation.z=Math.sin(c.time*1.1)*.1;
    const tip=this.rig.tip;
    for(let i=0;i<=32;i++){const u=i/32,x=THREE.MathUtils.lerp(tip.x,this.lure.x,u),y=THREE.MathUtils.lerp(tip.y,this.lure.y,u)-Math.sin(u*Math.PI)*(.06+(1-c.tension)*.35),z=THREE.MathUtils.lerp(tip.z,this.lure.z,u);this.linePositions.setXYZ(i,x,y,z);}this.linePositions.needsUpdate=true;
    this.fish.visible=c.phase==='playing';this.fish.position.set(this.target.x+Math.sin(c.time*1.7)*.7,-.42,this.target.z+.3);this.fish.rotation.y=Math.sin(c.time*1.7)*.35;this.tail.rotation.y=Math.sin(c.time*8)*.4;this.fish.scale.setScalar(.9+c.progress*.8);
    this.water.material.uniforms.time.value=c.time;this.water.material.uniforms.splashCenter.value.copy(this.lure);this.water.material.uniforms.splashPower.value=c.reducedMotion?c.splash*.25:c.splash;
    const splash=c.splash,age=splash>0?-Math.log(Math.max(splash,.001))/2.2:4;this.particles.visible=splash>.03&&!c.reducedMotion;
    if(this.particles.visible){for(let i=0;i<this.drops.length;i++){const d=this.drops[i];this.dummy.position.set(this.target.x+Math.cos(d.angle)*d.speed*age,Math.max(-.1,d.lift*age-3*age*age),this.target.z+Math.sin(d.angle)*d.speed*age);this.dummy.scale.setScalar(Math.max(.1,splash));this.dummy.updateMatrix();this.particles.setMatrixAt(i,this.dummy.matrix);}this.particles.instanceMatrix.needsUpdate=true;}
    if(this.reflection&&this.frame%qualityPreset(this.quality).reflectionEvery===0){
      this.mirror.copy(this.camera,false);this.mirror.position.y=-this.camera.position.y;const direction=new THREE.Vector3();this.camera.getWorldDirection(direction);direction.y=-direction.y;this.mirror.up.set(0,1,0);this.mirror.lookAt(this.mirror.position.clone().add(direction));this.mirror.updateMatrixWorld();
      this.reflectionMatrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(this.mirror.projectionMatrix).multiply(this.mirror.matrixWorldInverse);
      const visible=[this.water,this.rig.root,this.fish,this.float,this.line,this.particles].map(object=>[object,object.visible] as const);visible.forEach(([o])=>o.visible=false);
      this.renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),0)];this.renderer.setRenderTarget(this.reflection);this.renderer.render(this.scene,this.mirror);this.renderer.setRenderTarget(null);this.renderer.clippingPlanes=[];visible.forEach(([o,v])=>o.visible=v);
    }
    this.renderer.render(this.scene,this.camera);
  }
  dispose(){this.disposed=true;cancelAnimationFrame(this.raf);this.resizeObserver.disconnect();this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);this.assets.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
