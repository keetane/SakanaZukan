import * as T from 'three';
import {VoxelParts,beam} from './VoxelParts';
import {createVoxelHand} from './VoxelHand';
import {SceneController} from './SceneController';
import config from '../../data/rendering.json';
import style from '../../data/voxel.json';
export class VoxelRig {
  readonly root=new T.Group();readonly handle=new T.Group();readonly tip=new T.Vector3();
  private segments:T.Mesh[]=[];private prongs=new T.Group();private left:T.Group;private forearm:T.Mesh;
  constructor(private camera:T.PerspectiveCamera,parts:VoxelParts,readonly diving=false){
    camera.add(this.root);const b=parts.box.bind(parts);
    const right=createVoxelHand(parts);right.name='voxel-right-hand';right.position.set(.64,-.48,-1.65);this.root.add(right);
    const sleeve=b(this.root,'#264d68',0,0,0,1,1,1);
    beam(sleeve,new T.Vector3(1.12,-1.2,-.95),new T.Vector3(.95,-.91,-1.17),.25);
    const arm=b(this.root,style.skin,0,0,0,1,1,1);
    beam(arm,new T.Vector3(.95,-.91,-1.17),new T.Vector3(.78,-.65,-1.57),.17);
    b(this.root,'#253d46',.64,-.48,-1.74,.12,.14,.32);
    for(let i=0;i<style.rodSegments;i++)this.segments.push(b(this.root,diving?'#c2dbdb':i<2?'#3c4e52':'#986b40',0,0,0,1,1,1));
    if(!diving){b(this.root,'#273e48',.48,-.65,-1.8,.32,.35,.25);
    b(this.root,'#d3ab59',.32,-.65,-1.8,.14,.25,.23);}
    this.handle.position.set(.28,-.65,-1.8);this.root.add(this.handle);
    b(this.handle,'#526b74',-.07,0,.095,.06,.05,.23);b(this.handle,'#273e48',-.12,0,.19,.15,.075,.09).name='voxel-knob';
    this.left=createVoxelHand(parts);this.left.scale.setScalar(.72);this.root.add(this.left);this.left.name='voxel-left-hand';this.forearm=b(this.root,style.skin,0,0,0,1,1,1);
    if(diving){this.root.add(this.prongs);for(const x of [-.15,0,.15])b(this.prongs,'#d9eeee',x,.12,0,.035,.35,.035);b(this.prongs,'#9fbfc6',0,0,0,.34,.04,.04);this.handle.visible=false;this.left.visible=false;this.forearm.visible=false;}
  }
  update(c:SceneController){
    this.root.position.x=this.camera.aspect<1?-.35:0;
    const cast=c.phase==='casting'?Math.sin(c.cast*Math.PI*2)*.45:0;
    this.root.rotation.x=cast+(this.diving?0:c.landing*.4);
    this.root.position.z=this.diving?-Math.sin(c.landing*Math.PI)*.55:0;
    this.root.rotation.z=c.reducedMotion?0:c.impulse*.015;
    const point=(u:number)=>new T.Vector3(.64-u*.96+(this.diving?0:u*style.rodTipRightOffset),-.47+u*1.12-c.tension*u*u*.36,-1.65-u*2.5);
    for(let i=0;i<this.segments.length;i++)beam(this.segments[i],point(i/this.segments.length),point((i+1)/this.segments.length),this.diving?.045:.065-i/this.segments.length*.0405);
    this.handle.rotation.x=c.reelAngle*config.reelDirection;
    const hand=new T.Vector3(-.12,0,.19).applyAxisAngle(new T.Vector3(1,0,0),this.handle.rotation.x).add(this.handle.position);
    this.left.position.copy(hand);beam(this.forearm,new T.Vector3(-.2,-1.2,-1.1),hand.clone().add(new T.Vector3(.10,-.10,.055)),.15);
    this.prongs.position.copy(point(1));
    this.root.updateWorldMatrix(true,true);this.tip.copy(point(1));this.root.localToWorld(this.tip);
  }
}
