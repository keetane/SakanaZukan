# 図鑑の写真を提供PNGへ差し替え（2026-12-12）

## 対象と対応表

PROMPT_replace_photos_with_pixel_art_images.md、README_FIRST.md、species_manifest.json/CSV、FISH_LIST.mdを確認。全200件の番号/和名/英名/分類が既存図鑑マスターと一致し、元FISH_LIST.mdもアプリのdocs/FISH_LIST.mdとバイト一致する。manifestのfileを既存の安定魚種IDへ対応付けた。似た種をまとめたり別ファイルへ入れ替えたりしていない。

200個別PNG（計14,873,167バイト、264–265px四方RGBA、200個の異なるSHA-256）を元バイト列のまま同梱。PNGの再描画・生成・色や形の変更はしていない。透明余白を除く表示窓をSVGに設定し、一覧/詳細/拡大で同じPNG・同じ表示窓を利用する。元シート/指示書はpublicに入れない。

## 変更範囲と互換性

図鑑の捕獲済み一覧・全収録画像プレビュー・個別詳細・拡大画像・出典表示を差し替え。未捕獲カードのシルエット/非活性、表示順序、釣り場/レアリティ/捕獲フィルター、名前/説明/数値、捕獲数/最大記録/達成率は維持。倍率、スクロール/矢印キー、出典ポップアップ、フォーカス復帰は既存構造のまま。

指示書の「Change only the encyclopedia image source wiring」に従い、釣果/結果で使う従来の写真とその出典/ライセンスは維持。ゲーム・魚種・保存の8ファイル（fish/diving/scoring/game/catch/score/repository/types）を差し替え前後のSHA-256で照合し、完全一致を確認。保存スキーマ移行は行っていない。旧文字コンボ等の記録も変更しない。

新PNGに旧写真のCCライセンス/原作者を表示しない。利用者提供の別パックとして出典と提供資料の状態を表示し、再利用許諾/AI生成を推定しない。元写真は既存用途と配布のため権利台帳を保持する。現在の配布ゲートは従来300+図鑑200の計500素材を検査する。

## 元素材の品質課題

提供された個別PNGに、すでに魚体の見切れや隣セルの断片が含まれる。目視例:

- 001ヒトデ: 下側の腕が画像端で切れている。
- 102ナガスクジラ: 右側の尾部が画像端で切れている。
- 200マボヤ: 左端に隣の生物の一部が入っている。
- プレビューの一部セル: 上端などに別セル由来の断片がある。

これはWeb上の追加クリップや読込失敗ではなく、元PNGの内容。今回の「画像の対応と表示経路だけ」の範囲では再切り出しや生成で補わない。元シートから正しい領域を再切り出しした提供PNGへの交換は未対応。種別の生物学的な描写精度を新たに校閲したものでもない。差し替えと読込の完了を、素材品質の完全な完成とは表現しない。

## 検証

- `npm test`: 17ファイル236件成功。追加5件は全200対応、原PNG/ハッシュ/寸法/表示窓、写真と分けた権利表示、旧捕獲記録/進捗/レアリティ/保存/RNG不変を確認。既存の写真来歴・ライセンス/原バイト列検証も維持。
- `npm run build`: 型チェック・Vite・500素材の配布/権利表示/ハッシュゲート成功。参照資料、元シート、テスト、env、sourcemapを配布しない。既存の500kB超チャンク警告は残る。
- 初回E2E19件中15件成功。PC/390pxで200種すべての詳細画像とPNGの読込/出典、空図鑑の200PNGのデコード、捕獲前の秘匿、サイドバー、従来写真の釣果/結果、旧記録・進捗と日英を確認。4件は更新したテスト内のsprite変数定義漏れで停止したため修正（製品側の変数ではない）。修正後の4件と通常プレイ→図鑑・保存、英語の共通経路2件を再実行して6件成功（46.9秒）。重複を除く21項目を再実行込みで確認した。全E2Eの通し再実行は今回行っていない。

主な撮影画像はdocs/previews/encyclopedia-pixel/。画像の見切れ/断片は元PNGと画面を照合して確認した。実ユーザーの保存は操作せず、独立Chrome・架空プロフィールを使用。

## 主な変更ファイル

- src/data/encyclopediaPixelSprites.json/.ts: 安定IDとmanifestの表示専用対応。
- src/features/encyclopedia/PixelArtwork.tsx: 原PNGのSVG表示窓と専用の出典表示。
- Encyclopedia.tsx / IllustrationPreview.tsx / credits/ArtworkDialogs.tsx: 図鑑の一覧/詳細/拡大と元写真の用途を分離。
- credits/Credits.tsx / src/i18n/en.json / src/styles.css: 正しい素材種別の出典・日英・既存寸法を継承する表示。
- public/assets/encyclopedia2d_pixel/species/: 200原PNG。
- docs/encyclopedia-pixel/: 原資料、対応、来歴、保護対象8ファイルの差し替え前ハッシュ、計画と本記録。
- scripts/generate-notices.mjs / check-publication.mjs、public/ATTRIBUTIONS.json / THIRD_PARTY_NOTICES.txt: 新200PNGの個別ハッシュ/出典と配布検査。
- tests/unit/encyclopedia-pixel.test.ts / tests/e2e/assets.spec.ts / expansion.spec.ts: 対応・読込・出典・既存用途と保存の回帰。
- README.md / DESIGN.md / ASSET_LICENSES.md: 適用範囲・追加方法・権利/品質課題。

## 安全と未確認事項

20項目の適用範囲はPLAN.md。新しい外部送信・依存・API・課金・認証/DB・アップロード経路なし。固定ローカルパスはビルドで許可リスト・ハッシュ検証する。元素材の原作者/原ライセンスの詳細は提供資料にないため、公開権限を推定しない。今回の外部公開/commit/pushなし。Safari/Firefox・実機全般・長期負荷や全体のセキュリティ監査は未実施。

根拠: encyclopediaPixelSprites.ts（固定のID/パス対応）、PixelArtwork.tsx（BASE_URLとローカルPNGのみ、Reactのテキスト出力）、ArtworkDialogs.tsx（図鑑の場合だけpixelを選択）、generate-notices.mjs（ID/順序/名前/パス/ハッシュの拒否検証）、unchanged-baseline.json（保護対象8ファイル）、unit/encyclopedia-pixel.test.tsとe2e/assets.spec.ts（原バイト列/描画/保存/ネットワーク）。

## ランチャーと普段のアプリURL

`npm run launcher:build`成功。旧アプリをバックアップし、509同梱Webファイルのdistとの全ハッシュ一致・アドホック署名を確認。日英起動・不要なウィンドウ0・サーバー拒否ケースの8テスト成功。

実際の127.0.0.1:5173を独立Chromeで開き、1365px日本語/390px英語で各200PNGをデコードし、manifestのパス順序・捕獲済み200カード・同一PNGの詳細/拡大・出典を確認。新規プロフィールのプレビュー前後、および旧形式捕獲記録を入れた架空プロフィールの詳細/倍率操作前後で、localStorageのバイト列が一致した。画像破損なし、図鑑の表示で元写真ファイルの要求なし、全要求が同一オリジンであることを確認。

結果: docs/previews/encyclopedia-pixel/bundled-verification.json。撮影: bundled-preview-{1365,390}.png、bundled-collection-{1365,390}.png、bundled-detail-{1365,390}.png、bundled-zoom-{1365,390}.png。実ユーザーのブラウザ/保存を操作していない。表示更新にはブラウザの再読み込みが必要。

最終の保護対象8ファイルのSHA-256照合と`git diff --check`も成功。参照用の行番号: encyclopediaPixelSprites.ts:6、PixelArtwork.tsx:9、ArtworkDialogs.tsx:8 / :16、Encyclopedia.tsx:149 / :184、generate-notices.mjs:37–46。公開/commit/pushは行っていない。
