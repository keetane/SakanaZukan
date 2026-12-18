import config from '../../data/pixelDiving.json';
import {divingAppearance} from '../../data/divingAppearance';
import {visualProgress,type SceneSnapshot} from '../immersive/SceneController';
export type DivingAsset = keyof typeof config.assets;
export type DivePhase = 'swim'|'aim'|'thrust'|'recover'|'caught';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
/** Group sprites are presentation only; the confirmed species always uses its existing photograph. */
export function divingTarget(fishId?:string|null):{asset:DivingAsset;representation:'group'|'generic'|'ambient'}|null {
 const asset=divingAppearance(fishId);
 if(!asset)return null;
 return {asset,representation:Object.hasOwn(config.bySpecies,fishId!)?'group':'generic'};
}
/** Reads bounded counter differences. It never calls the game, RNG, clock, collection or storage. */
export class DivingAnimation {
 time=0;landingTime=0;mistake=0;progress=0;phase:DivePhase='swim';
 targetFishId:string|null=null;
 private previous:SceneSnapshot|null=null;
 constructor(readonly reduced=false){}
 update(s:SceneSnapshot,delta:number){
  if(s.paused)return;
  const dt=Math.max(0,Math.min(.06,delta));this.time+=dt;
  const enteringLanding=s.phase==='landing'&&this.previous?.phase!=='landing';
  if(enteringLanding)this.landingTime=0;
  else if(s.phase==='landing')this.landingTime+=dt;
  if(this.previous){
   if(s.incorrect>this.previous.incorrect)this.mistake=1;
  }
  this.progress+=(visualProgress(s.points)-this.progress)*(1-Math.exp(-dt*7));
  this.mistake*=Math.exp(-dt*3);
  this.targetFishId=s.phase==='landing'?(s.catchFishId??null):(s.previewFishId??null);
  this.phase=s.phase==='landing'?(this.landingTime<config.timing.thrustStart?'aim':this.landingTime<config.timing.contact?'thrust':this.landingTime<config.timing.recoverEnd?'recover':'caught'):'swim';
  this.previous={...s};
 }
 get thrust(){return clamp((this.landingTime-config.timing.thrustStart)/(config.timing.contact-config.timing.thrustStart));}
 get recovery(){return clamp((this.landingTime-config.timing.contact)/(config.timing.recoverEnd-config.timing.contact));}
 get target(){return divingTarget(this.targetFishId);}
}
