# GitHub Pages公開に備えたライセンス確認

2026-12-06追記：新しい浮きのアイコンは利用者提供で、下記の既存CC0素材とは別扱い。原作者の権利を独立確認したという意味ではなく、この画像の第三者への再利用許諾も付与していない。台帳は`src/data/appIcon.json`、配布ファイルは`ATTRIBUTIONS.json.userProvidedAssets`。今回も外部公開は実施していない。

2026-12-05。公開・push・GitHubリポジトリ作成・課金操作は行っていない。公開用の配布物と権利表示を整備した。法的な絶対保証や、第三者の権利を取得したという意味ではない。

## ゲーム本体の表示

利用者の指定により、本体は**ライセンスなし（再利用許諾を付与しない、著作権が成立する部分はAll rights reserved）**。`LICENSE.md`、`package.json`のUNLICENSED、アプリの日英クレジット、配布物の`GAME_RIGHTS.txt`で同じ方針を示す。「ライセンスなし」を著作権放棄・Unlicense・CC0と混同しない。第三者素材と既存の独自CC0素材は明示的に除外する。

公開リポジトリの閲覧・フォークに関するGitHub規約は別途適用される。[GitHub公式の説明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository)を確認。本体を無許諾と記載することで、GitHub上の閲覧・フォークを技術的に禁止できるとは説明しない。

## 写真・図版100点の確認

実行時台帳：`src/data/assetCredits.json`。取得時証跡：`docs/source-assets/photos-reviewed.json`。今回の再照会：`docs/source-assets/publication-license-recheck.json`。

- Commonsの96点を公式APIで全件再取得。作者、指定帰属、個別のCCバージョン/URL、利用制限欄を照合。版の変更なし。CC0のdeed.en有無は同じCC0 1.0のURL表記差。
- iNaturalistの2写真を公式APIで再取得し、それぞれの写真のcc-byと権利者表記を照合。観察データの既定ライセンスを写真に流用しない。4.0の対応証跡も既存の`inat-license-version-evidence.json`で保持。
- ニベ：Research Square原PDF1ページのCC BY 4.0と図9を再確認。著者9名・DOI・埋込PNGの抽出・表示用部分拡大を台帳に保持。[原PDF](https://assets-eu.researchsquare.com/files/rs-3996577/v1/12367503-be6f-4bf1-8878-5711c02608c1.pdf)。
- タチウオ：京都大学の[個別レコード](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002)で理学研究科所蔵を確認し、[二次利用条件](https://rmda.kulib.kyoto-u.ac.jp/reuse)を再確認。資料名・所蔵・リンク・部分表示を明記。画像をCC0などに変更しない。
- NOAA/FDA由来の画像もCommonsの個別政府著作物表示を照合。政府サイト上の全画像が自由とは判断しない。NOAAの[公式利用案内](https://www.noaa.gov/office-education/outreach-communication/faq)に沿って撮影者/機関を保持し、推奨・提携を示唆しない。

全件に作品名、撮影者/作者、出典、正確な条件へのリンク、加工の扱い、SHA-256を保持。Commons固有の帰属要求も収録。NC・ND・出所不明の候補は採用しない。100点の元ファイルを変更せず、SVGの表示窓で部分拡大。CC BY-SA画像と表示用の切り抜きはその版の同じライセンスを維持し、本体の権利留保を適用しない。[CC BY-SAの条件](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en)と[Commons再利用案内](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)を確認した。

この確認は公表されている許諾・帰属情報を根拠とする。元投稿者が本当に全権利を持つかを独立して証明したものではない。権利者から具体的な指摘があれば、対象画像を非配信にして確認・交換する。未捕獲状態の図鑑データや魚IDを権利対応で変更しない。

## 3D・音・アイコン・学名

- Rock Face / Rock Face 01：Poly Haven公式の[CC0条件](https://polyhaven.com/license)と既存取得証跡を確認。著作者と8ファイルのハッシュを記録。サイトのロゴや作例レンダーは利用しない。
- 既存の独自SVG、クジラPNG/ICNS、8 WAVは既存CC0提供を維持。手続き的3Dのコードは本体の権利表示に従う。フォントファイルは配布せず、システムフォントを使う。
- WoRMS：100種の学名・受理/海産状態の照合。Editorial Boardのcitation、VLIZ、DOI、[CC BY利用条件](https://www.marinespecies.org/about.php)を収録。版が明示されないラベルから版を推測しない。全文データベースやWoRMS画像は取り込まない。FishBase/SeaLifeBaseの本文・写真は転載していない。
- 参考画像の転載権は未確認。`fishing-pob.webp`と`docs/references/`をGit除外し、public/dist/ランチャーにも含めない。旧図版の保管用`docs/source-assets/archived-illustrations/`も公開リポジトリから除外する。削除はしない。
- `docs/previews/`のローカル撮影画像・動画もGit除外する。魚写真を含むスクリーンショットを別途公開する場合は、その写真と対応する作者・出典・条件を撮影物に付記して確認する。ゲーム本体の権利表示を写真の権利表示の代わりにしない。

## ソフトウェアと生成コード

React/React DOM/scheduler/Three.jsのMIT著作権・本文を同梱。ビルドのモジュール一覧を調べ、Viteが生成してブラウザへ組み込むpreload helperも対象に追加し、Vite coreのMIT本文を含めた。Viteの開発依存すべてを実行時素材として誤表示しない。ThreeのGLTFLoader/BufferGeometryUtilsもThreeのMIT対象。今回の出力にはEarcut/ShapeGeometry/ExtrudeGeometryや物理エンジン・fflate・meshoptimizerを含めていない。モジュール一覧は`docs/runtime-module-audit.json`。

開発依存はlockfileで固定し、node_modules自体を公開リポジトリやPagesへコピーしない。更新時は出力を再確認する。利用条件の変更を検出した場合、機械的にMITとみなす処理にはしない。

## 配布物の検査と公開手順

`npm run build`で権利表示を再生成する。`THIRD_PARTY_NOTICES.txt`は100画像の作品名・作者・原ページ・条件・加工・ハッシュ、環境素材、既存CC0素材、WoRMS、ソフトウェア全文を収録。`ATTRIBUTIONS.json`はファイル別の機械可読台帳。`GAME_RIGHTS.txt`は本体と適用除外を収録。

その後121個の素材ファイルをハッシュと照合し、台帳外の追加ファイル、参照画像、docs/test fixture、env、sourcemapがdistにある場合は失敗する。アプリの日英クレジットから同梱の権利表示を開ける。外部の原資料サイトへの接続は、リンクを利用者が選んだ場合だけ。

GitHub Pagesを使用できるリポジトリで、**distの内容だけ**をPagesの成果物として配信する。現在のVite baseは`./`で、テストは`/ocean/`のサブパスで実行する。リポジトリ全体や作業フォルダーをPages配信対象にしない。リポジトリへ初めて追加する前にも、`git status`で参照画像/バックアップ/旧素材が対象になっていないことを確認する。実際のGitHub設定・権限・公開範囲・URLは未設定/未確認で、デプロイしていない。

公開後のブラウザ保存はGitHub Pagesのoriginに属し、ランチャー/localhostの保存データが自動転送されることはない。プレイ履歴・入力の解析送信は追加していない。ホスティング提供者のアクセスログ等の扱いは、その提供者の規約に従う。

## 実行した確認

- 最終ビルド/型検査成功。単体177件、全E2E58件、ランチャー5件成功。NOAAの原機関・既存切り抜きの帰属補足後、単体と日英の出典/100画像の該当2 E2Eを再確認し成功。
- 121素材のハッシュと配布範囲をビルドで照合。未登録SVGの仮ファイルをpublicへ、参照画像名の仮ファイルをdistへ一時作成した拒否確認も、いずれも期待通り失敗した。仮ファイルは自分で作成したものだけを直後に削除し、正常な配布物の検査を再実行して成功。
- 同梱ランチャーのWebを新規Chromeへローカル配信し、GAME_RIGHTS.txtのtext/plain/All rights reserved、THIRD_PARTY_NOTICES.txtのNOAA表記、保存の一意性、同一ループバック通信のみ、ブラウザ例外0を確認。署名/素材/配布entryの一致は`immersive-bundle-verification.json`。
- GitHubのリポジトリ・Pagesの実設定は作成/変更していない。現フォルダーはGitリポジトリではなく、履歴に秘密がないという検査や、GitHub上の公開範囲の確認は実施していない。公開操作時には別途対象を確認する。
