import * as THREE from "three";
import type { SpotId } from "../../types";
import config from "../../data/rendering.json";
import type { AssetManager } from "./AssetManager";
import { sceneRandom } from "./SceneController";
const upVector=new THREE.Vector3(0,1,0);
export const coastEdge = (z:number) => 4.8+Math.sin(z*.17)*1.6+Math.sin(z*.047)*2.2+Math.max(0,-z-10)*.20;
export function terrainHeight(x: number,z: number, side: number) {
  const edge=coastEdge(z);
  const inland=Math.max(0,Math.abs(x)-edge);
  const mountain=7.8+Math.sin(z*.055+side)*2.8+Math.cos(z*.13)*1.2;
  const rise=1-Math.exp(-inland/3.7);
  const shelves=Math.sin(z*.46+x*.65)*.45+Math.sin(z*1.31-x*.81)*.18+Math.sin(x*2.7+z*1.8)*.09;
  return -1.2+rise*(mountain+shelves)+Math.sin(inland*2.1+z*.23)*.22*Math.min(1,inland);
}
export function buildRocks(scene:THREE.Scene, assets:AssetManager, density:number) {
  const rng=sceneRandom(config.spots.rocks.seed), rock=assets.rock();
  for(const side of [-1,1]){
    const across=80, along=200, positions:number[]=[], indices:number[]=[];
    for(let iz=0;iz<=along;iz++)for(let ix=0;ix<=across;ix++){
      const z=8-iz*.57, edge=coastEdge(z);
      const x=side*(edge+ix*.315);positions.push(x,terrainHeight(x,z,side),z);
    }
    for(let z=0;z<along;z++)for(let x=0;x<across;x++){const a=z*(across+1)+x,b=a+1,c=a+across+1,d=c+1;indices.push(a,c,b,b,c,d);}
    const geo=assets.own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
    const terrain=new THREE.Mesh(geo,rock);terrain.material.side=THREE.DoubleSide;terrain.castShadow=true;terrain.receiveShadow=true;scene.add(terrain);
  }
  const boulderGeo=assets.own(new THREE.IcosahedronGeometry(1,2));const p=boulderGeo.attributes.position;
  for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i);v.multiplyScalar(.92+.12*Math.sin(v.x*8.+v.y*4.)*Math.cos(v.z*7.-v.x*3.));p.setXYZ(i,v.x,v.y,v.z);}boulderGeo.computeVertexNormals();
  for(let i=0;i<32;i++){
    const side=i%2?1:-1,z=6-rng()*63,x=side*(coastEdge(z)+rng()*3);
    const b=new THREE.Mesh(boulderGeo,rock);b.position.set(x,-.2+rng()*.7,z);const s=.55+rng()*1.5;b.scale.set(s*1.5,s,s*.95);b.rotation.set(rng(),rng()*6,rng()*.5);b.castShadow=true;b.receiveShadow=true;scene.add(b);
  }
  // Continuous foreground ledge places the camera on the shore, not in the water.
  const ledge=new THREE.Mesh(boulderGeo,rock);ledge.position.set(.3,-.12,5.3);ledge.scale.set(4.9,.65,2.6);ledge.receiveShadow=true;scene.add(ledge);
  const grassGeo=assets.own(new THREE.BufferGeometry());grassGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.018,0,0,.018,0,0,.01,.32,.06,0,0,-.018,0,0,.018,.06,.28,.01],3));grassGeo.computeVertexNormals();
  const grassMat=assets.material('#aebd81',1);grassMat.side=THREE.DoubleSide;
  const count=Math.round(3000*density),grass=new THREE.InstancedMesh(grassGeo,grassMat,count),dummy=new THREE.Object3D();
  for(let i=0;i<count;i++){const side=i%2?1:-1,z=3-rng()*80,x=side*(coastEdge(z)+3+rng()*18);dummy.position.set(x,terrainHeight(x,z,side),z);dummy.rotation.set(0,rng()*Math.PI*2,(rng()-.5)*.3);dummy.scale.setScalar(.45+rng()*1.5);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,new THREE.Color().setHSL(.20+rng()*.06,.19+rng()*.2,.16+rng()*.12));}scene.add(grass);
  // Each shrub is a cluster of curved individual leaves, with open gaps and lit edges.
  // Shared instanced geometry keeps hundreds of bushes to one draw call.
  const leafVertices:number[]=[],leafColors:number[]=[],leafTriangles:number[]=[];
  const leafRng=sceneRandom(51904);
  for(let i=0;i<115;i++){
    const azimuth=leafRng()*Math.PI*2,elevation=leafRng()*1.7-.3,r=.3+leafRng()*.65;
    const origin=new THREE.Vector3(Math.cos(azimuth)*Math.cos(elevation)*r,Math.sin(elevation)*r*.75,Math.sin(azimuth)*Math.cos(elevation)*r);
    const outward=origin.clone().normalize(),cross=new THREE.Vector3().crossVectors(outward,upVector).normalize();
    const length=.13+leafRng()*.23,width=length*(.25+leafRng()*.1),base=leafVertices.length/3;
    const color=new THREE.Color().setHSL(.21+leafRng()*.07,.39+leafRng()*.2,.055+leafRng()*.07);
    for(const [u,v] of [[0,0],[.35,-1],[.35,0],[.35,1],[.72,-.7],[.72,0],[.72,.7],[1,0]]){
      const point=origin.clone().addScaledVector(outward,u*length).addScaledVector(cross,v*width);point.y+=Math.sin(u*Math.PI)*length*.19;
      leafVertices.push(point.x,point.y,point.z);const shade=v===0?1.10:.85;leafColors.push(color.r*shade,color.g*shade,color.b*shade);
    }
    for(const triangle of [[0,1,2],[0,2,3],[1,4,5],[1,5,2],[2,5,6],[2,6,3],[4,7,5],[5,7,6]])leafTriangles.push(...triangle.map(n=>base+n));
  }
  const shrubGeo=assets.own(new THREE.BufferGeometry());shrubGeo.setAttribute('position',new THREE.Float32BufferAttribute(leafVertices,3));shrubGeo.setAttribute('color',new THREE.Float32BufferAttribute(leafColors,3));shrubGeo.setIndex(leafTriangles);shrubGeo.computeVertexNormals();
  const shrubMat=assets.material('#ffffff',.91);shrubMat.side=THREE.DoubleSide;shrubMat.vertexColors=true;
  const shrubs=new THREE.InstancedMesh(shrubGeo,shrubMat,Math.round(260*density));
  for(let i=0;i<shrubs.count;i++){
    const side=i%2?1:-1,z=2-rng()*99,x=side*(coastEdge(z)+1.5+rng()*6.5),s=.55+rng()*.9;
    dummy.position.set(x,terrainHeight(x,z,side)+s*.16,z);dummy.rotation.set((rng()-.5)*.35,rng()*6,(rng()-.5)*.3);dummy.scale.set(s*1.5,s,s*1.3);dummy.updateMatrix();shrubs.setMatrixAt(i,dummy.matrix);
  }
  shrubs.castShadow=true;shrubs.receiveShadow=true;scene.add(shrubs);
  // Feathered coastal palms: separate curved trunks and individual 3D leaflets.
  const leafPositions:number[]=[],leafIndices:number[]=[];
  for(let i=0;i<18;i++)for(const side of [-1,1]){
    const u=i/18,spine=new THREE.Vector3(u*2.1,.65*Math.sin(u*Math.PI)-u*u*.45,0),length=.04+.57*Math.sin(u*Math.PI)**.6;
    const base=leafPositions.length/3;
    leafPositions.push(spine.x,spine.y,0,spine.x+.12,spine.y+.02,side*length*.45,spine.x+.28,spine.y-.1,side*length,spine.x+.02,spine.y-.04,side*length*.45);
    leafIndices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const leafGeo=assets.own(new THREE.BufferGeometry());leafGeo.setAttribute('position',new THREE.Float32BufferAttribute(leafPositions,3));leafGeo.setIndex(leafIndices);leafGeo.computeVertexNormals();const leafMat=assets.material('#3e592c',.88);leafMat.side=THREE.DoubleSide;
  const trunkMat=assets.material('#84715a',.98);trunkMat.map=assets.grain(904,[192,181,153]);
  const palmCount=Math.round(24*density);
  for(let i=0;i<palmCount;i++){
    const side=i%2?1:-1,z=-5-rng()*65,x=side*(coastEdge(z)+1.8+rng()*4),y=terrainHeight(x,z,side),height=2.2+rng()*2.9;
    const top=new THREE.Vector3(x-side*.35,y+height,z);
    const trunk=new THREE.Mesh(assets.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x,y,z),new THREE.Vector3(x-side*.1,y+height*.5,z+.13),top]),12,.065,7,false)),trunkMat);trunk.castShadow=true;scene.add(trunk);
    for(let j=0;j<8;j++){const leaf=new THREE.Mesh(leafGeo,leafMat);leaf.position.copy(top);leaf.rotation.set((rng()-.5)*.25,j/8*Math.PI*2+rng()*.2,(rng()-.5)*.2);leaf.scale.setScalar(.7+rng()*.25);leaf.castShadow=true;leaf.receiveShadow=true;scene.add(leaf);}
  }
  // Layered distant headlands, with atmospheric perspective supplied by fog.
  for(let i=0;i<7;i++){const distant=new THREE.Mesh(boulderGeo,rock);distant.position.set((i<4?-1:1)*(80+i*22),2,-160-rng()*80);distant.scale.set(18+rng()*35,5+rng()*12,14);distant.rotation.y=rng()*6;scene.add(distant);}
}
export function buildLandscape(scene:THREE.Scene,assets:AssetManager,spot:SpotId,density:number){
  if(spot==='rocks'){buildRocks(scene,assets,density);return;}
  const rng=sceneRandom(config.spots[spot].seed);
  if(spot==='pier'){
    const mat=assets.material('#b8b4a0',.96);mat.map=assets.grain(53,[182,179,162]);
    const deck=new THREE.Mesh(assets.own(new THREE.BoxGeometry(14,1.2,8)),mat);deck.position.set(-4,-.2,7);deck.receiveShadow=true;scene.add(deck);
    const farMat=assets.material('#969f9b',.9);
    for(let i=0;i<16;i++){const block=new THREE.Mesh(assets.own(new THREE.BoxGeometry(4,1.3,3)),farMat);block.position.set(-50+i*4,.1,-58);block.castShadow=true;scene.add(block);}
    for(let i=0;i<5;i++){const post=new THREE.Mesh(assets.own(new THREE.CylinderGeometry(.12,.15,2.2,10)),assets.material('#617378',.44,.7));post.position.set(-8-i*3,1.6,3);scene.add(post);}
  }else if(spot==='beach'){
    const geo=assets.own(new THREE.PlaneGeometry(160,100,64,64));geo.rotateX(-Math.PI/2);const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setY(i,-.45+Math.max(0,z+5)*.08+Math.sin(p.getX(i)*.32)*.07);}geo.computeVertexNormals();
    const sand=assets.material('#d9c59b',1);sand.map=assets.grain(65,[221,204,164]);const beach=new THREE.Mesh(geo,sand);beach.position.z=0;beach.receiveShadow=true;scene.add(beach);
  }else{
    const hull=assets.material('#d7dcd7',.32,.15),wood=assets.material('#947a54',.85),metal=assets.material('#a7b5bc',.23,.9);
    const deck=new THREE.Mesh(assets.own(new THREE.BoxGeometry(8,.22,5)),wood);deck.position.set(0,.1,6.5);deck.receiveShadow=true;scene.add(deck);
    const rail=new THREE.Mesh(assets.own(new THREE.BoxGeometry(8,.45,.25)),hull);rail.position.set(0,.5,3.6);rail.castShadow=true;scene.add(rail);
    for(const x of [-3.5,3.5]){const post=new THREE.Mesh(assets.own(new THREE.CylinderGeometry(.035,.035,.9,10)),metal);post.position.set(x,.9,3.5);scene.add(post);}
    const bar=new THREE.Mesh(assets.own(new THREE.CylinderGeometry(.035,.035,7,10)),metal);bar.rotation.z=Math.PI/2;bar.position.set(0,1.35,3.5);scene.add(bar);
  }
  const distantMat=assets.material('#879e98',1);
  for(let i=0;i<5;i++){const mesh=new THREE.Mesh(assets.own(new THREE.SphereGeometry(1,16,8)),distantMat);mesh.position.set(-100+i*57,-4,-250-rng()*40);mesh.scale.set(45,7+rng()*14,18);scene.add(mesh);}
}
