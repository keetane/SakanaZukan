import * as THREE from 'three';
import divingConfig from '../../data/diving.json';
import {AssetManager} from './AssetManager';
import {DivingRig} from './DivingRig';
import {sceneRandom,type SceneSnapshot} from './SceneController';
import {qualityPreset,type ResolvedQuality} from './QualityManager';
// The underwater world owns all GPU resources; typing and catch RNG stay outside.
export class DivingScene {
 private renderer:THREE.WebGLRenderer;
 private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(62,1,.04,90);
 private assets=new AssetManager();private spear=new THREE.Group();private weeds:THREE.Mesh[]=[];
 private clock=0;private last=0;private raf=0;private disposed=false;private thrust=0;private phase='idle';
 private particles:THREE.Points;private observer:ResizeObserver|undefined;
 private caustic:THREE.ShaderMaterial;
 constructor(private host:HTMLElement,_spot:unknown,private quality:ResolvedQuality,private read:()=>SceneSnapshot,private reduced=false,private fault:()=>void=()=>{}) {
  this.renderer=new THREE.WebGLRenderer({antialias:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,qualityPreset(quality).pixelRatio));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.domElement.setAttribute('aria-hidden','true');host.appendChild(this.renderer.domElement);
  try {
  this.renderer.domElement.addEventListener('webglcontextlost',this.contextLost);
  this.scene.background=new THREE.Color('#105869');this.scene.fog=new THREE.FogExp2('#105869',.045);this.scene.add(new THREE.HemisphereLight('#9ae9e2','#283e31',2));const sun=new THREE.DirectionalLight('#c8fff4',3.5);sun.position.set(-4,12,-3);this.scene.add(sun);
  this.camera.position.set(0,divingConfig.cameraHeight,4);this.camera.lookAt(0,.4,-8);this.scene.add(this.camera);
  this.caustic=this.assets.own(new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float time;void main(){float a=sin(p.x*3.+sin(p.y*2.+time*.6))*sin(p.y*3.7+sin(p.x+time*.4));float c=pow(max(0.,a),12.);float sand=.5+.5*sin(p.x*120.+p.y*90.);gl_FragColor=vec4(vec3(.20,.30,.22)+sand*.025+c*vec3(.20,.38,.29),1.);}'}));const floor=new THREE.Mesh(this.assets.own(new THREE.PlaneGeometry(120,120)),this.caustic);floor.rotation.x=-Math.PI/2;this.scene.add(floor);
  const rng=sceneRandom(782),stone=this.assets.material('#49665e',.88),plant=this.assets.material('#345f39',.8),shell=this.assets.material('#c6ad86',.6),urchin=this.assets.material('#302039',.75);
  const sphere=this.assets.own(new THREE.SphereGeometry(1,20,14)),rock=this.assets.own(new THREE.IcosahedronGeometry(1,1)),spine=this.assets.own(new THREE.ConeGeometry(.012,.38,4));
  for(let i=0;i<(quality==='light'?20:35);i++){const x=(rng()-.5)*32,z=-rng()*divingConfig.maxDepth;const m=new THREE.Mesh(rock,stone);m.position.set(x,.1,z);m.scale.set(.3+rng(),.3+rng()*.8,.3+rng());m.rotation.set(rng(),rng()*6,rng());this.scene.add(m);
   if(i<35){const grass=new THREE.Mesh(this.assets.own(new THREE.PlaneGeometry(.18,.8+rng()*1.2)),plant);grass.position.set(x,.8,z+.6);grass.rotation.y=rng()*6;grass.material.side=THREE.DoubleSide;this.scene.add(grass);this.weeds.push(grass);}
   const animal=new THREE.Group();animal.position.set(x+.7,.18,z+1);this.scene.add(animal);const body=new THREE.Mesh(sphere,i%2?shell:urchin);body.scale.set(.24,.12,.22);animal.add(body);
   if(i%2===0){for(let j=0;j<12;j++){const s=new THREE.Mesh(spine,urchin),v=new THREE.Vector3(Math.cos(j*2.4)*Math.sin(j),Math.abs(Math.sin(j*1.8)),Math.sin(j*2.4)*Math.sin(j)).normalize();s.position.copy(v).multiplyScalar(.27);s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v);animal.add(s);}}
  }
  const positions=new Float32Array(80*3);for(let i=0;i<positions.length;i+=3){positions[i]=(rng()-.5)*20;positions[i+1]=rng()*10;positions[i+2]=-rng()*30;}const geo=this.assets.own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.BufferAttribute(positions,3));this.particles=new THREE.Points(geo,this.assets.own(new THREE.PointsMaterial({color:'#b7e9e5',size:.025,transparent:true,opacity:.5})));this.scene.add(this.particles);
  this.spear=new DivingRig(this.assets).root;this.camera.add(this.spear);
  const surface=new THREE.Mesh(this.assets.own(new THREE.PlaneGeometry(100,100,30,30)),this.assets.own(new THREE.MeshPhysicalMaterial({color:'#75d2cf',roughness:.2,transparent:true,opacity:.2,side:THREE.DoubleSide})));surface.rotation.x=Math.PI/2;surface.position.y=5;this.scene.add(surface);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  } catch(error){this.assets.dispose();this.renderer.dispose();this.renderer.domElement.remove();throw error;}
 }
 private contextLost=(e:Event)=>{e.preventDefault();this.fault();};
 private resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(w&&h){this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();const grip=divingConfig.gripView;this.spear.position.y=grip.raise;this.spear.position.x=Math.min(0,Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*this.camera.aspect*grip.depth*grip.screenFraction-grip.x);}}
 async prepare(){}
 startLoop(){const frame=(now:number)=>{if(this.disposed)return;if(this.last && now-this.last < 1000/qualityPreset(this.quality).fps-1){this.raf=requestAnimationFrame(frame);return;}const s=this.read(),dt=this.last?Math.min((now-this.last)/1000,.06):0;this.last=now;if(!s.paused){this.clock+=dt;if(s.phase==='landing'&&this.phase!=='landing')this.thrust=1;this.thrust=Math.max(0,this.thrust-dt*1.6);this.caustic.uniforms.time.value=this.clock;this.particles.position.y=(this.clock*.12)%6;this.spear.position.z=-Math.sin(this.thrust*Math.PI)*.55;this.spear.rotation.z=this.reduced?0:Math.sin(this.clock*.8)*.008;for(let i=0;i<this.weeds.length;i++)this.weeds[i].rotation.z=this.reduced?0:Math.sin(this.clock+i)*.12;}this.phase=s.phase;try{this.renderer.render(this.scene,this.camera);}catch{this.fault();return;}this.raf=requestAnimationFrame(frame);};this.raf=requestAnimationFrame(frame);}
 dispose(){if(this.disposed)return;this.disposed=true;cancelAnimationFrame(this.raf);this.observer?.disconnect();this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);this.assets.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
