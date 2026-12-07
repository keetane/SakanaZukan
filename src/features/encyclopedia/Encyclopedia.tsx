import { useI18n } from "../../i18n/context";
import { useState } from "react";
import type { Fish, PlayerProfile } from "../../types";
import { fish } from "../fishing/catch";
import { collection } from "../statistics/aggregate";
import { Modal } from "../../components/Modal";
import { Icon } from "../../components/Icon";
import { FishArtwork, ArtworkCredit, SourceLink } from "../credits/Artwork";
import { assetCounts, sources, artworkByFishId } from "../credits/assets";
import { ArtworkSourceDialog, ArtworkZoomDialog } from "../credits/ArtworkDialogs";
import { IllustrationPreview } from "./IllustrationPreview";
export function FishImage({
  fish: creature,
  className = "",
  showCredit = true,
}: {
  fish: Fish;
  className?: string;
  showCredit?: boolean;
}) {
  const { t } = useI18n();

  return (
    <figure className={`fish-art ${className}`}>
      <FishArtwork fish={creature} />
      {showCredit && <ArtworkCredit fish={creature} />}
      {creature.assetStatus === "placeholder" && (
        <figcaption>{t("仮素材 · イラスト準備中")}</figcaption>
      )}
    </figure>
  );
}
export function Encyclopedia({ profile }: { profile: PlayerProfile }) {
  const { t, language, spots, fishName, fishDescription, formatDate } =
    useI18n();

  const [spot, setSpot] = useState("all"),
    [rarity, setRarity] = useState("all"),
    [filter, setFilter] = useState("all"),
    [detail, setDetail] = useState<Fish | null>(null);
  const [preview, setPreview] = useState(false);
  const [popup, setPopup] = useState<"source" | "zoom" | null>(null);
  const caught = collection(profile.sessions),
    count = Object.keys(caught).length;
  const items = fish.filter(
    (f) =>
      (spot === "all" || f.spotIds.includes(spot as never)) &&
      (rarity === "all" || f.rarity === Number(rarity)) &&
      (filter === "all" ||
        (filter === "caught" ? !!caught[f.id] : !caught[f.id])),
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
      <section className="collection-view-control" aria-label={t("図鑑の表示")}>
        <p>{count === 0
          ? t("まだ魚を釣っていないため、自分の図鑑はシルエットです。収録画像は下のボタンから確認できます。")
          : t("自分の図鑑では釣った魚の姿を表示します。収録画像は捕獲状況に関係なく確認できます。")}</p>
        <div className="collection-view-buttons">
          <button className="button secondary" aria-pressed={!preview} onClick={() => setPreview(false)}>{t("自分の図鑑")}</button>
          <button className="button secondary" aria-pressed={preview} onClick={() => setPreview(true)}>{t("写真・イラストを見る（{v0}種）", { v0: assetCounts.total })}</button>
        </div>
        <p className="small-note">{t("プレビューを見ても、捕獲済みの数や達成率は変わりません。")}</p>
      </section>
      {preview ? <IllustrationPreview /> : <>
      <div className="notice">
        <Icon name="book" />
        <span>
          {t(
            "写真{v0}種・イラスト{v1}種／仮素材{v2}種。生態説明・ゲーム内サイズは最終確認前です。",
            { v0: assetCounts.photos, v1: assetCounts.illustrations, v2: assetCounts.placeholders },
          )}
        </span>
      </div>
      <details className="collection-art-credits small-note">
        <summary>{t("画像の出典・利用条件")}</summary>
        {sources.map(source => <p key={source.id}>
          {t("画像出典：")} <SourceLink href={source.recordUrl}>{language === "ja" ? source.titleJa : source.title}</SourceLink>
          {" · "}{language === "ja" ? source.holdingInstitutionJa : source.holdingInstitutionEn}
          {" · "}{t("部分表示・拡大")}{" · "}<SourceLink href={source.termsUrl}>{t("二次利用条件")}</SourceLink>
        </p>)}
      </details>
      <div className="encyclopedia-layout">
      <aside className="filter-bar encyclopedia-filters" aria-label={t("図鑑の絞り込み")}>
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
            {[1, 2, 3, 4, 5].map((r) => (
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
          return (
            <button
              key={f.id}
              className={`fish-card ${known ? "known" : "unknown"}`}
              disabled={!known}
              onClick={() => setDetail(f)}
              aria-label={
                known
                  ? t("{v0}の詳細", { v0: fishName(f) })
                  : t("未捕獲の生き物")
              }
            >
              <span className="specimen-no">
                {String(fish.indexOf(f) + 1).padStart(3, "0")}
              </span>
              {known ? <FishArtwork fish={f} decorative /> : <img
                loading="lazy"
                src={`${import.meta.env.BASE_URL}assets/fish/fish-placeholder.svg`}
                alt=""
              />}
              <strong>{known ? fishName(f) : "？？？"}</strong>
              <small>
                {known
                  ? t("{v0} · {v1}匹", {
                      v0: "★".repeat(f.rarity),
                      v1: known.count,
                    })
                  : t("まだ出会っていません")}
              </small>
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
      </>}
      {detail && caught[detail.id] && (
        <Modal title={fishName(detail)} onClose={() => { setPopup(null); setDetail(null); }} className="fish-detail-modal">
          <p className="english-name">
            <span lang={language === "en" ? "ja" : "en"}>
              {language === "en" ? detail.name : detail.englishName}
            </span>{detail.category === "哺乳類" && <span> · {t(detail.category)}</span>}{" "}
            <em>{detail.acceptedScientificName ?? detail.scientificName}</em>
          </p>
          <FishImage fish={detail} showCredit={false} />
          <div className="fish-detail-meta">
            <div className="fish-detail-attribution">
              <div className="rarity">
                {"★".repeat(detail.rarity)}
                {"☆".repeat(5 - detail.rarity)}
              </div>
              <button type="button" className="artwork-source-link" aria-haspopup="dialog" onClick={() => setPopup("source")}>{t("出典")}</button>
            </div>
          {detail.assetStatus === "verified" &&
            <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => setPopup("zoom")}>
              <Icon name="expand" size={18} />{artworkByFishId.get(detail.id)?.mediaType === "photo" ? t("写真を拡大") : t("画像を拡大")}
            </button>
          }
          </div>
          <p>{fishDescription(detail)}</p>
          <p className="small-note">
            {t(
              "生態情報は最終確認前です。表示する大きさと重さはゲーム用の推定値です。",
            )}
          </p>
          <dl className="detail-grid">
            <div>
              <dt>{t("釣れる場所")}</dt>
              <dd>
                {detail.spotIds
                  .map((id) => spots.find((s) => s.id === id)?.name)
                  .join("・")}
              </dd>
            </div>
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
          </dl>
          {popup === "source" && <ArtworkSourceDialog fish={detail} onClose={() => setPopup(null)}>
          <p className="small-note">
            {t(
              "学名の出典：WoRMS（海産の分類群として{v0}種照合済み）。生態の照合先：FishBase / SeaLifeBase。和名対応・生態・サイズの個別の最終確認は未完了です。外部サイトへの自動接続はありません。", { v0: fish.length },
            )}
          </p>
          </ArtworkSourceDialog>}
          {popup === "zoom" && <ArtworkZoomDialog fish={detail} onClose={() => setPopup(null)} />}
        </Modal>
      )}
    </main>
  );
}
