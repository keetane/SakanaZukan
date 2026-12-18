import {PixelSurface} from "../pixel2d/PixelSurface";
import {isPixelSpot} from "../pixel2d/animation";
import {useEffect,useRef,useState} from "react";
import type {SpotId} from "../../types";
import {useI18n} from "../../i18n/context";
import {SeaScene} from "../SeaScene";
import {resolveQuality,type Quality} from "./QualityManager";
import type {SceneSnapshot} from "./SceneController";
import type {FishingScene} from "./FishingScene";
function VoxelScene({spot,quality,reducedMotion,retry,read,onReady,onFault}:{spot:SpotId;quality:Quality;reducedMotion:boolean;retry:number;read:()=>SceneSnapshot;onReady:()=>void;onFault:()=>void}){
 const {t,spots}=useI18n();const mount=useRef<HTMLDivElement>(null),readRef=useRef(read),readyRef=useRef(onReady),faultRef=useRef(onFault);readRef.current=read;readyRef.current=onReady;faultRef.current=onFault;
 const [status,setStatus]=useState<'loading'|'3d'|'fallback'>('loading');
 useEffect(()=>{
  let cancelled=false,instance:Pick<FishingScene,"prepare"|"dispose"|"startLoop">|undefined;setStatus('loading');
  const fail=()=>{if(cancelled)return;instance?.dispose();instance=undefined;setStatus('fallback');faultRef.current();};
  void import('./FishingScene').then(m=>m.FishingScene).then(async(Scene)=>{
   if(cancelled||!mount.current)return;
   instance=new Scene(mount.current,spot,resolveQuality(quality,devicePixelRatio,navigator.hardwareConcurrency),()=>readRef.current(),reducedMotion,fail);
   await instance.prepare();if(cancelled){instance.dispose();return;}instance.startLoop();setStatus('3d');readyRef.current();
  }).catch(fail);
  return()=>{cancelled=true;instance?.dispose();};
 },[spot,quality,reducedMotion,retry]);
 useEffect(()=>{if(status==='fallback')readyRef.current();},[status]);
 const snapshot=read();
 return <div className={`sea-scene immersive-scene phase-${snapshot.phase}`} data-testid="sea-scene" data-renderer={status} data-ready={status!=='loading'} role="region" aria-label={t(spot==="diving" ? "モリをかまえた一人称の水中の眺め。" : "{v0}の海。手前に釣り竿とリールが見える一人称の眺め。",{v0:spots.find(s=>s.id===spot)?.name})}>
  <div className="webgl-mount" ref={mount} data-testid="webgl-scene" />
  {status==='loading'&&<p className="scene-notice" role="status">{t("海の景色を準備しています…")}</p>}
  {status==='fallback'&&<><SeaScene decorative spotId={spot} phase={snapshot.phase} points={snapshot.points} reel={snapshot.reel}/><p className="scene-notice" role="status">{t("3D表示を利用できないため、軽量の2D表示に切り替えました。")}</p></>}
 </div>;
}

export function ImmersiveScene(props:Parameters<typeof VoxelScene>[0]){
 return isPixelSpot(props.spot)?<PixelSurface {...props} fallback={<VoxelScene {...props}/>}/>:<VoxelScene {...props}/>;
}
