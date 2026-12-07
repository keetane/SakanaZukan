import * as THREE from "three";
import { AssetManager } from "./AssetManager";
import type { SceneController } from "./SceneController";
import config from "../../data/rendering.json";
const up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(0,0,1);
export function connect(mesh:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3,radius=1){mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());mesh.scale.set(radius,a.distanceTo(b),radius);}
export class FishingRig {
  readonly root=new THREE.Group();
  readonly equipment=new THREE.Group();
  readonly tip=new THREE.Vector3();
  private rod:THREE.Mesh;
  private rodPositions:THREE.BufferAttribute;
  private guides:THREE.Mesh[]=[];
  private rotor=new THREE.Group();
  private crank=new THREE.Group();
  private leftHand=new THREE.Group();
  private leftArm:THREE.Mesh;
  private leftSleeve:THREE.Mesh;
  private rightHand=new THREE.Group();
  private center=new THREE.Vector3();
  private tangent=new THREE.Vector3();
  constructor(camera:THREE.Camera,assets:AssetManager){
    camera.add(this.root);this.root.add(this.equipment);this.equipment.position.set(.42,-.25,-1.08);
    const carbon=assets.material('#1a2326',.3,.5),rubber=assets.material('#262d2e',.85),chrome=assets.material('#b8c4ca',.27,.92),bronze=assets.material('#927f50',.28,.8),dark=assets.material('#18262b',.36,.65),skin=assets.own(new THREE.MeshPhysicalMaterial({color:'#bd8a67',roughness:.64,clearcoat:.06,clearcoatRoughness:.8})),nail=assets.material('#c4a18a',.46),cloth=assets.material('#233e48',.95);
    skin.map=assets.grain(833,[248,242,232]);skin.bumpMap=skin.map;skin.bumpScale=.00035;
    const cylinder=assets.own(new THREE.CylinderGeometry(1,1,1,24)),sphere=assets.own(new THREE.SphereGeometry(1,32,20));
    const add=(parent:THREE.Object3D,geo:THREE.BufferGeometry,mat:THREE.Material,pos:number[],scale:number[])=>{const m=new THREE.Mesh(geo,mat);m.position.set(pos[0],pos[1],pos[2]);m.scale.set(scale[0],scale[1],scale[2]);m.castShadow=true;parent.add(m);return m;};
    const grip=add(this.equipment,cylinder,rubber,[.02,-.04,.12],[.028,.40,.028]);connect(grip,new THREE.Vector3(0,0,.08),new THREE.Vector3(.055,-.09,.40),.029);
    const butt=add(this.equipment,sphere,bronze,[.055,-.09,.40],[.029,.018,.029]);
    void butt;
    const geo=assets.own(new THREE.BufferGeometry()),vertices=new Float32Array((48+1)*9*3),indices:number[]=[];
    for(let i=0;i<48;i++)for(let j=0;j<8;j++){const a=i*9+j,b=a+9;indices.push(a,b,a+1,b,b+1,a+1);}
    this.rodPositions=new THREE.BufferAttribute(vertices,3);geo.setAttribute('position',this.rodPositions);geo.setIndex(indices);
    this.rod=new THREE.Mesh(geo,carbon);this.rod.frustumCulled=false;this.equipment.add(this.rod);
    for(let i=0;i<8;i++){const r=.019*(1-i*.075);const ring=new THREE.Mesh(assets.own(new THREE.TorusGeometry(r,.0016,5,14)),chrome);this.guides.push(ring);this.equipment.add(ring);}
    const mount=add(this.equipment,cylinder,dark,[0,0,0],[1,1,1]);connect(mount,new THREE.Vector3(-.015,-.026,-.08),new THREE.Vector3(-.045,-.14,-.16),.01);
    const body=add(this.equipment,sphere,dark,[-.045,-.17,-.16],[.055,.056,.07]);void body;
    const spool=add(this.equipment,cylinder,bronze,[-.05,-.16,-.235],[.051,.065,.051]);spool.rotation.x=Math.PI/2;
    const trim=assets.material('#7e3630',.3,.65);
    for(const z of [-.207,-.267]){const lip=new THREE.Mesh(assets.own(new THREE.TorusGeometry(.051,.003,8,40)),trim);lip.position.set(-.05,-.16,z);this.equipment.add(lip);}
    for(const x of [-.09,0]){const screw=add(this.equipment,cylinder,chrome,[x,-.17,-.16],[.006,.003,.006]);screw.rotation.z=Math.PI/2;}
    for(let i=0;i<8;i++){const thread=new THREE.Mesh(assets.own(new THREE.TorusGeometry(.047,.0016,4,28)),chrome);thread.position.set(-.05,-.16,-.215-i*.005);this.equipment.add(thread);}
    this.rotor.position.set(-.05,-.16,-.235);this.equipment.add(this.rotor);
    this.rotor.name='reel-rotor';this.crank.name='reel-crank';this.leftHand.name='left-hand';
    const bail=new THREE.Mesh(assets.own(new THREE.TorusGeometry(.068,.0024,6,40,Math.PI*1.7)),chrome);bail.rotation.x=.25;this.rotor.add(bail);
    this.crank.position.set(-.105,-.17,-.15);this.equipment.add(this.crank);
    const shaft=add(this.crank,cylinder,chrome,[-.025,0,0],[.005,.05,.005]);shaft.rotation.z=Math.PI/2;
    const crankBar=add(this.crank,cylinder,chrome,[-.05,-.032,0],[.004,.065,.004]);void crankBar;
    const knob=add(this.crank,sphere,rubber,[-.066,-.067,0],[.025,.015,.014]);knob.name='reel-knob';
    // Closed gripping fingers curve around a cylindrical grip. Nails sit outside.
    const hand=(group:THREE.Group,left:boolean)=>{
      const palmVertices:number[]=[],palmIndices:number[]=[],sections=[[-.079,.025,.019],[-.055,.029,.021],[-.027,.043,.025],[.006,.047,.027],[.034,.043,.025],[.052,.033,.019]];
      for(const [y,width,depth] of sections)for(let j=0;j<=24;j++){const a=j/24*Math.PI*2;palmVertices.push(Math.cos(a)*width,y,Math.sin(a)*depth);}
      for(let k=0;k<sections.length-1;k++)for(let j=0;j<24;j++){const a=k*25+j,b=a+25;palmIndices.push(a,a+1,b,b,a+1,b+1);}
      const palm=assets.own(new THREE.BufferGeometry());palm.setAttribute('position',new THREE.Float32BufferAttribute(palmVertices,3));palm.setIndex(palmIndices);palm.computeVertexNormals();group.add(new THREE.Mesh(palm,skin));
      for(let finger=0;finger<4;finger++){
        const y=.036-finger*.025;
        const points=[new THREE.Vector3(-.031,y,-.008),new THREE.Vector3(-.037,y,-.037),new THREE.Vector3(-.005,y,-.055),new THREE.Vector3(.025,y,-.037)];
        const tube=assets.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,.0105-finger*.0005,7,false));group.add(new THREE.Mesh(tube,skin));add(group,sphere,skin,[.025,y,-.037],[.010,.010,.010]);
        const n=add(group,sphere,nail,[.023,y,-.037],[.008,.009,.003]);n.rotation.y=-.8;
      }
      const thumbPoints=[new THREE.Vector3(.03,-.028,.005),new THREE.Vector3(.051,.002,-.012),new THREE.Vector3(.021,.039,-.035)];group.add(new THREE.Mesh(assets.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(thumbPoints),12,.014,8,false)),skin));
      if(left)group.rotation.z=.25;
    };
    hand(this.rightHand,false);this.rightHand.position.set(.025,-.01,.15);this.rightHand.quaternion.setFromUnitVectors(up,new THREE.Vector3(-.17,.27,-.95).normalize());this.equipment.add(this.rightHand);
    const armGeometry=assets.own(new THREE.CylinderGeometry(1,.72,1,24));
    this.rightHand.updateMatrix();const wrist=new THREE.Vector3(0,-.072,0).applyMatrix4(this.rightHand.matrix);
    const rightArm=add(this.equipment,armGeometry,skin,[0,0,0],[1,1,1]);connect(rightArm,wrist,new THREE.Vector3(.26,-.34,.31),.041);
    const rightSleeve=add(this.equipment,cylinder,cloth,[0,0,0],[1,1,1]);connect(rightSleeve,new THREE.Vector3(.19,-.25,.24),new THREE.Vector3(.42,-.54,.48),.062);
    const cuff=add(this.equipment,cylinder,rubber,[0,0,0],[1,1,1]);connect(cuff,new THREE.Vector3(.184,-.24,.235),new THREE.Vector3(.205,-.267,.255),.063);
    hand(this.leftHand,true);this.root.add(this.leftHand);this.leftHand.rotation.set(.1,.5,-.1);
    this.leftArm=add(this.root,armGeometry,skin,[0,0,0],[1,1,1]);this.leftSleeve=add(this.root,cylinder,cloth,[0,0,0],[1,1,1]);
  }
  private point(u:number,tension:number,out:THREE.Vector3){return out.set(-.48*u+.08*u*u,.73*u-tension*1.25*u*u*u,-2.6*u+.08);}
  update(controller:SceneController){
    const t=controller.time,motion=controller.reducedMotion?0:1;
    const cast=controller.cast,casting=controller.phase==='casting';
    this.equipment.rotation.x=casting?(cast<.32?cast*2.4:.77-((cast-.32)/.68)*.77):controller.phase==='landing'?controller.landing*.35:Math.sin(t*.6)*.004*motion;
    this.equipment.rotation.z=Math.sin(t*.7)*.003*motion;
    const tension=controller.tension;
    for(let i=0;i<=48;i++){
      const u=i/48;this.point(u,tension,this.center);const radius=.0085*(1-u)+.0016;
      for(let j=0;j<=8;j++){const angle=j/8*Math.PI*2;this.rodPositions.setXYZ(i*9+j,this.center.x+Math.cos(angle)*radius,this.center.y+Math.sin(angle)*radius,this.center.z);}
    }
    this.rodPositions.needsUpdate=true;this.rod.geometry.computeVertexNormals();
    this.guides.forEach((g,i)=>{const u=.14+i*.12;this.point(u,tension,g.position);this.point(Math.min(u+.01,1),tension,this.tangent);this.tangent.sub(g.position).normalize();g.position.y-=.018;g.quaternion.setFromUnitVectors(axis,this.tangent);});
    this.point(1,tension,this.tip);
    const a=controller.reelAngle*config.reelDirection;
    this.rotor.rotation.z=a*config.rotorTurnsPerHandleTurn;
    this.crank.rotation.x=a;
    const handPos=new THREE.Vector3(-.171,-.17-Math.cos(a)*.067,-.15-Math.sin(a)*.067);
    this.equipment.updateMatrix();handPos.applyMatrix4(this.equipment.matrix);this.leftHand.position.copy(handPos).add(new THREE.Vector3(-.022,-.012,.015));
    connect(this.leftArm,this.leftHand.position.clone().add(new THREE.Vector3(-.02,-.04,.015)),new THREE.Vector3(-.18,-.78,-.53),.041);
    connect(this.leftSleeve,new THREE.Vector3(-.12,-.68,-.61),new THREE.Vector3(-.4,-.97,-.27),.061);
    this.equipment.updateWorldMatrix(true,false);this.tip.applyMatrix4(this.equipment.matrixWorld);
  }
}
