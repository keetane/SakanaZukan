import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { coastEdge } from "./Landscape";
import { sceneRandom } from "./SceneController";
import { noiseGLSL } from "./shaders";
// Own every GPU allocation; an unmounted scene must not retain textures/geometry.
export class AssetManager {
  private disposed = false;
  private rockModel: THREE.Group | null = null;
  private rockMaps = { rockDiffuse: { value: null as THREE.Texture | null }, rockNormal: { value: null as THREE.Texture | null }, rockRough: { value: null as THREE.Texture | null }, rockLoaded: { value: 0 } };
  async prepare(spot: string) {
    if (spot !== "rocks") return;
    const loader = new THREE.TextureLoader();
    const modelPromise = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/environment/rock-face-01/rock_face_01_1k.gltf`).then(gltf=>{gltf.scene.traverse(object=>{if(!(object instanceof THREE.Mesh))return;this.own(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material]){this.own(material);for(const value of Object.values(material))if(value instanceof THREE.Texture)this.own(value);}object.castShadow=true;object.receiveShadow=true;});return gltf.scene;});
    const [textures,model] = await Promise.all([Promise.all(["diffuse", "normal", "roughness"].map(async name => { const texture = this.own(await loader.loadAsync(`${import.meta.env.BASE_URL}assets/environment/rock-face-${name}-1k.jpg`)); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8; if (name === "diffuse") texture.colorSpace = THREE.SRGBColorSpace; return texture; })),modelPromise]);
    this.rockModel=model;
    this.rockMaps.rockDiffuse.value = textures[0]; this.rockMaps.rockNormal.value = textures[1]; this.rockMaps.rockRough.value = textures[2]; this.rockMaps.rockLoaded.value = 1;
  }
  addScannedRocks(scene: THREE.Scene, countPerSide: number) {
    if (!this.rockModel) return;
    const box=new THREE.Box3().setFromObject(this.rockModel),center=box.getCenter(new THREE.Vector3());
    this.rockModel.position.set(-center.x,-box.min.y,-center.z);
    const template=new THREE.Group();template.add(this.rockModel);
    for(const side of [-1,1])for(let i=0;i<countPerSide;i++){
      const z=-1-i*13,rock=template.clone(true);rock.scale.setScalar(i===0?1.25:1.05);rock.position.set(side*(coastEdge(z)+1.4),-.65,z);rock.rotation.y=side<0?.82:-.82;scene.add(rock);
    }
  }
  private resources = new Set<{ dispose(): void }>();
  own<T extends { dispose(): void }>(resource: T): T { if (this.disposed) resource.dispose(); else this.resources.add(resource); return resource; }
  material(color: string, roughness = .8, metalness = 0) {
    return this.own(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  }
  grain(seed: number, color: [number,number,number]) {
    const rng=sceneRandom(seed),size=256,data=new Uint8Array(size*size*4);
    for(let i=0;i<size*size;i++){const v=.94+rng()*.1;data[i*4]=color[0]*v;data[i*4+1]=color[1]*v;data[i*4+2]=color[2]*v;data[i*4+3]=255;}
    const texture=this.own(new THREE.DataTexture(data,size,size));texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(4,4);texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=8;texture.needsUpdate=true;return texture;
  }
  rock() {
    const mat=this.material("#a09e87",.94);
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.rockMaps);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 rockWorld;').replace('#include <project_vertex>','rockWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 rockWorld;\nuniform sampler2D rockDiffuse;uniform sampler2D rockNormal;uniform sampler2D rockRough;uniform float rockLoaded;\n${noiseGLSL}`).replace('#include <color_fragment>',`#include <color_fragment>
        float stone=fbm(rockWorld*1.15);float grit=noise3(rockWorld*85.);float strata=fbm(rockWorld*vec3(1.2,3.8,1.1)+vec3(stone*3.));
        vec3 base=mix(vec3(.045,.06,.05),vec3(.21,.19,.135),stone);
        base=mix(base,vec3(.035,.043,.032),smoothstep(.57,.7,strata)*.32);
        base*=.88+grit*.23;float wet=1.-smoothstep(.1,1.5,rockWorld.y);base*=1.-wet*.45;
        vec3 geomWorld=normalize(cross(dFdx(rockWorld),dFdy(rockWorld)));vec3 blend=pow(abs(geomWorld),vec3(4.));blend/=max(.001,blend.x+blend.y+blend.z);vec3 uvw=rockWorld*.38;
        vec3 rockColor=texture2D(rockDiffuse,uvw.zy).rgb*blend.x+texture2D(rockDiffuse,uvw.xz).rgb*blend.y+texture2D(rockDiffuse,uvw.xy).rgb*blend.z;
        rockColor=mix(vec3(dot(rockColor,vec3(.2126,.7152,.0722))),rockColor,.55);vec3 stoneBase=mix(base,rockColor*(1.-wet*.5),rockLoaded);
        float crevice=1.-smoothstep(.3,.48,fbm(rockWorld*vec3(2.1,1.4,2.1)));
        float moss=smoothstep(.2,3.5,rockWorld.y)*smoothstep(.42,.64,fbm(rockWorld*1.8+vec3(9.)))*(.28+.72*max(0.,geomWorld.y));
        stoneBase=mix(stoneBase,vec3(.035,.060,.018)*( .7+stone*1.3),moss*.65);
        diffuseColor.rgb=stoneBase*(1.-crevice*.18);`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(dFdx(grit),dFdy(grit),0.)*.16);if(rockLoaded>.5){vec3 nx=texture2D(rockNormal,uvw.zy).xyz*2.-1.;vec3 ny=texture2D(rockNormal,uvw.xz).xyz*2.-1.;vec3 nz=texture2D(rockNormal,uvw.xy).xyz*2.-1.;vec3 mapped=normalize(vec3(nx.z*sign(geomWorld.x),nx.y,nx.x)*blend.x+vec3(ny.x,ny.z*sign(geomWorld.y),ny.y)*blend.y+vec3(nz.x,nz.y,nz.z*sign(geomWorld.z))*blend.z);normal=normalize(normal+mat3(viewMatrix)*mapped*.45);}');
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(rockLoaded>.5)roughnessFactor=clamp(texture2D(rockRough,uvw.zy).r*blend.x+texture2D(rockRough,uvw.xz).r*blend.y+texture2D(rockRough,uvw.xy).r*blend.z,.45,1.);');
    };return mat;
  }
  dispose(){this.disposed=true;for(const r of this.resources)r.dispose();this.resources.clear();this.rockModel=null;}
}
