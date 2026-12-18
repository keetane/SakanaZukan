# 追加ステージ・トップ画面の検証（2026-12-12）

この段階の素材待ちは、その後の追加パックで解消しました。現行の素潜り演出は [DIVING_VALIDATION.md](DIVING_VALIDATION.md) を参照。

## 実装範囲

ユーザー提供のSakanaZukan_2D_stages_for_Codex/CODEX_PROMPT.mdとSTAGE_ASSET_MANIFEST.json、7枚の原寸画像を確認した。追加パックをもとに、全6釣り場・最高解放場の測定背景・トップ画面を提供PNGへ統合。画像は再描画・加工せず、元バイト列のまま使う。追加7PNGは計14,188,496バイト、全65PNGは計16,237,687バイト。各場では選択した背景1枚と共通スプライトを読み、全場の背景を一括ロードしない。旧来のボクセル3Dは読込/Canvas障害時代替に保持する。

|既存のID|追加manifestのID|専用背景|表示方針|
|---|---|---|---|
|pier|tropical_default|stage_tropical_default.png|桟橋に既存釣り人|
|beach|beach|stage_beach.png|砂地に既存釣り人|
|rocks|rocky_shore|stage_rocky_shore.png|岩の足場に既存釣り人|
|diving|skin_diving|stage_skin_diving.png|背景・環境魚・泡、既存発見写真|
|offshore|offshore|stage_offshore.png|左の画面外から提供竿|
|deep|deep_sea|stage_deep_sea.png|夜の海、左の画面外から提供竿|

トップはtitle_screen.png全体に、実際の開始・図鑑・記録ボタンを重ねる。日英切替、船長作成/選択、既存メニューを保持。既存の魚マスター、問題、制限時間、正誤判定、10問ごと+5の問題コンボ、解放条件、保存キー/schemaは変更していない。

## 素材待ち・未実装

ユーザー回答「素材は後で渡すので、背景とトップ画面を先に完成させる」に従い、AI生成を行っていない。**ダイバー・モリ・独立ウニ素材による接近・構え・突き・回収アニメーションは未実装**。背景に描かれた魚/ウニは装飾。既存24種の発見/捕獲と魚図鑑写真の表示を維持し、装飾やアニメーションで捕獲記録を増やさない。近景の船画像もないため沖合/深海で人を水面に浮かせず画面外に置く。遠景の船や桟橋は提供背景の一部。

汎用の魚スプライトは環境演出で、魚200種の個別透過アニメーション素材ではない。全種個別の2D魚体、低性能端末/Chromebook/iPad実機、長時間の熱負荷は未検証。Viteの既存500kB超チャンク警告は残る。提供タイトルのロゴ文字は画像に描かれた日本語のままで、操作ボタンと周辺UIは日英に切り替わる。

## 画面の目視確認

独立したheadless Chrome、架空プロフィールで撮影。背景・水面と岸の足元・竿先/糸・HUD・魚写真の位置を画像で確認した。1672×941の全体表示で左右切り取りなし。背景と動くスプライトは別レイヤー、タイピングはDOM。素潜りでは竿・浮き・釣り人を非表示にしている。

- docs/previews/stages-title-desktop.png / stages-title-mobile.png
- docs/previews/stage-{pier,beach,rocks,diving,offshore,deep}.png
- test-results/stage-mobile-{beach,rocks,diving,offshore,deep}.png

390pxで画像内ロゴを残し、ボタンを中央下に配置。ボタンは44px以上、日英の3操作が背景内へ収まることをブラウザで検証。全場で縦横比と横スクロールなし、最初の文字での開始を確認する。

## 検証結果

- 単体: `npm test`、15ファイル225件成功。65PNGのSHA-256/実寸/元パック一致、同一入力・時計・RNGでの2D/3Dの点数/コンボ/釣果/図鑑一致、旧コンボ保存の互換性を含む。
- 2D関連の先行E2E: 36件成功。全釣り場の入力、コンボ/訂正、測定、一時停止、終了と保存、画像失敗/再試行、残した3DのWebGL消失を含む。
- トップ専用4件は日英・1365/390pxで成功。追加モバイルテスト初回は架空プロフィールの非同期保存を待たず読み出して失敗したため、保存完了を待つセットアップへ修正。製品コード/実ユーザーデータは変更していない。
- ビルド: 型チェック・Vite・290登録素材の配布/ハッシュ/権利表示ゲート成功。配布物に元指示書、参照図、テスト、env、sourcemapを含めない。

全E2E初回では旧タイトル背景のCSS要素を探す検査が失敗し、新しいtitle-art要素へ変更。また秒境界ちょうどのHUD読出しで30/29の差が出た検査は、次RAFを含めて1100ms進めてから読むよう修正。製品の採点/時計処理は変更していない。
最終E2E: 全101件の初回は99件成功・上記2件失敗（10.5分）。修正した2件を `npm run test:e2e -- tests/e2e/app.spec.ts --grep 'pause excludes time|reduced motion keeps'` で再実行し、2件成功（9.3秒）。全101の検証項目を再実行込みで確認済み。新規9件（日英トップ4・追加場モバイル5）は全件成功。性能・ランチャー結果は以下。

## 安全境界と根拠

新依存・外部API・アップロード・認証/DB・有料処理を追加していない。実ユーザーの保存を操作せず、独立Chromeの架空プロフィールで検証する。20項目の適用範囲はPLAN.md。秘密・外部送信の安全性全般を監査済みとするものではない。

- 固定した同一オリジン画像だけを取得: PixelScene.ts:9、:29。ユーザー入力からURL/HTML/コードを生成しない。
- snapshotの読み取りのみ: PixelScene.ts:35。得点・タイマー・抽選・保存を呼ぶ依存を持たない。
- Canvas障害を停止へ接続: PixelScene.ts:26、PixelSurface.tsx:10。RAF/観測/読込/イベント解放: PixelScene.ts:71。
- タイトル操作は既存navigateへ接続: App.tsx:461、:930。新たな保存/外部操作は追加しない。
- 画像の固定パス/ハッシュ/UNLICENSEDと提供元: generate-notices.mjs:30–36、:50。配布範囲は既存check-publication.mjs。
- 単体/e2e: pixel2d.test.ts、stage-assets.spec.ts、immersive.spec.ts、diving.spec.ts、ux-refinement.spec.ts。ネットワーク要求の同一オリジン検証、図鑑/保存の既存回帰を維持。

公開、commit、pushは行っていない。

## ローカル.appへの反映

`npm run launcher:build`成功。旧アプリを.launcher-backupsへ保存し、299 Webファイルのdistとの全ハッシュ一致、アドホック署名を確認した。型チェック・290素材ゲートも再成功。ネイティブ/サーバーテスト8件成功（日英で不要なウィンドウ0、ポート占有を奪わない、Host/パス/書込拒否、終了時の一時ポート解放）。

実際の更新.app内のserver.mjs/webを一時ループバックポートで開き、独立Chromeでトップ1365/390pxと全6場の操作・撮影を再確認。提供背景の対応と全要求が同一オリジンであること、通常プレイでThree.js/FishingSceneを要求しないことを確認した。画像はdocs/previews/bundled-stages-title-{desktop,mobile}.pngとbundled-stage-{pier,beach,rocks,diving,offshore,deep}.png。実ユーザーのアプリ/ブラウザ/記録を操作していない。

## 最終描画の性能

Apple M1 Mac mini、Chrome 159.0.8154.58 headless、1365×1000 CSS px、DPR=1、CPU制限なし、実時計。検証用ブラウザは1つ。各場の準備後2.8秒待ち、JP1を30キー（各30ms待ち）入力し、さらに5秒描画。直近最大240フレームのFPS/p95と、30キーのkeydown→次RAFのp95を計測。入力後の画素表示全体の遅延や低性能実機の保証ではない。

|釣り場|設定|FPS|フレームp95(ms)|入力→次RAF p95(ms)|
|---|---|---:|---:|---:|
|防波堤|standard|60.0|16.8|16.0|
|防波堤|light|29.9|33.4|15.9|
|砂浜|standard|60.0|16.7|16.8|
|磯|standard|60.0|16.7|16.3|
|素潜り|standard|60.0|16.7|15.0|
|沖合|standard|60.0|16.7|15.5|
|深海|standard|60.0|16.7|16.2|

全6場の標準は60.0fps、軽量は29.9fps。入力→次RAF p95は15.0–16.8ms。既定60/軽量30fpsと入力50ms以内の目安を当該環境で満たす。結果JSONはdocs/previews/pixel2d-performance.json、再測定はローカルプレビュー起動後に `node scripts/measure-pixel2d.mjs`。2D遅延JSは6.64kB（gzip2.80kB）。性能計測後にソースやビルドへの変更は行っていない。
