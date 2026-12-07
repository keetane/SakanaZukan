import { useI18n } from "../../i18n/context";
import { useState } from "react";
import type { Fish } from "../../types";
import { Icon } from "../../components/Icon";
import { fishById } from "../fishing/catch";
import { artworks, assetCounts } from "../credits/assets";
import { ArtworkCredit, FishArtwork } from "../credits/Artwork";
import { ArtworkZoomDialog } from "../credits/ArtworkDialogs";

// A read-only view of bundled assets, independent of the player's collection.
export function IllustrationPreview() {
  const { t } = useI18n();
  const [zoomed, setZoomed] = useState<{ fish: Fish; label: string } | null>(null);
  return <section aria-label={t("収録画像のプレビュー")} data-testid="illustration-preview">
    <p className="notice">{t("写真{v0}種・イラスト{v1}種を表示しています。未準備は{v2}種です。魚名・生態・自分の記録は通常の図鑑で初捕獲後に開きます。", { v0: assetCounts.photos, v1: assetCounts.illustrations, v2: assetCounts.placeholders })}</p>
    <p className="small-note">{t("写真には水族館・採集標本・飼育個体も含まれ、色や姿は成長段階や撮影条件によって異なります。")}</p>
    <div className="illustration-preview-grid">
      {artworks.map((artwork, i) => {
        const creature = fishById.get(artwork.fishId)!;
        const label = t("画像素材 {v0}", { v0: String(i + 1).padStart(3, "0") });
        return <article className="illustration-preview-card" key={artwork.id} aria-label={label}>
          <figure><FishArtwork fish={creature} label={label} /><figcaption>{label} · {artwork.mediaType === "photo" ? t("写真") : t("イラスト")}</figcaption></figure>
          <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => setZoomed({ fish: creature, label })}>
            <Icon name="expand" size={18} />{artwork.mediaType === "photo" ? t("写真を拡大") : t("画像を拡大")}
          </button>
          <details><summary>{t("出典とライセンス")}</summary><ArtworkCredit fish={creature} as="div" /></details>
        </article>;
      })}
    </div>
    {zoomed && <ArtworkZoomDialog fish={zoomed.fish} label={zoomed.label} onClose={() => setZoomed(null)} />}
  </section>;
}
