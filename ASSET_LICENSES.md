# 3D釣りUXの素材・ソフトウェア

2026-12-06の浮きのアプリアイコンは利用者提供の別素材。`src/data/appIcon.json`と`ATTRIBUTIONS.json.userProvidedAssets`に原画像/変換後のハッシュと使用経緯を記録する。アプリへの組み込みを依頼された画像として使用し、このプロジェクトから別途の再利用許諾は付与しない（UNLICENSED）。原作者の権利を独立に確認したものではなく、既存のクジラ等のCC0許諾とは分離する。

2026-12-05。ゲーム本体は**ライセンスなし（再利用許諾を付与しない、著作権が成立する部分はAll rights reserved）**。[LICENSE.md](LICENSE.md)を参照。第三者素材と既存の独自CC0素材は適用除外で、各条件を維持する。ライセンスなしは著作権放棄を意味しない。

生き物200種と既存画像の出典/ライセンスはアプリの「素材・出典・ライセンス」、`src/data/assetCredits.json`、`docs/source-assets/photos-reviewed.json`を維持する。公開準備の全件再確認は[PUBLICATION_LICENSE_REVIEW.md](docs/PUBLICATION_LICENSE_REVIEW.md)。配布物には`THIRD_PARTY_NOTICES.txt`、`ATTRIBUTIONS.json`、`GAME_RIGHTS.txt`を含める。

| 対象 | 由来と条件 | 同梱/使用方法 |
|---|---|---|
| Three.js 0.187.0 | three.js authors、MIT。公式npm、固定版、導入スクリプト無効化。本体に実行時依存なし | ゲーム開始時だけ遅延読込。著作権とMIT全文を`softwareLicenses.json`とアプリへ同梱 |
| Rock Face | Greg Zaal（撮影）、Dario Barresi（処理）、Poly Haven、CC0-1.0 | 色/GL法線/粗さの公式1K JPEGを無改変で同梱。3D岩へ三平面投影。計2,096,949 bytes |
| Rock Face 01 | Dario Barresi、Poly Haven、CC0-1.0 | 公式1K glTF/bin/色・法線・ARM。無改変で計3,049,988 bytes。配置/回転/倍率のみ調整 |
| 地形（実測岩を除く）・手・釣具・植生・水面シェーダー | このプロジェクトで手続き的に作成。第三者ゲームのアセットやブランドを流用しない | ゲーム固有コードはライセンスなし。魚素材のCC条件やThreeのMITと混同しない |
| React / React DOM 19.2.0、scheduler | MIT、正確なバージョン/著作権/全文はsoftwareLicenses.json | 実行時コード。MIT全文をアプリと単独の権利表示へ同梱 |
| Vite 7.3.8のブラウザ用preload helpers | Vite coreのMIT | ビルド時にブラウザへ組み込まれる補助コード。Vite全体や開発依存を実行時配信するものではない |
| WoRMSの学名・海産/受理状態の照合 | WoRMS Editorial Board (2026)、CC BY（提供者の利用条件） | 200種の照合と個別リンクのみ。全文DB/画像は取り込まない。citation/DOI/利用条件をアプリと権利表示に収録 |
| ギア/ドラグの追加音 | このプロジェクト内の決定的な音声合成 | 既存の環境/効果音設定とミュートに従う。録音素材・外部音源は追加しない |
| 参考画像 `docs/references/fishing-pov.webp` | 利用者提供。元の配置名`fishing-pob.webp`。転載/配布権は確認していない | 私的な構図・品質比較のみ。public、dist、ランチャーに含めず、背景やテクスチャに転用しない |

Rock Face 01の原ページ：https://polyhaven.com/a/rock_face_01 。モデル内のURIが同梱したbin/JPEGだけを指すことを確認し、外部URLや未列挙の参照を拒否して導入した。

Rock Faceの原ページ： https://polyhaven.com/a/rock_face 。条件： https://polyhaven.com/license 。ファイルURL、SHA-256、提供側MD5照合、著作者、確認日は`docs/3d-asset-provenance.json`。実行時は同梱ファイルだけを読み、提供サイトへアクセスしない。アプリの出典画面から利用者が選んだ外部リンクだけを開く。

開発用`@types/three` 0.187.0はMIT。型定義が参照するfflate・@types/webxr・meshoptimizer・@types/stats.js・@tweenjs/tween.jsはMIT、@dimforge/rapier3d-compatはApache-2.0。いずれも開発依存で、アプリはそれらをimport/配信しない。ロックファイルでバージョンと整合性を固定し、導入フックは無効化した（tweenのprepareを含む）。物理エンジンをゲームへ導入したものではない。

現状の手・腕・植生は手続き的モデルで、参考画像の精密な人物スキャン/植生には達していない。釣り上げは確定種と同じ既存画像のパネル表示で、全200種の正確な透過魚体・3D魚モデルは未整備。これらを最終品質の完成素材とは扱わない。
