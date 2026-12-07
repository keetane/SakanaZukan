import * as THREE from "three";
import { AssetManager } from "./AssetManager";

type Section = [number, number, number, number, number];

// A continuous forearm, wrist and palm; four fingers curl around the shaft,
// while the opposing thumb closes the grip. All coordinates are camera-local.
export class DivingRig {
  readonly root = new THREE.Group();
  constructor(assets: AssetManager) {
    this.root.name = "diving-rig";
    const skin = assets.own(new THREE.MeshPhysicalMaterial({color:"#c59473", roughness:.64, clearcoat:.03}));
    skin.map = assets.grain(892, [248,242,233]);
    skin.bumpMap = skin.map; skin.bumpScale = .00028;
    const nail = assets.material("#cfb39d", .52);
    const crease = assets.material("#956e55", .9);
    const cloth = assets.material("#20393d", .96);
    const wood = assets.material("#765238", .6);
    const metal = assets.material("#c6dedc", .25, .8);
    const sphere = assets.own(new THREE.SphereGeometry(1, 24, 16));
    const mesh = (name:string, geometry:THREE.BufferGeometry, material:THREE.Material) => {
      const object = new THREE.Mesh(geometry, material);
      object.name = name; this.root.add(object); return object;
    };
    const round = (name:string, material:THREE.Material, position:number[], scale:number[]) => {
      const object = mesh(name, sphere, material);
      object.position.set(position[0],position[1],position[2]);
      object.scale.set(scale[0],scale[1],scale[2]); return object;
    };
    const curve = (name:string, points:number[][], radius:number, material:THREE.Material) =>
      mesh(name, assets.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 20, radius, 10, false)), material);
    const sweep = (name:string, sections:Section[], material:THREE.Material) => {
      const path = new THREE.CatmullRomCurve3(sections.map(s => new THREE.Vector3(s[0],s[1],s[2])));
      const count = (sections.length-1)*8, sides = 32, frames = path.computeFrenetFrames(count,false);
      const positions:number[] = [], indices:number[] = [];
      for(let i=0;i<=count;i++) {
        const u=i/count, f=u*(sections.length-1), k=Math.min(sections.length-2,Math.floor(f)), t=f-k;
        const width=THREE.MathUtils.lerp(sections[k][3],sections[k+1][3],t);
        const depth=THREE.MathUtils.lerp(sections[k][4],sections[k+1][4],t), center=path.getPoint(u);
        for(let j=0;j<=sides;j++) {
          const a=j/sides*Math.PI*2;
          const point=center.clone().addScaledVector(frames.normals[i],Math.cos(a)*width).addScaledVector(frames.binormals[i],Math.sin(a)*depth);
          positions.push(point.x,point.y,point.z);
          if(i<count && j<sides) {const v=i*(sides+1)+j, next=v+sides+1;indices.push(v,v+1,next,next,v+1,next+1);}
        }
      }
      const geometry=assets.own(new THREE.BufferGeometry());
      geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
      return mesh(name,geometry,material);
    };
    sweep("diving-right-forearm-and-palm",[
      [1.02,-1.12,.25,.085,.070],[.89,-.92,-.18,.077,.061],
      [.80,-.75,-.39,.062,.047],[.695,-.59,-.64,.041,.030],
      [.635,-.515,-.79,.029,.021],[.614,-.479,-.865,.047,.026],
      [.592,-.455,-.95,.050,.025],[.584,-.454,-.995,.041,.022],
    ],skin);
    sweep("diving-wetsuit-sleeve",[
      [1.02,-1.12,.25,.093,.078],[.94,-1.00,.02,.091,.074],[.88,-.90,-.20,.082,.066],
    ],cloth);
    for(let i=0;i<4;i++) {
      const z=-.985+i*.031, radius=.011-i*.0006;
      curve(`diving-finger-${i}`,[[.592,-.453,z],[.557,-.447,z-.002],[.520,-.468,z-.001],[.54,-.507,z+.008]],radius,skin);
      round(`diving-fingertip-${i}`,skin,[.54,-.507,z+.008],[radius,radius,radius]);
      const n=round(`diving-nail-${i}`,nail,[.535,-.513,z+.010],[radius*.7,.0025,radius*.8]);n.rotation.z=-.5;
      curve(`diving-knuckle-crease-${i}`,[[.576,-.445,z-.007],[.571,-.443,z],[.568,-.446,z+.007]],.00055,crease);
    }
    curve("diving-thumb",[[.626,-.485,-.858],[.603,-.434,-.873],[.559,-.434,-.898],[.535,-.468,-.902]],.014,skin);
    round("diving-thumb-tip",skin,[.535,-.468,-.902],[.014,.013,.014]);
    const thumbNail=round("diving-thumb-nail",nail,[.527,-.46,-.901],[.0025,.009,.010]);thumbNail.rotation.z=.5;
    curve("diving-wrist-tendon",[[.71,-.587,-.636],[.66,-.525,-.737],[.635,-.490,-.810]],.0011,skin);
    const shaft=mesh("diving-spear-shaft",assets.own(new THREE.CylinderGeometry(.018,.028,2.6,16)),wood);
    shaft.rotation.x=Math.PI/2;shaft.position.set(.55,-.48,-1.8);
    for(const dx of [-.055,0,.055]) {
      const tip=mesh("diving-spear-prong",assets.own(new THREE.ConeGeometry(.016,.38,12)),metal);
      tip.rotation.x=-Math.PI/2;tip.position.set(.55+dx,-.48,-3.2);
    }
  }
}
