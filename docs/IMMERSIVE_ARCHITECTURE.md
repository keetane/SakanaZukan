# 3D描画の境界

## 既存処理を正本にする

`TypingEngine → FishingGame → PlaySession → LocalRepository`を維持する。描画は読み取りのみ。ゲームロジックはThree.jsをimportしない。追加した`createRandomStream`はゲームごとのローカル乱数列（初期seedはWeb Crypto）で、ThreeのUUID生成が使うMath.randomとの干渉を防ぐ。テスト用に注入するrngの契約、抽選候補・重み・サイズ分布、終了時の一度だけの確定は変わらない。

```mermaid
flowchart LR
  K[DOM keydown] --> T[TypingEngine]
  T --> G[FishingGame: score / clock / catch]
  G --> H[DOM HUD: immediate update]
  G -. read-only snapshot .-> C[SceneController: smoothing / tension]
  C --> S[FishingScene: Three.js / WebGL2]
  G -. read-only snapshot .-> D[DivingScene: seabed / hand / spear]
  A[AssetManager: bundled assets / disposal] --> S
  A --> D
  Q[QualityManager + rendering.json] --> S
  G --> P[PlaySession / LocalRepository]
```

## 責務

- `SceneController.ts`：点数→表示進捗、1イベント1回の回転目標、誤入力時の逆転、コンボ、張力、フェーズ経過。演出の順番待ちを作らない。時間・得点・釣果・保存に書き込まない。
- `FishingScene.ts`：選択した1場のみ生成。海・空・景観・手元・魚影・糸・飛沫。鏡面用カメラ/ターゲット、品質別の影/ピクセル比/反射周期。RAFをReact更新から分離。
- `DivingScene.ts`：素潜りだけを生成。水中の海底・光模様・岩・海藻・貝/ウニ・気泡・手/モリ。品質別のfps上限、停止時の演出凍結、期限での突き動作。共通のprepare/startLoop/dispose境界を利用する。発見写真はGameViewのDOMで表示し、種別3Dモデルと混同しない。
- `FishingRig.ts`：手と左右の腕、ラバーグリップ、曲線変形する竿、追従するラインガイド、金属リール/スプール/ベール/ハンドル。左手位置をノブと同期。穂先のワールド座標を釣り糸へ渡す。
- `Landscape.ts`：磯を先に検証し、共通の海/道具に5場の地形を差し替え。磯は岩/草/低木/羽状葉、他は港/砂浜/船縁/深い水色。
- `AssetManager.ts`：同梱マップとCC0 glTFの読み込み、同一モデルのgeometry/material/textureを共有する複製、GPUリソース所有と破棄。遅延ロード中に離脱しても、後から到着するテクスチャを破棄する。
- `ImmersiveScene.tsx`：Three.jsのdynamic import。準備/3D/2D代替を明示。canvasは入力を捕捉しない。失敗はGameViewへ通知し、時間と音を停止。利用者による再開/再試行/中断。
- `GameView.tsx`：DOM HUDとフォーカス、入力即時更新、描画の準備完了後の開始、既存の音量/ミュート。キャストの停止はdeactivate/activate、プレイの停止はpause/resume。skipLandingは確定済みの演出だけを省略し、結果を再抽選しない。

## 互換性とライフサイクル

`PlayerSettings.renderQuality?`（auto/high/standard/light）、`reducedMotion?`（boolean）だけを任意追加。既存v1/v0移行、測定v1/v2/v3、lastLevelId、魚ID・履歴を維持。欠落はUI側で既定値、null/未知値は保存境界で拒否する。途中の描画状態は保存しない。

ロード中はゲーム未開始。WebGL消失/読込失敗は2D代替と停止ダイアログへ移り、明示再開まで時計が進まない。結果は既存のidによる一意保存。破棄時はRAF、ResizeObserver、contextlost listener、geometry/material/texture/render target/shadow、renderer、音声ノードを破棄する。復旧用に同じゲームオブジェクトを維持し、釣果や履歴を再生成しない。

## 性能測定

素潜りもゲームと描画を分離する。完答候補の抽選はFishingGameの独立したpreviewRngだけで行い、3Dは抽選しない。通常の釣り用の乱数列を消費せず、途中の候補を保存しない。新測定v4は当時のレベル配列を保存し、旧測定v1–3の上限を拡張しない。

`scripts/benchmark-immersive.mjs`はdistを一時的な127.0.0.1ポートから配信し、新規Chromeと架空プロフィールのみを使う。高/標準/軽量、1600×1000・DPR1、80キーのイベント開始→次RAF、シーンfps、ブラウザRAF、初期decodedBodySizeを記録する。スクリーン録画と性能計測を同時にしない。表示装置への実提示時刻は測れないので、次RAFの値を実ディスプレイ遅延と断定しない。

参考画像、比較画像、テスト用fixtureは配布用publicへ入れない。`tests/fixtures/immersive.html`は開発サーバーだけの独立描画テストで、釣り場解放を変える製品機能ではない。本番ビルドのentryはindex.htmlのみ。
