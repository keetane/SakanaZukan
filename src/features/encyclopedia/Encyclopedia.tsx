import {PixelFishArtwork,PixelArtworkCredit} from './PixelArtwork';
import { useI18n } from "../../i18n/context";
import { useState } from "react";
import type { Fish, PlayerProfile } from "../../types";
import { fish } from "../fishing/catch";
import { collection } from "../statistics/aggregate";
import { Modal } from "../../components/Modal";
import { ArtworkComparison } from "../credits/ArtworkComparison";
import { RarityBadge } from "./RarityBadge";
import { creatureInfo, matchesCreatureSearch } from "./creatureInfo";
import { SpeciesFacts } from "./SpeciesFactsLoader";
import { FishArtwork, ArtworkCredit } from "../credits/Artwork";

export function FishImage({
  fish: creature,
  className = "",
  showCredit = true,
  pixel = true,
}: {
  fish: Fish;
  className?: string;
  showCredit?: boolean;
  pixel?: boolean;
}) {
  const { t } = useI18n();

  return (
    <figure className={`fish-art ${className}`}>
      {pixel?<PixelFishArtwork fish={creature} />:<FishArtwork fish={creature} />}
      {showCredit && (pixel?<PixelArtworkCredit fish={creature} />:<ArtworkCredit fish={creature} />)}
      {creature.assetStatus === "placeholder" && (
        <figcaption>{t("仮素材 · イラスト準備中")}</figcaption>
      )}
    </figure>
  );
}
export function Encyclopedia({ profile }: { profile: PlayerProfile }) {
  const { t, language, spots, fishName, formatDate } =
    useI18n();

  const [spot, setSpot] = useState("all"),
    [rarity, setRarity] = useState("all"),
    [filter, setFilter] = useState("all"),
    [query, setQuery] = useState(""),
    [detail, setDetail] = useState<Fish | null>(null);
  const info = detail ? creatureInfo(detail.id) : undefined;
  const caught = collection(profile.sessions),
    count = Object.keys(caught).length;
  const items = fish.filter(
    (f) =>
      matchesCreatureSearch(f, query) &&
      (spot === "all" || f.spotIds.includes(spot as never)) &&
      (rarity === "all" || f.rarity === Number(rarity)) &&
      (filter === "all" || (filter === "unknown" ? !caught[f.id] : !!caught[f.id])),
  );
  return (
    <main id="main" className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR OCEAN COLLECTION</span>
          <h1>{t("海の生き物図鑑")}</h1>
          <p>{t("ひとつの出会いが、次の冒険になる。")}</p>
        </div>
        <div className="collection-total">
          <strong>
            {count}
            <small>{t(" / {v0} 種", { v0: fish.length })}</small>
          </strong>
          <span>{t("達成率 {v0}%", { v0: Number((count * 100 / fish.length).toFixed(1)) })}</span>
          <progress value={count} max={fish.length} aria-label={t("図鑑達成率")} />
        </div>
      </div>
      <div className="encyclopedia-layout">
      <aside className="filter-bar encyclopedia-filters" aria-label={t("図鑑の絞り込み")}>
        <label>{t("生き物を検索")}<input type="search" value={query} maxLength={120} placeholder={t("和名・英名・学名")} onChange={e => setQuery(e.target.value)} /></label>
        <label>
          {t("釣り場")}
          <select value={spot} onChange={(e) => setSpot(e.target.value)}>
            <option value="all">{t("すべての海")}</option>
            {spots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("レアリティ")}
          <select value={rarity} onChange={(e) => setRarity(e.target.value)}>
            <option value="all">{t("すべてのレアリティ")}</option>
            {[1, 2, 3, 4, 5, 6].map((r) => (
              <option key={r} value={r}>
                {"★".repeat(r)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("捕獲状況")}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">{t("すべて")}</option>
            <option value="caught">{t("出会った生き物")}</option>
            <option value="unknown">{t("まだの生き物")}</option>
          </select>
        </label>
        <span>{t("{v0}種を表示", { v0: items.length })}</span>
      </aside>
      <div className="encyclopedia-results">
      <div className="fish-grid">
        {items.map((f) => {
          const known = caught[f.id];
          const imageOpen = !!known || filter === "unknown";
          return (
            <button
              key={f.id}
              className={`fish-card ${known ? "known" : "unknown"}${imageOpen ? "" : " image-locked"}`}
              disabled={!imageOpen}
              onClick={() => setDetail(f)}
              aria-label={t("{v0}の詳細", { v0: fishName(f) })}
            >
              <span className="specimen-no">
                {String(fish.indexOf(f) + 1).padStart(3, "0")}
              </span>
              {imageOpen ? <PixelFishArtwork fish={f} decorative /> : <span className="unseen-species-art" data-testid="locked-fish-image" aria-hidden="true">?</span>}
              <strong>{fishName(f)}</strong>
              <RarityBadge fish={f} />
              <small>{known ? t("{v0}匹", { v0: known.count }) : t("まだ出会っていません")}</small>
              {known && f.assetStatus === "placeholder" && <span className="asset-mini">{t("仮素材")}</span>}
            </button>
          );
        })}
      </div>
      {!items.length && (
        <div className="empty-state">
          {t("この条件の生き物はまだいません。条件を変えてみよう。")}
        </div>
      )}
      </div>
      </div>
      {detail && (
        <Modal title={fishName(detail)} onClose={() => setDetail(null)} className="fish-detail-modal">
          <p className="english-name">
            <span lang={language === "en" ? "ja" : "en"}>
              {language === "en" ? detail.name : detail.englishName}
            </span>{detail.category === "哺乳類" && <span> · {t(detail.category)}</span>}{" "}
            <em>{detail.acceptedScientificName ?? detail.scientificName}</em>
          </p>
          <ArtworkComparison key={detail.id} fish={detail} />
          <div className="fish-detail-meta"><RarityBadge fish={detail} /></div>
          <SpeciesFacts key={detail.id} fish={detail} />
          {info?.danger && <p className="creature-danger"><strong>{t("危険生物")}</strong> · {info.danger[language]}</p>}
          <h3 className="fish-game-records-heading">{t("ゲームでの記録")}</h3>
          <dl className="detail-grid">
            <div>
              <dt>{t("釣れる場所")}</dt>
              <dd>
                {detail.spotIds
                  .map((id) => spots.find((s) => s.id === id)?.name)
                  .join("・")}
              </dd>
            </div>
            {caught[detail.id] && <>
            <div>
              <dt>{t("自己最大（{v0}）", { v0: t(detail.measurement) })}</dt>
              <dd>{caught[detail.id].maxLength.toFixed(1)} cm</dd>
            </div>
            <div>
              <dt>{t("自己最大重量")}</dt>
              <dd>{caught[detail.id].maxWeight.toFixed(3)} kg</dd>
            </div>
            <div>
              <dt>{t("累計捕獲")}</dt>
              <dd>{t("{v0}匹", { v0: caught[detail.id].count })}</dd>
            </div>
            <div>
              <dt>{t("はじめての出会い")}</dt>
              <dd>{formatDate(caught[detail.id].firstDate)}</dd>
            </div>
            </>}
          </dl>
        </Modal>
      )}
    </main>
  );
}
