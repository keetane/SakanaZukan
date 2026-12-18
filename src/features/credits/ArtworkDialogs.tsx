import {PixelFishArtwork,PixelArtworkCredit} from '../encyclopedia/PixelArtwork';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "../../components/Modal";
import type { Fish } from "../../types";
import { useI18n } from "../../i18n/context";
import { ArtworkCredit, FishArtwork } from "./Artwork";
import { artworkByFishId } from './assets';
import { SpeciesFacts } from '../encyclopedia/SpeciesFactsLoader';

export function ArtworkSourceDialog({ fish, onClose, children, pixel=false }: { fish: Fish; pixel?:boolean; onClose: () => void; children?: ReactNode }) {
  const { t } = useI18n();
  return <Modal title={t("出典とライセンス")} onClose={onClose} className="artwork-source-modal">
    {pixel?<PixelArtworkCredit fish={fish} as="div" />:<ArtworkCredit fish={fish} as="div" />}
    {children}
  </Modal>;
}

export function ArtworkZoomDialog({ fish, label, onClose, pixel=false, compare=false }: { fish: Fish; pixel?:boolean; compare?:boolean; label?: string; onClose: () => void }) {
  const { t, fishName } = useI18n();
  const [zoom, setZoom] = useState(1);
  const [source, setSource] = useState<'pixel'|'reference'|null>(null);
  const referenceLabel=t(artworkByFishId.get(fish.id)?.mediaType==='photo'?'写真':'資料図版');
  const zoomId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const center = useRef<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const area = viewport.current, point = center.current;
    if (area && point) {
      area.scrollLeft = point.x * zoom - area.clientWidth / 2;
      area.scrollTop = point.y * zoom - area.clientHeight / 2;
      center.current = null;
    }
  }, [zoom]);
  return <Modal title={t("{v0}の拡大画像", { v0: label ?? fishName(fish) })} onClose={onClose} className="artwork-zoom-modal">
    <div className="artwork-zoom-toolbar">
      <div className="artwork-zoom-control">
        <label htmlFor={zoomId}>{t("表示倍率")}</label>
        <select id={zoomId} value={zoom} onChange={event => {
          const next = Number(event.target.value);
          if (![1, 1.5, 2, 3].includes(next) || next === zoom) return;
          const area = viewport.current;
          if (area) center.current = {
            x: (area.scrollLeft + area.clientWidth / 2) / zoom,
            y: (area.scrollTop + area.clientHeight / 2) / zoom,
          };
          setZoom(next);
        }}>
          {[1, 1.5, 2, 3].map(value => <option key={value} value={value}>{value * 100}%</option>)}
        </select>
      </div>
      {!compare&&<button type="button" className="artwork-source-link" aria-haspopup="dialog" onClick={() => setSource(pixel?'pixel':'reference')}>{t("出典")}</button>}
    </div>
    <div ref={viewport} className="artwork-zoom-scroll" tabIndex={0} aria-label={t("拡大画像（スクロールできます）")}>
      <div className={`artwork-zoom-canvas ${compare?'artwork-comparison':''}`} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
        {compare?<>
          <figure data-artwork-kind="pixel">
            <figcaption><h3>{t('ドット絵')}</h3><button type="button" className="artwork-source-link" aria-label={t('{v0}の出典',{v0:t('ドット絵')})} aria-haspopup="dialog" onClick={()=>setSource('pixel')}>{t('出典')}</button></figcaption>
            <div className="comparison-image"><PixelFishArtwork fish={fish} label={`${fishName(fish)} · ${t('ドット絵')}`} /></div>
          </figure>
          <figure data-artwork-kind="reference">
            <figcaption><h3>{referenceLabel}</h3><button type="button" className="artwork-source-link" aria-label={t('{v0}の出典',{v0:referenceLabel})} aria-haspopup="dialog" onClick={()=>setSource('reference')}>{t('出典')}</button></figcaption>
            <div className="comparison-image"><FishArtwork fish={fish} label={`${fishName(fish)} · ${referenceLabel}`} /></div>
          </figure>
        </>:pixel?<PixelFishArtwork fish={fish} label={label} />:<FishArtwork fish={fish} label={label} />}
      </div>
    </div>
    {compare&&artworkByFishId.get(fish.id)?.mediaType!=='photo'&&<p className="small-note">{t('この生き物の写真は未収録のため、資料図版を表示しています。')}</p>}
    <p className="small-note">{t("倍率を上げると、スクロールや矢印キーで画像を見渡せます。")}</p>
    {compare && <SpeciesFacts fish={fish} />}
    {source && <ArtworkSourceDialog fish={fish} pixel={source==='pixel'} onClose={() => setSource(null)} />}
  </Modal>;
}
