import * as T from 'three';
import {VoxelParts} from './VoxelParts';
import style from '../../data/voxel.json';

/** Original block-style human grip, built on a finer grid in one instanced draw. */
export function createVoxelHand(parts:VoxelParts):T.Group {
  const hand=new T.Group(),cell=style.handVoxelSize,cells:{x:number;y:number;z:number;color:string}[]=[];
  for(let ix=-6;ix<=6;ix++)for(let iy=-6;iy<=5;iy++)for(let iz=-5;iz<=7;iz++){
    const x=ix*cell,y=iy*cell,z=iz*cell;
    const palm=Math.pow(Math.abs(x)/.115,4)+Math.pow(Math.abs(y)/.105,4)+Math.pow(Math.abs(z-.025)/.12,4)<1.35;
    const thumb=Math.pow((x+.105)/.045,2)+Math.pow((y-.025)/.075,2)+Math.pow((z-.065)/.065,2)<1;
    const wrist=x>=.025&&x<=.125&&y<=-.075&&y>=-.15&&z>=.025&&z<=.10;
    if(palm||thumb||wrist)cells.push({x,y,z,color:thumb?'#e9b28a':(ix+iz)%4===0?'#dca17a':style.skin});
  }
  const mesh=new T.InstancedMesh(parts.geometry,parts.material('#ffffff'),cells.length),dummy=new T.Object3D();
  mesh.name='human-grip';
  cells.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.setScalar(cell);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(v.color));});
  hand.add(mesh);return hand;
}
