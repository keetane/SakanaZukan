import { useI18n } from "../../i18n/context";
import { assetCounts } from "./assets";

export function AssetStatus({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <aside className="asset-status notice" data-testid="asset-status">
      <span>{t("図鑑の画像：{v0} / {v3}種（写真{v1}種・イラスト{v2}種）", { v0: assetCounts.total, v1: assetCounts.photos, v2: assetCounts.illustrations, v3: assetCounts.species })}</span>
      <button className="text-button" onClick={onOpen}>{t("出典と収録状況を見る")}</button>
    </aside>
  );
}
