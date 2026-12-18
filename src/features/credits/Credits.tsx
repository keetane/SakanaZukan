import { encyclopediaPixelSprites } from "../../data/encyclopediaPixelSprites";
import {PixelArtworkCredit} from "../encyclopedia/PixelArtwork";
import { useI18n } from "../../i18n/context";
import { artworks, sources, artworkCredit, assetCounts } from "./assets";
import { PlateLabel, SourceLink } from "./Artwork";
import licenses from "../../data/softwareLicenses.json";
import informationSources from "../../data/informationSources.json";

export function Credits() {
  const { t, language } = useI18n();
  return <main id="main" className="page credits-page">
    <div className="page-heading"><div><span className="eyebrow">SOURCES & LICENSES</span><h1>{t("素材・出典・ライセンス")}</h1><p>{t("この海をつくる素材と、その利用条件。")}</p></div></div>
    <div className="notice"><p>{t("画像はすべてアプリに同梱しています。この画面の表示だけで外部通信は行いません。外部リンクを選ぶと、別のタブで資料サイトを開きます。")}</p></div>
    <section className="panel" data-testid="game-rights"><h2>{t("ゲーム本体のライセンス：なし")}</h2>
      <p>{t("ゲーム固有のコード・画面構成・文章には、再利用を許諾するライセンスを付与していません。著作権が成立する部分は All rights reserved です。著作権放棄を意味しません。")}</p>
      <p>{t("第三者の写真・図版・3D素材・ソフトウェア、および既存の独自CC0素材には、それぞれの利用条件が適用されます。本体の権利留保は、それらの再利用を制限しません。")}</p>
      <div className="source-links"><SourceLink href={`${import.meta.env.BASE_URL}GAME_RIGHTS.txt`}>{t("本体の権利表示")}</SourceLink><SourceLink href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`}>{t("全素材・ソフトウェアの権利表示")}</SourceLink></div>
    </section>
    <section className="panel"><h2>{t("図鑑のドット絵")}</h2>
      <p>{t("釣果と図鑑には{v0}種のドット絵を使用しています。", { v0: assetCounts.species })}</p>
      <p>{t("{v0}種は内蔵画像生成で個別に作成した透過PNGです。全身を保って縮小し、余白を付けています。", { v0: encyclopediaPixelSprites.filter(sprite => sprite.generated).length })}</p>
      <PixelArtworkCredit as="div" />
    </section>
    <section className="panel"><h2>{t("魚の写真・イラスト")}</h2>
      <p>{t("写真{v0}種・イラスト{v1}種／仮素材{v2}種。", { v0: assetCounts.photos, v1: assetCounts.illustrations, v2: assetCounts.placeholders })}</p>
      <p>{t("図鑑の詳細では、ドット絵と写真・資料図版を並べて表示します。画像ごとの出典は各欄で確認できます。")}</p>
      {sources.map(source => <article key={source.id} className="source-record">
        <h3><SourceLink href={source.recordUrl}>{language === "ja" ? source.titleJa : source.title}</SourceLink></h3>
        <p>{source.creators} · {source.publication}</p>
        <p>{language === "ja" ? source.holdingInstitutionJa : source.holdingInstitutionEn}</p>
        <p>{language === "ja" ? source.rightsSummaryJa : source.rightsSummaryEn}</p>
        <div className="source-links"><SourceLink href={source.termsUrl}>{t("二次利用条件")}</SourceLink><SourceLink href={source.rightsUrl}>{t("権利表示")}</SourceLink><SourceLink href={source.catalogUrl}>{t("魚名・図版の解説")}</SourceLink></div>
        <p className="small-note">{t("利用条件の確認日：{v0}", { v0: source.checkedAt })}</p>
      </article>)}
      <h3>{t("表示時の加工")}</h3>
      <p>{t("提供された画像をそのまま同梱し、画面では対象部分を拡大表示します。色・形の変更はありません。画像ごとの著作者・原資料・ライセンスを表示し、継承条件がある画像には同じライセンスを維持します。")}</p>
      <details><summary>{t("同梱画像の一覧（魚名を伏せて表示）")}</summary>
        <ul className="artwork-inventory">{artworks.map((artwork, i) => {
          const credit = artworkCredit(artwork);
          return <li key={artwork.id}>
            <strong>{t("画像素材 {v0}", { v0: String(i + 1).padStart(3, "0") })}</strong> · <PlateLabel artwork={artwork} />
            <span className="inventory-credit" data-credit-identity>{credit.creators} · {language === "ja" ? credit.holdingInstitutionJa : credit.holdingInstitutionEn}</span>
            <span className="inventory-credit" data-credit-identity>{credit.title}</span>
            {artwork.attributionNotice && <span className="inventory-credit" data-credit-identity>{artwork.attributionNotice}</span>}
            <span data-credit-identity title={credit.title}><SourceLink href={artwork.canvasUrl}>{t("原資料のページ")}</SourceLink></span>{" · "}
            <SourceLink href={credit.termsUrl}>{language === "ja" ? credit.licenseLabelJa : credit.licenseLabelEn}</SourceLink>
          </li>;
        })}</ul>
      </details>
    </section>
    <section className="panel"><h2>{t("アプリアイコン")}</h2>
      <img src={`${import.meta.env.BASE_URL}assets/icons/fishing.png`} alt={t("アプリアイコン")} width="96" height="96" />
      <p>{t("釣り上げた魚を描いたドット絵アイコンは、利用者の依頼で内蔵画像生成により制作しました。別途の再利用ライセンスは付与していません。")}</p>
      <p>UNLICENSED · {t("本体の権利表示")}</p>
    </section>
    <section className="panel"><h2>{t("提供された2Dドット絵素材")}</h2>
      <p>{t("6か所の釣り場背景は、利用者の依頼で内蔵画像生成によりドット絵として制作しました。タイトル・釣り人・魚・釣り具・演出には利用者提供のPNG素材を使い、配置やフレームを調整しています。")}</p>
      <p>{t("利用者の依頼に基づき、このアプリに組み込んで公開しています。このプロジェクトから別途の再利用ライセンスは付与しません。既存のCC0素材や図鑑写真とは別の扱いです。")}</p>
      <p>UNLICENSED · SakanaZukan_2D_pixel_pack / SakanaZukan_2D_stages_for_Codex / SakanaZukan_diving_assets_for_Codex</p>
    </section>
    <section className="panel"><h2>{t("独自制作の素材")}</h2>
      <p>{t("以前のクジラマーク、汎用シルエット、海と釣り道具のSVG、UIアイコン、合成した環境音2点・効果音7点は、このプロジェクトの独自制作素材です。CC0-1.0として提供します。第三者の図版とアプリのソースコードには適用しません。")}</p>
      <SourceLink href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0 Universal</SourceLink>
      <p>{t("フォントは端末のシステムフォントを使用し、フォントファイルを同梱していません。")}</p>
    </section>
    <section className="panel"><h2>{t("岩肌の3D素材")}</h2><p>{t("磯の岩肌には、Greg Zaal撮影・Dario Barresi制作のPoly Haven「Rock Face」を使用しています。色・法線・粗さの1K画像を同梱し、CC0-1.0で提供されています。")}</p><div className="source-links"><SourceLink href="https://polyhaven.com/a/rock_face">Poly Haven · Rock Face</SourceLink><SourceLink href="https://polyhaven.com/a/rock_face_01">Poly Haven · Rock Face 01 · Dario Barresi · CC0</SourceLink><SourceLink href="https://polyhaven.com/license">CC0 1.0</SourceLink></div></section>
    <section className="panel"><h2>{t("生き物の情報源")}</h2>
      <p>{t('214種類の特徴・生息地・行動などを出典に基づいて編集しています。大きさ・体重の計測方法、推定値、未確認の項目は区別して表示します。資料は各生き物の「生態情報の出典」から確認できます。')}</p>
      <p>{t('学名にはWoRMS、生態の数値・分布にはFishBase・SeaLifeBaseと公的機関・博物館・水族館などの資料を参照しています。データベース由来のデータにはCC BY-NC 4.0の非営利条件が適用されます。')}</p>
      {informationSources.map(source=><div key={source.name}><p data-credit-identity>{source.citation}</p><SourceLink href={source.termsUrl}>{t("利用条件")}</SourceLink></div>)}
      <p>{t('情報源ごとの利用条件はリンク先で確認できます。ゲーム本体と画像の権利は別です。')}</p>
      <div className="source-links"><SourceLink href="https://www.marinespecies.org/">WoRMS</SourceLink><SourceLink href="https://www.fishbase.se/">FishBase</SourceLink><SourceLink href="https://www.sealifebase.se/">SeaLifeBase</SourceLink></div>
    </section>
    <section className="panel"><h2>{t("ソフトウェアのライセンス")}</h2>
      <p>{t("以下はアプリに含まれる第三者ソフトウェアと、ビルド時に組み込むブラウザ用補助コードの著作権表示・ライセンス全文です。ゲーム本体の権利表示とは別に適用されます。")}</p>
      {licenses.map(license => <details key={license.name} className="software-license"><summary>{license.name} {license.version} · MIT</summary><pre lang="en">{license.text}</pre></details>)}
    </section>
  </main>;
}
