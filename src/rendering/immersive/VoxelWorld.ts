import * as T from 'three';
import type {SpotId} from '../../types';
import {sceneRandom} from './SceneController';
import {VoxelParts} from './VoxelParts';
import style from '../../data/voxel.json';
export function buildVoxelWorld(scene: T.Scene, parts: VoxelParts, spot: SpotId) {
  const rng=sceneRandom(4128), b=parts.box.bind(parts), blocks:{p:number[];s:number[];c:string}[]=[];
  const add=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>blocks.push({c,p:[x,y,z],s:[w,h,d]});
  const tree=(x:number,y:number,z:number,palm=false)=>{add('#88613f',x,y+1.5,z,.55,3,.55);add(style.vegetation,x,y+3.3,z,palm?4:2.6,.9,2.5);add('#367e43',x+.6,y+4,z,1.6,1,1.8);for(let i=0;i<6;i++)add(i%2?style.vegetation:'#367e43',x-1.2+i*.5,y+3.85+(i%3)*.25,z+.8,.5,.5,.6);};
  // Quantized, stepped coasts with an open channel towards the horizon.
  const cell=style.coastCellSize;
  if(['rocks','beach','diving'].includes(spot)) for(const side of [-1,1]) for(let iz=0;iz<66/cell;iz++) for(let ix=0;ix<18/cell;ix++) {
    const z=4-iz*cell,edge=8+Math.floor(iz*cell/12)*1.5,x=side*(edge+ix*cell),height=spot==='beach'?.7+ix*cell*.22:1.5+Math.floor(rng()*6)*.5+ix*cell*.27;
    add(spot==='beach'?style.sand:['#73858b','#8c9a9c','#62757c'][Math.floor(rng()*3)],x,height/2-.8,z,cell,height,cell);
    if(spot!=='beach'&&ix*cell>3){add(style.vegetation,x,height-.65,z,cell,.25,cell);if(rng()<.022)tree(x,height-.5,z);}
    if(spot==='beach'&&ix===Math.round(9/cell)&&iz%Math.round(15/cell)===0)tree(x,height-.6,z,true);
  }
  if(spot==='pier'){
    for(let x=-5;x<=5;x++)for(let z=1;z<=4;z++)add((x+z)%2?'#9ba9ae':'#86979c',x*2,0,z*2,2,1.6,2);
    for(let i=0;i<36;i++)for(let j=0;j<3;j++)add((i+j)%2?'#8b9da4':'#9babb0',-13.5+j*1.5,.8-i*.04,-i*1.5,1.5,2.6,1.5);
    for(let i=0;i<5;i++)add('#ccd4d3',-7+i*.8,.2+i*.3,-1,1,.5,2);
    add('#e8eee6',-12,5,-37,2.8,8,2.8);add(style.floatRed,-12,7,-37,3,1.2,3);add('#29434b',-12,9.3,-37,4,.5,4);add('#ffd779',-12,8.6,-37,2,1,2);
  }
  if(spot==='offshore'||spot==='deep'){
    for(let x=-4;x<=4;x++)for(let z=1;z<5;z++)add(x%2?'#b27e50':'#c28f5c',x,0,z,1,1,1);
    for(let i=0;i<7;i++)add(i%2?'#d4dcd8':'#e5e6d8',4,1,-1+i,.45,2,1);add('#e5e6d8',-4,1,2,.45,2,7);
    add('#d7e2df',0,.5,0,8,.6,.5);add('#447b88',-3,2.8,4,1,4,2);
  }
  for(let i=0;i<8;i++){const x=-70+i*20;add('#51866e',x,1,-105-rng()*25,8+rng()*10,3+rng()*4,10);}
  if(spot==='diving'){
    add('#c5b58c',0,-3,-30,150,1,180);
    for(let i=0;i<45;i++){const x=(rng()-.5)*35,z=-rng()*45;add('#527e69',x,-1.7,z,.3,2,.3);add('#74988b',x,-2.4,z,1.4,.4,1);}
  }
  // Single instanced draw for all terrain, trees and structures, per-instance face colours.
  const terrain=new T.InstancedMesh(parts.geometry,parts.material('#ffffff'),blocks.length),dummy=new T.Object3D();
  blocks.forEach((v,i)=>{dummy.position.fromArray(v.p);dummy.scale.fromArray(v.s);dummy.updateMatrix();terrain.setMatrixAt(i,dummy.matrix);terrain.setColorAt(i,new T.Color(v.c));});scene.add(terrain);
  const clouds=new T.Group();if(spot!=='diving')for(let i=0;i<12;i++){const x=(rng()-.5)*180,y=18+rng()*10,z=-40-rng()*100;b(clouds,style.cloud,x,y,z,9,1.5,3);b(clouds,style.cloud,x+2,y+1,z,5,1,3);}scene.add(clouds);return {terrain,clouds};
}
