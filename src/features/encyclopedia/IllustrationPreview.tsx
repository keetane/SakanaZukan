import { RarityBadge } from "./RarityBadge";
import { useI18n } from "../../i18n/context";
import { useState } from "react";
import type { Fish } from "../../types";
import { Icon } from "../../components/Icon";
import { fishById } from "../fishing/catch";
import {encyclopediaPixelSprites} from "../../data/encyclopediaPixelSprites";
import {PixelFishArtwork} from "./PixelArtwork";
import { ArtworkZoomDialog } from "../credits/ArtworkDialogs";

// A read-only view of bundled assets, independent of the player's collection.
export function IllustrationPreview() {
  const { t, fishName } = useI18n();
  const [zoomed, setZoomed] = useState<Fish | null>(null);
  return <section aria-label={t("収録画像のプレビュー")} data-testid="illustration-preview">
    <p className="notice">{t("{v0}種の名前とレアリティを表示しています。捕獲記録は自分の図鑑で確認できます。", { v0: encyclopediaPixelSprites.length })}</p>
    <p className="small-note">{t("ドット絵は生き物を描いたイラストです。実物の姿や色を厳密に再現するものではありません。")}</p>
    <div className="illustration-preview-grid">
      {encyclopediaPixelSprites.map((artwork) => {
        const creature = fishById.get(artwork.fishId)!;
        const label = fishName(creature);
        return <article className="illustration-preview-card" key={artwork.fishId} aria-label={label}>
          <figure><PixelFishArtwork fish={creature} label={label} /><figcaption><span className="preview-species-name">{label}</span><RarityBadge fish={creature} /></figcaption></figure>
          <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => setZoomed(creature)}>
            <Icon name="expand" size={18} />{t("画像を拡大")}
          </button>
        </article>;
      })}
    </div>
    {zoomed && <ArtworkZoomDialog pixel compare fish={zoomed} onClose={() => setZoomed(null)} />}
  </section>;
}
