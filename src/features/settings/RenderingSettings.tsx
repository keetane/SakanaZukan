import {useI18n} from '../../i18n/context';
import {isQuality,type Quality} from '../../rendering/immersive/QualityManager';
export function RenderingSettings({quality,reducedMotion,onQuality,onReduced,disabled=false}:{quality:Quality;reducedMotion:boolean;onQuality:(q:Quality)=>void;onReduced:(v:boolean)=>void;disabled?:boolean}){
 const{t}=useI18n();
 return <div className="render-settings"><label className="setting-select">{t("描画品質")}<select aria-label={t("描画品質")} value={quality} disabled={disabled} onChange={event=>{if(isQuality(event.target.value))onQuality(event.target.value);}}><option value="auto">{t("自動")}</option><option value="high">{t("高品質")}</option><option value="standard">{t("標準")}</option><option value="light">{t("軽量")}</option></select></label>
 <label className="toggle-row"><span>{t("カメラの揺れと水しぶきを減らす")}</span><input type="checkbox" checked={reducedMotion} disabled={disabled} onChange={e=>onReduced(e.target.checked)}/></label><p className="small-note">{t("端末の「視差効果を減らす」設定も反映します。重いときは軽量を選んでください。")}</p></div>;
}
