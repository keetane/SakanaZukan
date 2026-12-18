import config from '../../data/pixel2d.json';
import type {SpotId} from '../../types';
import {SceneController,type SceneSnapshot} from '../immersive/SceneController';
export const pixelStage=(spot:SpotId)=>config.stages[spot];
export const isPixelSpot=(spot:SpotId)=>config.spotIds.includes(spot);
/** Monotonic counters identify events; re-reading a snapshot never retriggers them. */
export class PixelAnimation {
 readonly controller=new SceneController('pier');
 sequence=0;lastEvent='idle';eventAge=10;
 private previous:SceneSnapshot|null=null;
 constructor(readonly reduced=false){}
 update(snapshot:SceneSnapshot,delta:number){
  this.controller.update(snapshot,delta);
  if(snapshot.paused)return;
  const dt=Math.max(0,Math.min(.06,delta));this.eventAge+=dt;
  if(this.previous){
   const event=snapshot.phase!==this.previous.phase?snapshot.phase:snapshot.incorrect>this.previous.incorrect?'incorrect':snapshot.correct>this.previous.correct?'correct':null;
   if(event){this.sequence++;this.lastEvent=event;this.eventAge=0;}
  }
  this.previous={...snapshot};
 }
 get pose(){const c=this.controller;if(c.phase==='casting')return {name:'cast' as const,frame:this.reduced?1:Math.min(2,Math.floor(c.cast*3))};if(c.phase==='landing'||this.lastEvent==='correct'&&this.eventAge<.32)return {name:'pull' as const,frame:this.reduced?1:Math.floor(c.time*8)%3};return {name:'idle' as const,frame:this.reduced?0:Math.floor(c.time*3.5)%4};}
 get progress(){return this.controller.progress;}
}
