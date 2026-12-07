import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "../../components/Modal";
import type { Fish } from "../../types";
import { useI18n } from "../../i18n/context";
import { ArtworkCredit, FishArtwork } from "./Artwork";

export function ArtworkSourceDialog({ fish, onClose, children }: { fish: Fish; onClose: () => void; children?: ReactNode }) {
  const { t } = useI18n();
  return <Modal title={t("出典とライセンス")} onClose={onClose} className="artwork-source-modal">
    <ArtworkCredit fish={fish} as="div" />
    {children}
  </Modal>;
}

export function ArtworkZoomDialog({ fish, label, onClose }: { fish: Fish; label?: string; onClose: () => void }) {
  const { t, fishName } = useI18n();
  const [zoom, setZoom] = useState(1);
  const [showSource, setShowSource] = useState(false);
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
      <button type="button" className="artwork-source-link" aria-haspopup="dialog" onClick={() => setShowSource(true)}>{t("出典")}</button>
    </div>
    <div ref={viewport} className="artwork-zoom-scroll" tabIndex={0} aria-label={t("拡大画像（スクロールできます）")}>
      <div className="artwork-zoom-canvas" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
        <FishArtwork fish={fish} label={label} />
      </div>
    </div>
    <p className="small-note">{t("倍率を上げると、スクロールや矢印キーで画像を見渡せます。")}</p>
    {showSource && <ArtworkSourceDialog fish={fish} onClose={() => setShowSource(false)} />}
  </Modal>;
}
