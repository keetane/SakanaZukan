# 素潜りPNGアニメーションの検証（2026-12-12）

## 実装した表示

提供パックのCODEX_PROMPT.md、README_FIRST.md、DIVING_ASSET_MANIFEST.jsonと10透明PNGを確認し、既存Canvas 2Dに統合。ダイバーの遊泳/構え/突き/回収、独立モリ、魚/ウニ等7生き物を表示する。背景・人物・生物をコードで描き直さず、表示窓で透明余白を除いて原PNGを描画する。新素材は10枚5,216,079バイト、全75PNG。提供元・ハッシュ・実寸を個別記録し、元ファイルとのバイト一致を単体テストする。

- 正解入力: 得点の表示進捗で接近。問題完答で構え、対象へ照準を安定させる。
- 誤入力: ダイバーが後退して姿勢が揺れる。ゲームの正誤/コンボ/得点は既存エンジンの値を読むだけ。
- 時間切れ: 既存landing内で照準0–.25秒→突き.25–.65秒→回収.65–1.50秒。接触後は対象を穂先に追従させ、泡とともに回収。確定写真は850ms後から表示。既存の合計3.8秒・スキップ・1度だけの保存を維持。
- ポーズ: idleは独立モリを手元へ配置し、attackはPNGに描かれたモリを利用して二重に描かない。設定で独立装備への切替も可能。
- 一時停止: 遊泳/構え/回収/泡を固定。動き軽減: 微動・揺れ・突進・泡を止め、静的なポーズ/写真を使う。画像読込失敗は既存の停止/3D代替/再試行へ接続。

## 既存ルールとの境界

ゲームから候補と確定魚IDを読取snapshotへ渡すだけで、FishingGame/TypingEngine、問題単位コンボ、捕獲判定、魚200種マスター、素潜り24種候補、解放条件、保存キー/schemaを変更していない。途中の構えや環境生物で図鑑・捕獲数を増やさない。イセエビ画像は環境演出と既存IDへの設定対応があるが、素潜り候補表へイセエビを追加しない。

素材のウニ/アワビ/タコ/サザエ/ナマコを既存IDへ対応。魚と未対応の貝の画像は分類群の汎用演出であり、図鑑の確定種を形態まで再現するものではない。例えばカサゴ候補の魚演出には提供の南国魚PNGを使い、結果・図鑑は従来のカサゴ写真を表示する。ヒトデPNGは未収録なのでウニ等で置換せず、従来の写真を示す。背景内に描かれた生物と小さな環境スプライトは装飾。

## ブラウザと目視確認

独立したChromeの架空プロフィールで1365/1024/390pxを確認。元画像に帽子などのポーズ差があるため、その差も原画どおり使う。PCでは入力カードの右へダイバーと対象を配置し、1000–1320pxはキャラクターをさらに右へ寄せる。狭幅は背景全体と入力を縦に配置。モバイルの結果スキップは画面下に置き、上部HUDと重ねない。開始前はカウントダウンせず最初の文字を待つ。

撮影: `docs/previews/dive-sprite-{sea_urchin_black,parrotfish_tropical}-{1365,1024,390}-{swim,aim,thrust,recover,caught}.png`。回収時の穂先と対象の位置一致をブラウザで確認。初回撮影では環境魚がダイバーの頭へ重なったため、右上に移して修正した。

## 検証結果

- `npm test`: 16ファイル231件成功。既存ルール/保存、75PNGの原バイト一致、追加6件のアニメーション状態/重複イベント/停止/動き軽減/既存ID/同入力とRNGでの釣果・図鑑一致。
- `npm run build`: 型チェック・Vite・300素材の配布/出典/ハッシュゲート成功。参照資料/指示書/テスト/env/sourcemapは配布物に含めない。
- 新素潜りE2E先行6件成功。魚/ウニの突き・回収を1365/390pxで撮影し、誤入力・コンボ即リセット・一時停止・最後の1匹だけ保存・素材失敗と再試行・動き軽減・ヒトデを確認。

単体の最終再実行で、既存の描画対比テストのendedAtが実時計で1msずれる失敗を確認した。比較テスト内のDateだけ固定してから再確認するよう修正し、製品のタイマー・保存処理は変更していない。修正後の `npm test` は231件すべて成功。

回帰E2E36件成功（2.3分）。最終の配置調整後、新素潜り8件（1365/1024/390pxの魚/ウニ、動き軽減、画像失敗）と通常釣り→図鑑/保存・停止/再開の2件を再確認し、10件成功（1.0分）。重複を除き計40項目を今回検証した。全109件の通し再実行は今回行っていない。新素材の提供元以外への要求がないこと、誤入力でコンボ即0・未完答を訂正待ちすること、最後の1匹だけ保存されることを含む。

## 未確認事項・残課題

全200種の個別透過スプライトはなく、分類群の汎用演出と確定写真を組み合わせている。ダイバーの2姿勢と回転/補間を利用し、手足が別々に関節運動する多フレーム素材ではない。低性能端末/Chromebook/iPad実機、長時間の熱負荷は未検証。Viteの既存500kB超チャンク警告は残る。

新パックの原作者・原ライセンスの詳細は提供資料にない。当アプリへの組込指示に従ってローカル利用し、追加の再利用許諾やAI生成を推定しない。外部公開・commit・pushなし。ユーザーデータの外部送信や新依存を追加していない。

## 今回の変更ファイル一覧

|ファイル|変更|
|---|---|
|src/rendering/pixel2d/DivingAnimation.ts|描画専用の状態・種/素材対応|
|src/rendering/pixel2d/DivingRenderer.ts|原PNGの描画・手とモリ・命中/回収・環境生物|
|src/rendering/pixel2d/PixelScene.ts|素潜り時だけ追加画像をロードし専用描画へ接続|
|src/data/pixelDiving.json|透明余白・配置・アンカー・時間・既存ID対応|
|src/rendering/immersive/SceneController.ts|任意の読取候補/確定IDをsnapshot型へ追加|
|src/features/fishing/GameView.tsx|読取ID・既存発見通知・写真表示遅延|
|src/styles.css|発見通知・動き軽減・狭幅スキップ位置|
|src/features/credits/Credits.tsx / src/i18n/en.json|提供パックの出典表示・日英|
|public/assets/pixel2d/diving/|提供された10PNG（原バイトのまま）|
|docs/pixel2d/provenance.json / DIVING_ASSET_MANIFEST.json / DIVING_PROMPT.md / DIVING_README.md|元資料・画像ハッシュ・提供元|
|scripts/generate-notices.mjs / public/ATTRIBUTIONS.json / public/THIRD_PARTY_NOTICES.txt|入れ子の固定画像パスと出典台帳|
|tests/unit/pixel-diving.test.ts / pixel2d.test.ts / question-combo.test.ts|状態・互換性・75素材の検証|
|tests/e2e/pixel-diving.spec.ts / stage-assets.spec.ts|新演出・専用PNG・実ブラウザ操作|
|scripts/measure-pixel2d.mjs|--divingで標準/軽量の素潜り性能を再測定|
|DESIGN.md / README.md / ASSET_LICENSES.md / docs/pixel2d/DIVING_PLAN.md / DIVING_VALIDATION.md / STAGES_VALIDATION.md|現行設計・設定方法・権利記録・検証結果|
|docs/source-assets/bundle-launcher-icon-verification.json|ローカルランチャー更新時の同梱一致記録|

## 安全の根拠

20項目の適用/非該当はDIVING_PLAN.md。固定ローカル画像とBASE_URL以外の送信先、任意HTML、実行可能なアップロード、秘密情報は追加しない。提供文書を機能資料として読み、コマンド実行や公開の権限へ読み替えない。ブラウザ要求の同一オリジンと既存保存を架空データで検証し、実ユーザーのブラウザ/保存を操作しない。外部サービス実設定や全体の安全性を監査済みとは主張しない。根拠: DivingAnimation.ts:20（読取状態/停止）、:32（候補/確定IDのみ）、DivingRenderer.ts:9（原PNGの表示窓）、:33（既存landing内の対象追従）、PixelScene.ts:31（固定ローカル読込）、:74（解放）、GameView.tsx:155（読取snapshot）、:169（写真だけの表示遅延）、generate-notices.mjs:33（固定パス/ハッシュ）。

## 最終性能測定

Apple M1 Mac mini、Chrome 159.0.8154.58 headless、1365×1000 CSS px、DPR=1、CPU制限なし、実時計、検証用Chromeは1つ。素潜りの準備後2.8秒待ち、JP1の正解30キー（各30ms待ち）を入力、さらに5秒描画。直近最大240フレームのFPS/p95と30キーのkeydown→次RAF p95を計測。

|設定|FPS|フレームp95(ms)|入力→次RAF p95(ms)|
|---|---:|---:|---:|
|standard|60.0|16.7|15.1|
|light|30.0|33.4|16.2|

目安の60/30fps、入力50ms以内を当該環境で満たす。これは入力イベントから次RAFまでの計測であり、すべての画素表示や低性能端末の保証ではない。再測定: ローカルプレビュー起動後 `node scripts/measure-pixel2d.mjs --diving`。生結果: docs/previews/pixel2d-diving-performance.json。新素材は素潜り時だけ読み、他の場では要求しない。2D遅延JSは10.95kB（gzip4.43kB）。

## ランチャーと実際の同梱版

`npm run launcher:build`成功。旧アプリは.launcher-backupsへ保存し、309 Webファイルとdistの全ハッシュ一致・アドホック署名を確認。300素材ゲートと型チェックも成功。`TYPING_FISHING_NATIVE_TEST_APP=… npm run test:launcher`は日英起動・不要なウィンドウ0・安全なサーバー動作/拒否ケースの8件成功。

更新.app内のserver.mjs/webを一時ループバックポートで配信し、独立Chromeで1365pxのウニ・390pxの魚の遊泳/構え/命中/回収を再撮影。穂先と対象の一致、確定IDと最後の1匹だけの保存、同一オリジンのみの要求、通常表示で3Dチャンクを要求しないことを確認した。実ユーザーのアプリ・ブラウザ・保存を操作していない。

- docs/previews/bundled-diving-{1365,390}-{swim,aim,recover}.png
- docs/previews/bundled-diving-{1365,390}-scene.png（海の部分の撮影）
- docs/previews/bundled-diving-review.json（架空データの検証結果。仮想時計のFPS値は性能評価に使用しない）

元パックや指示書は配布しない。新画像は原バイト列のまま。外部公開・commit・push、新規生成・依存追加・ユーザーデータ送信なし。`git diff --check`成功。既存ブラウザを再読み込み、必要なら.appを開き直すことで表示を更新できる。
