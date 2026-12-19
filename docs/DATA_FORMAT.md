# マスターデータ・保存データ

## 問題

`src/data/questions/questions.json` に1189問を収録しています。

英語567問の日本語訳は `src/data/questions/meanings.ja.json` に問題ID→訳の対応で保存します。読み/表示/IDや既存問題は変更せず、保存データにも訳は含めません。問題を追加したときは訳も追加し、対応漏れと不明IDを単体テストで拒否します。日本語問題に訳を追加する必要はありません。

```json
{
  "id": "jp3-001",
  "display": "ねこ",
  "reading": "ねこ",
  "levelId": "JP3",
  "inputType": "romaji"
}
```

JP1とEN1–EN6は `literal`、JP2–JP8は `romaji`。同じレベルに複数の問題を用意します。JP1はアルファベット単体です。英文では基本句読点と空白・大文字を出題できます。既存IDを別の問題に転用しません。`topic` は話題、`variationGroup` は名詞の置き換えなどによる類似文型の任意タグです。通常モードは一巡内で同じ問題を繰り返さず、直近8問の内容を参照し、同じ問題・似た単語・共通する書き出しや語尾・文型・話題が続きにくい順に選びます。単語の意味のグループと文字列の類似度はローカルで判定します。直前と異なる文型が残っていればそちらを優先し、大きい文型・話題グループは終盤に固まらないよう分散します。候補が似たものだけになった場合は、レベルや出題比率を維持して最も重なりの少ない問題を選びます。苦手練習の重みと既存の問題ID・表示・読みは維持します。独自問題集やアップロード機能は初期範囲外です。

## 魚

`src/types/index.ts` の `Fish` と `src/data/fish.json` を参照してください。

- `id`: 保存との参照キー。学名が訂正されても変更しない。
- `scientificName`: 初期に照合した学名。旧名や綴りも照合結果を追跡できるよう保持。
- `acceptedScientificName` / `taxonomySource` / `taxonomyStatus`: WoRMS受理名・照合先・海産分類群の確認状態。UIの学名には受理名を使う。
- `ecologyStatus`: 分類の照合と別。現在すべて `review-needed`。和名・英名対応・生態・サイズ・環境の最終確認が必要。
- `lengthCm` / `weightKg`: `[最小, 最大]`。**ゲーム用の暫定範囲**。測定基準を `measurement` に設定する。ヒトデは腕を含む直径、イカは外套長、タコは腕を含む全長、ズワイガニは甲幅。
- `minRank` / `rarity` は1–5の別項目。`weight` は正数。`spotIds` は少なくとも1つ。ヒトデ以外はR5以下で到達できる。
- `illustration`: `public/` を起点とするローカルパス。外部URLを使わない。
- `assetStatus`: `placeholder` / `verified`。種の特徴が正しく、許諾が明確な素材を確認してからverifiedに変更する。
- `assetSource` / `assetLicense` / `ecologySources`: 素材と情報の出典は分ける。URLを持つことは画像の使用許諾を意味しない。

学名照合ログは `docs/taxonomy-verification.json`。2026-12-06の追加指示で200種となり、全件 `isMarine: 1`。188件が照合名でaccepted、12件は旧属名・異名・綴り等の受理名を保持します。旧100種の記録を保持し、新100種を追加照合しました。魚類/哺乳類/その他を区別し、海産哺乳類は魚類に含めません。追加種の暫定値も同じJSONに集約し、初期配置は沖合/深海で、素潜り追加に伴い一部の貝類等にもdivingを追加しました。全種数と達成率はマスターから算出します。

## 保存

表示言語に `language: "ja" | "en"` を使います。SaveData.languageはプロフィール作成前の選択、PlayerSettings.languageは各プロフィールの選択です。これらは既存v1形式への追加フィールドで、移行時に欠落しているものだけ `ja` を補います。不明な値やnullは破損として拒否し、自動初期化しません。言語を切り替えても履歴・魚ID・スコアは書き換えません。

`src/types/index.ts` の `SaveData` / `PlayerProfile` / `PlaySession` が契約です。プロフィールは安定したUUID、設定、解放済み釣り場、完了履歴を持ちます。履歴には実行条件、物理キー正誤数、逐次計算したポイント、換算値、釣果、キーごとの集計を保存します。入力した文章の生ログやキーイベント列は保存しません。

`src/storage/repository.ts` が保存境界です。ローカル保存も非信頼として検証し、既知のレベル・釣り場・魚ID、有限数、型、範囲、重複ID、計算指標を確認します。`schemaVersion: 0` は同形のプレリリースプロフィールからrevisionとキーボード配列、足りないlocalDateを補います。v0で日付を補う場合だけ移行を行った端末のタイムゾーンを使用し、v1では保存時のlocalDateを維持します。未知のバージョンは上書きせずエラー通知します。

現在のバリデーションはプロフィール12件、1プロフィールの履歴5万件、保存文字列約20MBまでを安全上の上限とします。localStorageの実際の容量はブラウザ依存で、通常これより先に容量エラーになる可能性があります。記録を自動で切り詰めません。将来IndexedDBへ変える場合はRepository境界を差し替え、履歴とIDを維持して移行します。

## 図版とクレジット

`src/data/assetCredits.json` に出典ごとの所蔵・利用条件と、魚ごとの図版対応を集約します。`artworks` の `fishId` は既存の保存ID、`sourceId` は `sources` のID。`localPath` は `public/` 起点のローカルJPEG/PNG等の画像です。`viewport: [x, y, width, height]` は同梱画像のピクセル座標で、SVGの表示窓にだけ使います。`clipPolygon` は必要な場合だけ指定する絶対ピクセル座標の多角形で、隣の図が重なる部分を表示から除きます。空文字なら表示窓の矩形で切り抜きます。`width/height` は画像実寸、`sha256` は提供画像のバイト列、`plate/figure/canvasPage` は資料上の位置。`historicalScientificName` は原図の学名で、現在の学名と区別します。資料の解説表には古い分類や綴り誤りもあるため、単なる名前一致だけで別種へ流用しません。

画像の色や形を変えた場合は加工説明も更新し、ライセンスに従ってください。導入時は `node scripts/apply-fish-artworks.mjs` で素材参照4項目だけを反映し、`npm test && npm run build` を実行します。表示窓は魚全体を含み、同ページの別種が混ざらないことを目視で確認します。素材の確認は `assetStatus`、生態説明の確認は `ecologyStatus` で別々に管理します。

複数の出典を扱う場合、図版側の `creator/workTitle/workTitleJa/holdingInstitutionJa/holdingInstitutionEn/recordUrl/licenseId/licenseUrl/licenseLabelJa/licenseLabelEn` で資料全体の値を上書きできます。`artworkCredit()` が表示用の値を解決します。`catalogId` は資料番号、`identificationUrl` は旧分類等を照合した根拠です。`plate` がない単独画像では `catalogId` を表示します。米国政府著作物と古い作品の保護期間満了、CC BY 4.0、京都大学の条件を混同しないでください。提供元でラスタ化されたPNGを使い、外部SVGを無検証で実行可能な形で同梱しないでください。

追加手順：原公開ページの許諾と学名・図そのものを確認し、画像を `public/assets/fish/` に保存。出典・寸法・表示範囲・SHA-256を `assetCredits.json` に登録して `apply-fish-artworks.mjs` を実行します。`docs/asset-availability.json` と出典の確認記録を更新し、全体テストと画面確認を行います。図版の登録だけでは生態の確認状態を変更しません。

## 写真優先の画像台帳

`artworks.mediaType` は `photo` / `illustration`。`illustration` という魚フィールド名は互換性のため残し、写真も参照できます。`creator` は撮影者・著作者の原表記を保持し、`creatorUrl` は必要な場合の公開プロフィール。`attributionNotice` は指定のクレジット文、`processingNoteJa/En` はPDF抽出など標準と異なる加工説明です。英語UIでも著作者の固有名は翻訳しません。

写真の証跡は `docs/source-assets/photos-reviewed.json`。ライセンスの版、原ページ、著作者、提供メタデータ、実画像SHA-256、魚種照合の注記を保持します。iNaturalistの観察位置や非公開情報は取り込みません。名前の一致だけで種複合群や異名を流用しません。

CC BY / CC BY-SAの指定版、CC0、明示されたPublic domainなどを個別確認し、NC・NDや無許諾の写真は導入しません。BY-SA画像と表示用の切り抜きは同じライセンスを維持します。PDF抽出では原PDFのライセンス、ページ、図番号、原PDFのハッシュ、抽出方法、部分表示を記録します。

## レベル測定の記録

`PlayerProfile.assessments?: StoredAssessment[]` をv1へ追加。過去のプロフィールにフィールドがなくても有効とし、未知の値・null・不正配列は初期化せず保存エラーとして保護します。既存のsessions・魚ID・設定・釣り場解放は変更しません。

旧段階制レコード（互換読み込み）はid・endedAt・track（ja/en）・criteria（version=1、stageSeconds、minimumAccuracy、minimumCorrectKeys）・stages・recommendedLevelId（入力不足はnull）。各段階はlevelId・correct/incorrect・accuracy・cpm・minimumCpm・passed。入力本文やキーイベント列は保存しません。判定は記録中の基準から再計算して整合性を確認します。

`src/storage/assessment.ts` は有限数、範囲、キー数、段階順序、完了状態、CPM/正解率、判定・おすすめを検証。プロフィールごとの重複IDと5万件上限をrepositoryで検証します。書込むJSONが読み込み上限20,000,000文字を超える場合はquotaとして拒否し、元のデータを維持します。

`Mode` は釣りのnormal/weaknessを維持し、画面の `PracticeMode` にだけassessmentを追加。測定をPlaySessionへ偽装しません。ゲーム用の30/60/90秒、採点、釣果抽選は変更していません。

### 旧・誤入力時に移動する上下測定（criteria.version=2）

外側のschemaVersionは1を維持し、criteria.versionで旧測定と区別します。v2はid・endedAt・track、criteria（version=2、durationSeconds=30/60/90、settlingResponses=直近問数、minimumResponses=最低回答数）、responses（levelIdとoutcome=correct/incorrect）、correctKeys・incorrectKeys、finalLevelId・peakLevelId・recommendedLevelIdを持ちます。入力本文・問題ID・キーイベント列は保存しません。時間切れの未回答問題はresponsesに加算しません。誤入力は1回で不正解のためincorrectKeysは不正解問題数と一致します。

保存時はレベル1から全回答を再生し、順序・正誤・上下限・終了時/最高到達・直近回答の中央値とおすすめの整合性を検証します。3問未満（記録されたminimumResponsesに従う）はrecommendedLevelId=null。半分だけ入力して時間切れになった最初の問題は回答数0でも保存可能ですが、計測を開始した入力が1回以上必要です。responses上限10万件、キー集計は有限整数0〜10万。criteriaの窓は1〜100問、最低回答数は1〜1000問。

`PlayerProfile.lastLevelId?: LevelId` は最後の判定済み測定またはプレイ開始時のレベルです。現在の14レベルのいずれかだけ許可し、null/未知IDは破損として保護。測定結果との同一保存で更新し、入力不足では更新しません。通常/苦手克服の開始前に保存し、失敗時は開始しません。完了履歴の重複保存では新しい選択を巻き戻しません。フィールドがない旧プロフィールは、判定済み測定とプレイ履歴のendedAtが最新のレベルを初期選択します。新規はJP1、船長切替で混在しません。

### 完答後に上下を判定する測定（criteria.version=3）

フィールドはv2と同じで、criteria.version=3により判定方式を区別します。途中の誤入力では回答を記録せず同じ問題・位置・レベルを保ち、正しい全文を入力した時点でresponsesに1件追加します。outcome=correctは誤入力なしで完答、incorrectは1回以上誤入力して完答。複数誤入力でも下降は1段階。次の問題では誤入力状態をリセットします。時間切れの未完答問題はresponsesに追加せず、レベルも変更しません。

correctKeys/incorrectKeysは未完答問題を含む受理された入力の累計です。v3のcorrectKeysは完答した全問題数以上、incorrectKeysはincorrectの問題数以上であることを検証します。未完答の最後の問題だけで誤入力した場合はresponsesが空/不正解0件でもincorrectKeysが増えます。v2のincorrectKeys=不正解問題数という検証はv2にだけ適用します。レベル推移・最終/最高・中央値・数値の上限・船長別lastLevelIdは従来どおり検証。v1/v2の既存記録は書き換えません。

## 拡張測定（criteria.version=4）と素潜り

v4の完答後の上下判定はv3と同じです。criteria.levelIdsに当時のトラック配列（日本語JP1–JP8、英語EN1–EN6）を保存し、この配列で上限・推移・中央値を再計算します。配列は現在の設定の先頭から連続する既知IDだけを許可。v1–3はassessment.jsonのlegacyTracks（JP1–JP7、EN1–EN3）で検証し、昔の上限で連続正解した記録を壊しません。外側のschemaVersion=1、過去の履歴・IDは変更しません。

SpotIdにdivingを追加。diving.jsonのspeciesIdsと魚マスターのspotIdsを対応させ、許可された24種に最低ランクを適用します。沖合/深海の一部の貝類等にもdivingを追加配置しました。通常と同じPlaySessionに終了時の1匹だけ保存し、途中候補・モデル・表示タイマー・連続出現回避用の直前IDを保存しません。`diving.json` の `encounters` は同一魚種/同一演出PNGの連続出現回避を設定します。以前の沖合/深海解放者はdivingも利用可能とし、旧フラグを削除しません。

コンボと候補の表示時間はsettings.jsonのfeedback.comboMs/feedback.glimpseMs。初期1500/1250msで、キーごとに保存処理は実行しません。

## 3Dの任意設定（保存形式はv1を維持）

PlayerSettingsに `renderQuality?: "auto" | "high" | "standard" | "light"`、`reducedMotion?: boolean` を追加します。欠落する旧プロフィールをそのまま読み込み、表示時だけauto/falseを適用します。null/未知の品質/boolean以外を拒否し、破損データを消去/上書きしません。既存の設定、プロフィールID、sessions、assessments(v1/v2/v3/v4)、lastLevelId、魚ID、解放状態は保持。GPUリソースや演出状態は保存しません。プレイ中の一時的な品質切替はそのプレイだけに適用し、恒久設定は設定画面で保存します。

## コンボ単位（2026-12-11）

新PlaySessionは`comboUnit: "question"`。省略または`character`は旧文字コンボとして無変換で保持。schemaVersion=1と保存キーを維持し移行は不要。未知の単位は保存検証で拒否。最高値は問題/旧文字を別集計し、履歴にも単位を併記する。図鑑・成績の既存フィールドを削除・換算しない。

## 生態の参考情報（2026-12-13）

`src/data/speciesDetails.json` はゲーム用 `Fish` や `SaveData` と独立した読み取り専用データ。214件を `fishId` で対応付け、プロフィールには保存しない。

- `checkedAt`: 編集時に資料を照合した日。資料自体の更新日や専門家監修の完了を意味しない。
- `sizes`: `{cm, maxCm?, basis, kind, note?: {ja,en}}`。`kind` は `maximum`（資料が示す最大）、`common`（資料のcommon値）、`reference`（成長・地域・調査個体等の条件付き参考値）、`estimated`（復元研究の推定）。`maxCm`は同じ資料内の範囲の上端で、最大記録という意味ではない。値の測定部位は種間で異なる。空配列は数値未確認。
- `basis`: TL全長 / SL尾びれを除く体長 / FL尾叉長 / WD,DW体幅 / ML外套長 / SHL,ShL殻長 / SHH殻高 / CL甲長 / CW甲幅 / TDとげを除く殻径 / SCALED被鱗体長。L長さ（資料が部位を特定しない表記） / BH被嚢を含む体高 / SD殻の直径 / BD傘の直径 / AS腕を広げた幅。甲長は種別の注記で測定範囲を補足。
- `mass`: `{kg?, maxKg?, kind: "published"|"reference"|"common"|"estimated", text?: {ja,en}, note?: {ja,en}}` またはnull。kg未換算の出典原単位はtextで明示。体重の記録と長さは同じ個体とは限らない。`common`は資料の通常・平均的範囲、`estimated`は条件を明示した換算・復元推定。`maxKg`は範囲上端で、必ずしも最大記録ではない。最大全長から体重を計算しない。FishBaseモデルによる追加は資料のcommon TLがある場合だけとし、SL/FL/DWをTLへ無断変換しない。小さい推定値は有効数字2桁に丸める。
- `massUnconfirmed?: {ja,en}`: 生体重を確認できない理由。化石・空の殻・乾燥重量・別系統の数値で穴埋めしない。
- `habitat`, `episode`: 短い日英文。分布全体の網羅ではなく代表的な場所・環境。episodeには根拠のある豆知識と、画像の見比べなど独自の観察提案を含む。
- `sources`: `{name, url, referenceIds: number[]}`。固定HTTPSリンクのみ。FishBase/SeaLifeBaseのページ内参照番号を保持し、出典と非営利条件をダイアログと同梱権利表示に記載する。

既存の `fish.json.ecologyStatus: review-needed` と分類・ゲームサイズは維持。学名グループの違い（日本のマイワシ/ホンベラなど）は日本の資料を優先し、ゲーム用IDは変えない。体重単位に疑義のある値や古い未検証の巨大記録は採用しない。データを更新したら `npm test`、`npm run build` と `tests/e2e/species-details.spec.ts` を実行する。

2026-12-19: PlaySessionの任意boolean `perfectBonusApplied` は、そのプレイの最終抽選にノーミスボーナスを適用したかを記録する。省略された旧記録は有効なままとし、過去の釣果は再抽選しない。保存時にboolean型を検証する。
