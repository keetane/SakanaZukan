import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {SpotId} from '../../types';
import type {SceneSnapshot} from '../immersive/SceneController';
import {resolveQuality,type Quality} from '../immersive/QualityManager';
import type {PixelScene} from './PixelScene';
import {useI18n} from '../../i18n/context';
export function PixelSurface({spot,quality,reducedMotion,retry,read,onReady,onFault,fallback}:{spot:SpotId;quality:Quality;reducedMotion:boolean;retry:number;read:()=>SceneSnapshot;onReady:()=>void;onFault:()=>void;fallback:ReactNode}){
 const {t,spots}=useI18n(),mount=useRef<HTMLDivElement>(null),callbacks=useRef({read,onReady,onFault});callbacks.current={read,onReady,onFault};
 const [status,setStatus]=useState<'loading'|'2d'|'failed'>('loading');
 useEffect(()=>{let cancelled=false,scene:PixelScene|undefined;setStatus('loading');const fail=()=>{if(cancelled)return;scene?.dispose();scene=undefined;callbacks.current.onFault();setStatus('failed');};
 void import('./PixelScene').then(async({PixelScene})=>{if(cancelled||!mount.current)return;const instance=new PixelScene(mount.current,()=>callbacks.current.read(),reducedMotion,resolveQuality(quality,devicePixelRatio,navigator.hardwareConcurrency)==='light',fail,spot);scene=instance;await instance.prepare();if(cancelled){instance.dispose();return;}instance.startLoop();setStatus('2d');callbacks.current.onReady();}).catch(fail);
 return()=>{cancelled=true;scene?.dispose();};
 },[spot,quality,reducedMotion,retry]);
 return <><div style={status==='failed'?{display:'none'}:undefined} className={`sea-scene ${status==='failed'?'':'immersive-scene'} pixel-scene phase-${read().phase}`} data-testid="sea-scene" data-renderer={status} data-ready={status==='2d'} role="region" aria-label={t('{v0}の横視点の海。',{v0:spots.find(s=>s.id===spot)?.name})}>
 <div className="webgl-mount pixel-mount" ref={mount} data-testid="pixel-scene"/>
 {status==='loading'&&<p className="scene-notice" role="status">{t('海の景色を準備しています…')}</p>}
 </div>{status==='failed'&&<>{fallback}<p className="scene-notice" role="status">{t('2D画像を読み込めなかったため、既存の3D表示に切り替えました。')}</p></>}</>;
}
