# 素材・情報の出典と確認状況

## 現在の収録（2026-12-04 日本時間）

100種のうち75種に対象種・原図・利用条件を確認した図版を導入。残り25種は仮素材です。最初の10種だけの試験導入から拡張しました。写真や別種の絵を数合わせに使っていません。導入は生態・和名対応・サイズの最終校閲の完了を意味せず、全種 `ecologyStatus: review-needed` のままです。

| 区分 | 種数 | 提供・条件 |
| --- | ---: | --- |
| 京都大学『日本動物誌・魚類』 | 53 | 京都大学の二次利用条件 |
| 博物図版 | 14 | 原作品の著作権保護期間満了。作品ごとのPublic domain表示を照合 |
| NOAA科学図版 | 4 | 米国政府著作物。各出典ページのPD-USGov-NOAA表示を照合 |
| DBCLS科学イラスト | 4 | CC BY 4.0。原公開ページでも許諾と著作者を確認 |
| 未導入 | 25 | 仮シルエットを維持 |

各魚の台帳は [asset-availability.json](asset-availability.json)。100種の受理学名を京都大学の目録、Commonsの学名検索（先頭20〜30件）、Togo公開一覧と照合しました。これは全世界の無料素材が存在しないことを保証する調査ではありません。今回確認できた利用可能な図版はすべて採用し、確認できないものは未完了として残しています。

## 出典別の条件

### 日本動物誌・魚類

C. J. Temminck & H. Schlegel; edited by P. F. von Siebold · 1842–1850

京都大学理学研究科（生物科学図書室）。原資料は著作権保護期間満了を確認して公開。提供画像は、出典・所蔵館・掲載サイトへのリンク・加工した場合の表示を条件に無償で複製・加工・掲載可能。CC0やCC BYへの変更は行っていません。

[原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) · [利用条件](https://rmda.kulib.kyoto-u.ac.jp/reuse) · [権利表示](https://rmda.kulib.kyoto-u.ac.jp/license_icon/free-license)

### パブリックドメインの博物図版

Authors and collections are identified with each illustration. · 1823–1930

各図版の所蔵機関・著作者を個別表示（配信：Wikimedia Commons）。著作権保護期間が満了した原作品の複製です。各画像の出典ページにPublic domainの表示があることを確認しました。作品名・著作者・所蔵・出典を図版ごとに明記し、提供画像をそのまま同梱しています。京都大学の二次利用条件や独自素材のCC0とは区別します。

[原資料](https://commons.wikimedia.org/wiki/Category:Natural_history_illustrations) · [利用条件](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) · [権利表示](https://commons.wikimedia.org/wiki/Commons:Public_domain)

### NOAAの科学図版

NOAA Fisheries; individual illustrators are not identified in the source records · Historic NMFS Collection / FishWatch

米国海洋大気庁（NOAA）／Wikimedia Commons。各出典ページで、NOAA職員が職務上作成した米国政府著作物としてPublic domainと明記されている図版を採用しました。職員の図版一般やNOAA掲載の第三者写真まで一律に含める判断ではありません。原作品の保護期間満了とは区別して表示します。

[原資料](https://commons.wikimedia.org/wiki/Template:PD-USGov-NOAA) · [利用条件](https://commons.wikimedia.org/wiki/Template:PD-USGov-NOAA) · [権利表示](https://commons.wikimedia.org/wiki/Template:PD-USGov-NOAA)

### 統合TV トーゴーピクチャーギャラリー

Designed by @_HETAKA; edited by Hiromasa Ono; DBCLS · 2022–2024

ライフサイエンス統合データベースセンター（DBCLS）。原公開ページでCC BY 4.0を確認。図版は @_HETAKA 制作、小野浩雅 編集、DBCLS提供です。著作者・作品・原公開ページ・ライセンスを表示します。提供されたPNG（またはCommons提供のSVGプレビューPNG）をそのまま同梱し、対象部分の拡大表示を明記しています。このライセンスは該当する図版だけに適用します。

[原資料](https://togotv.dbcls.jp/pics.html) · [利用条件](https://creativecommons.org/licenses/by/4.0/) · [権利表示](https://creativecommons.org/licenses/by/4.0/)

著作者・所蔵・資料名・原公開ページ・ライセンスは図版ごとにアプリに表示します。DBCLSの素材は @_HETAKA 制作、小野浩雅 編集、DBCLS提供。原公開ページのCC BY 4.0表示を独立に確認しており、Commonsのライセンスレビュー未実施タグだけで判断していません。個別URLは下表と `src/data/assetCredits.json`、確認資料は `docs/source-assets/`。

提供されたJPEG/PNGをバイト変更せず同梱し、SVGの表示窓・必要な多角形で対象部分を拡大表示します。色・体形を改変せず、複数図がある画像では別種を表示から除きます。DBCLSの3種はCommons提供のSVGプレビューPNG、スルメイカは原公開サイトのPNGを使用。外部SVGのスクリプトは同梱していません。NOAAのビンナガ・マダラ・スケトウダラは元画像248×150pxのため、拡大時の精細さに限界があります。

## 採用図版の全件対応表

| 魚ID・和名 | 出典・資料位置 | 著作者 | 出典ページ |
| --- | --- | --- | --- |
| `sillago-japonica` シロギス | 日本動物誌・魚類 · 図版 10 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `sebastiscus-marmoratus` カサゴ | 日本動物誌・魚類 · 図版 21 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `acanthopagrus-schlegelii` クロダイ | 日本動物誌・魚類 · 図版 32 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `pagrus-major` マダイ | 日本動物誌・魚類 · 図版 35 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `oplegnathus-fasciatus` イシダイ | 日本動物誌・魚類 · 図版 46 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `scomber-japonicus` マサバ | 日本動物誌・魚類 · 図版 47 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `trachurus-japonicus` マアジ | 日本動物誌・魚類 · 図版 59 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `acanthogobius-flavimanus` マハゼ | 日本動物誌・魚類 · 図版 74 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `rhabdosargus-sarba` ヘダイ | 日本動物誌・魚類 · 図版 31 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `thunnus-obesus` メバチ | 日本動物誌・魚類 · 図版 50 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `lateolabrax-japonicus` スズキ | 日本動物誌・魚類 · 図版 2 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `epinephelus-akaara` キジハタ | 日本動物誌・魚類 · 図版 3 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `hyporthodus-septemfasciatus` マハタ | 日本動物誌・魚類 · 図版 4 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `epinephelus-fasciatus` アカハタ | 日本動物誌・魚類 · 図版 4A 図3 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `rhyncopelates-oxyrhynchus` シマイサキ | 日本動物誌・魚類 · 図版 6 図3 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `chelidonichthys-spinosus` ホウボウ | 日本動物誌・魚類 · 図版 14A 図3 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `hexagrammos-agrammus` クジメ | 日本動物誌・魚類 · 図版 22A 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `hexagrammos-otakii` アイナメ | 日本動物誌・魚類 · 図版 23 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `pennahia-argentata` イシモチ | 日本動物誌・魚類 · 図版 24 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `parapristipoma-trilineatum` イサキ | 日本動物誌・魚類 · 図版 26 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `goniistius-zonatus` タカノハダイ | 日本動物誌・魚類 · 図版 29 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `evynnis-tumifrons` チダイ | 日本動物誌・魚類 · 図版 33 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `dentex-hypselosomus` キダイ | 日本動物誌・魚類 · 図版 34 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `nemipterus-virgatus` イトヨリダイ | 日本動物誌・魚類 · 図版 37 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `girella-leonina` クロメジナ | 日本動物誌・魚類 · 図版 39 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `ditrema-temminckii` ウミタナゴ | 日本動物誌・魚類 · 図版 40 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `microcanthus-strigatus` カゴカキダイ | 日本動物誌・魚類 · 図版 41 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `euthynnus-affinis` スマ | 日本動物誌・魚類 · 図版 48 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `katsuwonus-pelamis` カツオ | 日本動物誌・魚類 · 図版 49 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `thunnus-albacares` キハダ | 日本動物誌・魚類 · 図版 51 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `scomberomorus-niphonius` サワラ | 日本動物誌・魚類 · 図版 53 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `trichiurus-japonicus` タチウオ | 日本動物誌・魚類 · 図版 54 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `seriola-dumerili` カンパチ | 日本動物誌・魚類 · 図版 61 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `scombrops-boops` ムツ | 日本動物誌・魚類 · 図版 63 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `coryphaena-hippurus` シイラ | 日本動物誌・魚類 · 図版 64 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `zeus-faber` マトウダイ | 日本動物誌・魚類 · 図版 66A | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `siganus-fuscescens` アイゴ | 日本動物誌・魚類 · 図版 68 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `prionurus-scalprum` ニザダイ | 日本動物誌・魚類 · 図版 70 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `semicossyphus-reticulatus` コブダイ | 日本動物誌・魚類 · 図版 83 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `pteragogus-aurigarius` オハグロベラ | 日本動物誌・魚類 · 図版 86 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `parajulis-poecilepterus` キュウセン | 日本動物誌・魚類 · 図版 86bis 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `thalassoma-cupido` ニシキベラ | 日本動物誌・魚類 · 図版 86bis 図3 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `paralichthys-olivaceus` ヒラメ | 日本動物誌・魚類 · 図版 94 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `sardinella-zunasi` サッパ | 日本動物誌・魚類 · 図版 107 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `etrumeus-micropus` ウルメイワシ | 日本動物誌・魚類 · 図版 107 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `sardinops-melanostictus` マイワシ | 日本動物誌・魚類 · 図版 107 図3 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `engraulis-japonicus` カタクチイワシ | 日本動物誌・魚類 · 図版 108 図3 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `hyporhamphus-sajori` サヨリ | 日本動物誌・魚類 · 図版 110 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `diodon-holocanthus` ハリセンボン | 日本動物誌・魚類 · 図版 128 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `stephanolepis-cirrhifer` カワハギ | 日本動物誌・魚類 · 図版 130 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `aluterus-monoceros` ウスバハギ | 日本動物誌・魚類 · 図版 131 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `mugil-cephalus` ボラ | 日本動物誌・魚類 · 図版 72 図1 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `epinephelus-bruneus` クエ | 日本動物誌・魚類 · 図版 4 図2 | C. J. Temminck & H. Schlegel; edited by P. F. von Siebold | [原資料](https://rmda.kulib.kyoto-u.ac.jp/item/rb00000002) |
| `scomber-australasicus` ゴマサバ | パブリックドメインの博物図版 · 1992-0035-2278/87 | Frank Edward Clarke (1849–1899) | [原資料](https://commons.wikimedia.org/wiki/File:Scomber_australasicus_by_Frank_Edward_Clarke.jpg) |
| `chelon-haematocheilus` メナダ | パブリックドメインの博物図版 · RMNH.ART.726 | Kawahara Keiga (1786–1860) | [原資料](https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_RMNH.ART.726_-_Liza_haematocheila_(Temminck_and_Schlegel)_-_Kawahara_Keiga_-_1823_-_1829_-_Siebold_Collection_-_pencil_drawing_-_water_colour.jpeg) |
| `labracoglossa-argentiventris` タカベ | パブリックドメインの博物図版 · RMNH.ART.265 | Kawahara Keiga (1786–1860) | [原資料](https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_RMNH.ART.265_-_Labracoglossa_argenteiventris_(Lac%C3%A9p%C3%A8de)_-_Kawahara_Keiga_-_1823_-_1829_-_Siebold_Collection_-_pencil_drawing_-_water_colour.jpeg) |
| `tylosurus-crocodilus` ダツ | パブリックドメインの博物図版 · Tylosurus crocodilus crocodilus.jpg | James Carson Brevoort; U.S. Japan expedition artists | [原資料](https://commons.wikimedia.org/wiki/File:Tylosurus_crocodilus_crocodilus.jpg) |
| `sebastes-schlegelii` クロソイ | パブリックドメインの博物図版 · Korean fishes Jordan and Metz 1913 (Plate 10).jpg | Edwin Chapin Starks; reproduced in Jordan & Metz, Korean Fishes (1913), plate X, figure 1 | [原資料](https://commons.wikimedia.org/wiki/File:Korean_fishes_Jordan_and_Metz_1913_(Plate_10).jpg) |
| `epinephelus-areolatus` オオモンハタ | パブリックドメインの博物図版 · Serranus areolatus Ford 1.jpg | George Henry Ford; Francis Day | [原資料](https://commons.wikimedia.org/wiki/File:Serranus_areolatus_Ford_1.jpg) |
| `seriola-lalandi` ヒラマサ | パブリックドメインの博物図版 · PD-1971-5-41 | Louis Thomas Griffin (1871–1935) | [原資料](https://commons.wikimedia.org/wiki/File:Regificola_grandis_Castelnau._(48752451146).jpg) |
| `thunnus-alalunga` ビンナガ | NOAAの科学図版 · Thunnus alalunga.png | NOAA Fisheries; illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Thunnus_alalunga.png) |
| `xiphias-gladius` メカジキ | NOAAの科学図版 · Xiphias gladius1.jpg | NOAA Fisheries; illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Xiphias_gladius1.jpg) |
| `beryx-splendens` キンメダイ | パブリックドメインの博物図版 · Beryx splendens.jpg | G. Brown Goode & Tarleton H. Bean; illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Beryx_splendens.jpg) |
| `gadus-macrocephalus` マダラ | NOAAの科学図版 · Gadus macrocephalus.png | NOAA Fisheries; illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Gadus_macrocephalus.png) |
| `gadus-chalcogrammus` スケトウダラ | NOAAの科学図版 · Theragra chalcogramma.png | NOAA Fisheries; illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Theragra_chalcogramma.png) |
| `lophius-litulon` アンコウ | パブリックドメインの博物図版 · Lophius litulon.jpg | David Starr Jordan (1851–1931); illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Lophius_litulon.jpg) |
| `panulirus-japonicus` イセエビ | パブリックドメインの博物図版 · RMNH.ART.68 | Kawahara Keiga | [原資料](https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_RMNH.ART.68_-_Panulirus_japonicus_-_Kawahara_Keiga_-_1823_-_1829_-_Siebold_Collection_-_pencil_drawing_-_water_colour.jpeg) |
| `seriola-quinqueradiata` ブリ | パブリックドメインの博物図版 · RMNH.ART.484 | Yūshi Ishizaki | [原資料](https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_RMNH.ART.484_-_Seriola_quinqueradiata_Temminck_and_Schlegel_-_Y%C5%ABshi_Ishizaki_-_Cock_Blomhoff_Collection_-_pencil_drawing_-_water_colour.jpg) |
| `konosirus-punctatus` コノシロ | パブリックドメインの博物図版 · RMNH.ART.149 | Kawahara Keiga | [原資料](https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_RMNH.ART.149_-_Konosirus_punctatus_(Temminck_and_Schlegel)_-_Kawahara_Keiga_-_1823_-_1829_-_Siebold_Collection_-_pencil_drawing_-_water_colour.jpeg) |
| `thunnus-orientalis` クロマグロ | 統合TV トーゴーピクチャーギャラリー · togopic.2024.168 | Designed by @_HETAKA; edited by Hiromasa Ono; DBCLS | [原資料](https://togotv.dbcls.jp/togopic.2024.168.html) |
| `octopus-sinensis` マダコ | 統合TV トーゴーピクチャーギャラリー · togopic.2022.018 | Designed by @_HETAKA; edited by Hiromasa Ono; DBCLS | [原資料](https://togotv.dbcls.jp/togopic.2022.018.html) |
| `chionoecetes-opilio` ズワイガニ | 統合TV トーゴーピクチャーギャラリー · togopic.2024.208 | Designed by @_HETAKA; edited by Hiromasa Ono; DBCLS | [原資料](https://togotv.dbcls.jp/togopic.2024.208.html) |
| `todarodes-pacificus` スルメイカ | 統合TV トーゴーピクチャーギャラリー · togopic.2024.187 | Designed by @_HETAKA; edited by Hiromasa Ono; DBCLS | [原資料](https://togotv.dbcls.jp/togopic.2024.187.html) |
| `caranx-ignobilis` ロウニンアジ | パブリックドメインの博物図版 · FMIB 41033 | Oliver Peebles Jenkins (1850–1935); illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:FMIB_41033_Carangus_hippoides_Jenkins,_new_species_Type.jpeg) |
| `pleurogrammus-azonus` ホッケ | パブリックドメインの博物図版 · 図版 VIII 図2 | David Starr Jordan & Charles William Metz; illustrator not identified in source | [原資料](https://commons.wikimedia.org/wiki/File:Korean_fishes_Jordan_and_Metz_1913_(Plate_08).jpg) |

## 未導入と不採用の理由

旧資料の同名異種を避けています。ダツのKyoto Belone gracilisはStrongylura anastomella、ヒラマサのSeriola aureovittataは現マスターのSeriola lalandiとは別種。Pseudocaranx候補のCarangus cheilioは現在P. cheilioであり、P. dentexに流用しません。Girella melanichthysはG. leoninaでありG. punctata用にはしません。Platycephalus indicusは日本産種複合体、Chrysophrys datniaはAcanthopagrus datnia等の再検討により保留しました。逆にEpinephelus moaraは2024年の再検討でE. bruneusの異名に戻され、現WoRMSと原図を照合して採用。ブリ・コノシロは別魚のひれを避けるため、単独で描かれたNaturalisの資料を選びました。

| 未導入の種 | 確認結果 |
| --- | --- |
| ヒトデ (`starfish`) | Asterias amurensisとして同定できる無料の図版を今回の資料では確認できず。別種のイトマキヒトデやA. versicolorは流用しない。 |
| トビウオ (`cheilopogon-agoo`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| メゴチ (`suggrundus-meerdervoortii`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| マゴチ (`platycephalus-indicus`) | 日本産マゴチの旧P. indicus図版は種複合体の再検討が必要。現マスターの受理学名と一致する確証がなく保留。 |
| ニベ (`nibea-mitsukurii`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| キチヌ (`acanthopagrus-latus`) | 候補のChrysophrys datnia（Day）の図版は現A. datnia等との分類問題がありA. latusとして採用しない。 |
| ヒラスズキ (`lateolabrax-latus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| メジナ (`girella-punctata`) | 候補のGirella melanichthysの図版は現G. leoninaに対応。メジナG. punctataの代用にはしない。 |
| イシガキダイ (`oplegnathus-punctatus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| ウマヅラハギ (`thamnaconus-modestus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| クサフグ (`takifugu-alboplumbeus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| ホンベラ (`halichoeres-tenuispinis`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| ミギマキ (`goniistius-zebra`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| ムラソイ (`sebastes-pachycephalus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| シロメバル (`sebastes-cheni`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| マコガレイ (`pseudopleuronectes-yokohamae`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| イシガレイ (`platichthys-bicoloratus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| マガレイ (`pseudopleuronectes-herzensteini`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| カナガシラ (`lepidotrigla-microptera`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| シマアジ (`pseudocaranx-dentex`) | 候補のCarangus cheilioのタイプ図は現在Pseudocaranx cheilio（ハワイ産）であり、P. dentexの代用にはしない。 |
| アカムツ (`doederleinia-berycoides`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| クロムツ (`scombrops-gilberti`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| ギンメダイ (`polymixia-japonica`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| アカアマダイ (`branchiostegus-japonicus`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |
| アオリイカ (`sepioteuthis-lessoniana`) | 今回確認した京都大学の魚類図版目録・Commons検索・Togo公開一覧では、対象種に同定でき利用条件も確認できる図版を採用できず。写真・別種・分類未確認の図版は代用せず、仮素材を維持。 |

分類照合の追加根拠： [Carangus cheilioの現受理名（CAS）](https://researcharchive.calacademy.org/research/ichthyology/catalog/fishcatget.asp?spid=15384)、[Carangus hippoides → Caranx ignobilis（CAS）](https://researcharchive.calacademy.org/research/ichthyology/catalog/fishcatget.asp?spid=34430)、[Seriola lalandi / Regificola grandis（豪州ALA）](https://bie.ala.org.au/species/https%3A/biodiversity.org.au/afd/taxa/dda3f9dd-1eed-45b4-bc04-63da84216fbf)、[Epinephelus再検討（2024）](https://zenodo.org/records/14669988)、[日本産マゴチの分類問題](https://www.museum.kagoshima-u.ac.jp/ichthy/INHFJ_2021_007_001.pdf)。

## アプリ内の表示と保存

- 起動・ホーム画面：図鑑イラスト75 / 100種、出典と収録状況へのボタン。
- フッター・設定：「素材・出典・ライセンス」。プロフィール作成前にも閲覧できます。
- 釣果・捕獲済み図鑑：図版、著作者、資料名、所蔵、図版番号または資料番号、出典、ライセンスと表示加工を日英で表示。
- 未捕獲の枠：魚名・姿を伏せます。出典一覧も魚名・姿を見せません。未捕獲の解除や記録の改変は行いません。
- 画像はすべてローカル配信。出典リンクは利用者が選ぶときだけ別タブを開きます。`noopener noreferrer` と `no-referrer` を指定。
- 魚ID、ゲーム設定、学名、既存の記録は維持。外部へのユーザーデータ送信やサービス公開は行いません。

## 情報源・独自素材・ソフトウェア

[WoRMS](https://www.marinespecies.org/)で100種の受理学名と海産分類群を照合済み。説明・和名/英名・サイズ・生息環境は最終校閲待ち。[FishBase](https://www.fishbase.se/)・[SeaLifeBase](https://www.sealifebase.se/)は今後の生態照合先であり、記載済みの説明を転載したり確認完了と扱ったりしません。

汎用仮シルエット2点、クジラアイコン（SVG/PNG/icns）、海・空・竿・リール・糸・魚影、UIアイコン15種類、独自合成の環境音2点と効果音6点は本プロジェクト制作、CC0-1.0。クジラはフォルダー、ランチャー、faviconで共用します。種別イラストの完成数には含めません。第三者の音声は不使用。フォントは端末のシステムフォントです。

React / React DOM / schedulerの実バージョン・著作権表示・MIT全文を `src/data/softwareLicenses.json` に同梱しアプリ内で表示。再収集は `node scripts/collect-software-licenses.mjs`。アプリ固有コードの配布ライセンスは未設定です。独自素材のCC0は第三者図版やソースコードに適用しません。

著作者の追加照合：[Auckland MuseumによるL. T. Griffinの経歴](https://www.aucklandmuseum.com/discover/stories/blog/2020/cook-islands-and-the-griffin-register)と[同館の刊行論文](https://archiveassets.aucklandmuseum.com/v1/media_library/51/51295c7a-4e73-4845-a60b-82e3506ad307.pdf)により氏名・生没年1871–1935を確認。
