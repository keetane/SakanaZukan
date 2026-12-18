import {describe,it,expect,vi} from 'vitest';
import * as T from 'three';
import {VoxelParts} from '../../src/rendering/immersive/VoxelParts';
import {VoxelRig} from '../../src/rendering/immersive/VoxelRig';
import {buildVoxelWorld} from '../../src/rendering/immersive/VoxelWorld';
import {SceneController} from '../../src/rendering/immersive/SceneController';
import type {SpotId} from '../../src/types';
describe('original voxel presentation',()=>{
 it.each(['pier','beach','rocks','diving','offshore','deep'] as SpotId[])('builds %s from shared cubes with bounded instancing',spot=>{
  const parts=new VoxelParts(),scene=new T.Scene(),world=buildVoxelWorld(scene,parts,spot);expect(world.terrain.count).toBeGreaterThan(10);expect(world.terrain.count).toBeLessThan(4096);expect(world.terrain.geometry).toBe(parts.geometry);expect(world.terrain.instanceColor).not.toBeNull();const m=new T.Matrix4();for(let i=0;i<world.terrain.count;i++){world.terrain.getMatrixAt(i,m);expect(m.elements.every(Number.isFinite)).toBe(true);}const dispose=vi.spyOn(parts.geometry,'dispose');world.terrain.dispose();parts.dispose();expect(dispose).toHaveBeenCalledOnce();
 });
 it('winds the handle in the configured negative direction and keeps left hand on the knob',()=>{
  const parts=new VoxelParts(),camera=new T.PerspectiveCamera(),rig=new VoxelRig(camera,parts),c=new SceneController('rocks');
  for(const angle of [0,.5,1,2,3,4,6,14]){c.reelAngle=angle;rig.update(c);camera.updateMatrixWorld(true);expect(rig.handle.rotation.x).toBeCloseTo(-angle);const hand=rig.root.getObjectByName('voxel-left-hand')!,knob=rig.root.getObjectByName('voxel-knob')!;expect(hand.getWorldPosition(new T.Vector3()).distanceTo(knob.getWorldPosition(new T.Vector3()))).toBeLessThan(.011);expect(rig.tip.toArray().every(Number.isFinite)).toBe(true);}parts.dispose();
 });
 it('turns the knob in the vertical YZ plane with no horizontal orbit',()=>{const parts=new VoxelParts(),camera=new T.PerspectiveCamera(),rig=new VoxelRig(camera,parts),c=new SceneController('rocks');const knob=rig.root.getObjectByName('voxel-knob')!;const points=[];for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){c.reelAngle=angle;rig.update(c);points.push(knob.getWorldPosition(new T.Vector3()));}expect(Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x))).toBeLessThan(.001);expect(Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y))).toBeGreaterThan(.3);expect(Math.max(...points.map(p=>p.z))-Math.min(...points.map(p=>p.z))).toBeGreaterThan(.3);parts.dispose();});
 it('raises the rod tip during landing rather than lowering it',()=>{const parts=new VoxelParts(),camera=new T.PerspectiveCamera(),rig=new VoxelRig(camera,parts),c=new SceneController('rocks');rig.update(c);const before=rig.tip.y;for(let i=0;i<31;i++)c.update({phase:'landing',points:0,correct:0,incorrect:0,combo:0,reel:0,paused:false},.06);rig.update(c);expect(rig.tip.y).toBeGreaterThan(before);parts.dispose();});
 it('hides reeling hands during freediving and freezes reduced-motion camera-independent updates',()=>{
  const parts=new VoxelParts(),camera=new T.PerspectiveCamera(),rig=new VoxelRig(camera,parts,true),c=new SceneController('diving',true);rig.update(c);expect(rig.handle.visible).toBe(false);expect(rig.root.getObjectByName('voxel-left-hand')!.visible).toBe(false);const before=rig.tip.clone();c.time=10;rig.update(c);expect(rig.tip.equals(before)).toBe(true);parts.dispose();
 });
});
