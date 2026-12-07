import { useId, type ReactNode } from "react";
import type { Fish } from "../../types";
import { useI18n } from "../../i18n/context";
import { artworkByFishId, artworkCredit, type Artwork } from "./assets";

export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{children} ↗</a>;
}
export function PlateLabel({ artwork }: { artwork: Artwork }) {
  const { t } = useI18n();
  if (artwork.mediaType === "photo") return <>{t("写真")}</>;
  if (!artwork.plate) return <>{t("資料番号 {v0}", { v0: artwork.catalogId ?? artwork.id })}</>;
  return <>{t("図版 {v0}", { v0: artwork.plate })}{artwork.figure ? ` · ${t("図 {v0}", { v0: artwork.figure })}` : ""}</>;
}
export function FishArtwork({ fish, decorative = false, label }: { fish: Fish; decorative?: boolean; label?: string }) {
  const { t, fishName } = useI18n();
  const clipId = useId();
  const artwork = fish.assetStatus === "verified" ? artworkByFishId.get(fish.id) : undefined;
  if (!artwork) return <img loading="lazy" src={`${import.meta.env.BASE_URL}${fish.illustration}`} alt={decorative ? "" : t("種の姿を表していない汎用シルエット（仮素材）")} />;
  return <svg className="historical-artwork" data-testid="historical-artwork" viewBox={artwork.viewport.join(" ")} width={artwork.viewport[2]} height={artwork.viewport[3]} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : label ?? fishName(fish)} aria-hidden={decorative || undefined} overflow="hidden">
    <defs><clipPath id={clipId}>{artwork.clipPolygon ? <polygon points={artwork.clipPolygon} /> : <rect x={artwork.viewport[0]} y={artwork.viewport[1]} width={artwork.viewport[2]} height={artwork.viewport[3]} />}</clipPath></defs>
    <image clipPath={`url(#${clipId})`} href={`${import.meta.env.BASE_URL}${artwork.localPath}`} width={artwork.width} height={artwork.height} />
  </svg>;
}
export function ArtworkCredit({ fish, as: Tag = "figcaption" }: { fish: Fish; as?: "figcaption" | "div" }) {
  const { t, language } = useI18n();
  const artwork = artworkByFishId.get(fish.id);
  if (!artwork || fish.assetStatus !== "verified") return null;
  const source = artworkCredit(artwork);
  return <Tag className="artwork-credit">
    <span>{t("画像出典：")} <span data-credit-identity><SourceLink href={source.recordUrl}>{language === "ja" ? source.titleJa : source.title}</SourceLink></span> · <PlateLabel artwork={artwork} /></span>
    <span data-credit-identity>{artwork.creatorUrl ? <SourceLink href={artwork.creatorUrl}>{source.creators}</SourceLink> : source.creators}</span>
    {artwork.attributionNotice && <span data-credit-identity>{artwork.attributionNotice}</span>}
    <span>{language === "ja" ? source.holdingInstitutionJa : source.holdingInstitutionEn}</span>
    <SourceLink href={source.termsUrl}>{language === "ja" ? source.licenseLabelJa : source.licenseLabelEn}</SourceLink>
    <span>{(language === "ja" ? artwork.processingNoteJa : artwork.processingNoteEn) ?? (artwork.mediaType === "photo" ? t("写真。提供画像をそのまま同梱し、画面では対象部分を拡大表示しています。色・形の変更はありません。") : t("イラスト。提供図版をそのまま同梱し、画面では対象部分を拡大表示しています。色・形の変更はありません。"))}</span>
    {source.licenseId.startsWith('CC-BY-SA-') && <span>{t("この画像と表示用の切り抜きには、上記の同じライセンスが適用されます。")}</span>}
  </Tag>;
}
