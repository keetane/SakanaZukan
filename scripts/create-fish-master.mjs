// Author-maintained seed. No downloads, external code, or runtime requests.
// All sizes below are provisional GAME ranges, not ecological maxima.
import { writeFileSync, readFileSync, existsSync } from "node:fs";
const rows = `
ヒトデ|Northern Pacific sea star|Asterias amurensis|all|5|25|0.3|その他|腕を広げて海の底をゆっくり移動します。
マアジ|Japanese jack mackerel|Trachurus japonicus|pier,offshore|10|40|0.7|魚類|群れで泳ぎ、体の横にかたい「ぜいご」があります。
マイワシ|Japanese sardine|Sardinops melanostictus|pier,offshore|8|25|0.15|魚類|体の横に黒い点が並ぶ、小さな群れの魚です。
カタクチイワシ|Japanese anchovy|Engraulis japonicus|pier,beach|5|16|0.04|魚類|上あごが長く、口が下向きに見えます。
ウルメイワシ|Round herring|Etrumeus micropus|pier,offshore|8|25|0.18|魚類|目が大きく、細長い体で群れをつくります。
マサバ|Chub mackerel|Scomber japonicus|pier,offshore|15|45|1.5|魚類|背中の波のような模様が目印です。
ゴマサバ|Blue mackerel|Scomber australasicus|offshore|15|45|1.4|魚類|体の下のほうにも小さな黒い点があります。
コノシロ|Dotted gizzard shad|Konosirus punctatus|pier,beach|10|30|0.5|魚類|背びれの一部が糸のように長くのびます。
サッパ|Japanese sardinella|Sardinella zunasi|pier,beach|7|18|0.08|魚類|浅い海で群れをつくる、銀色の小さな魚です。
ボラ|Flathead grey mullet|Mugil cephalus|pier,beach|15|70|4|魚類|浅い海や河口で、群れで泳ぐ姿を見られます。
メナダ|Redlip mullet|Chelon haematocheilus|pier,beach|15|60|3|魚類|ボラのなかまで、くちびるが赤みを帯びます。
サヨリ|Japanese halfbeak|Hyporhamphus sajori|pier,beach|10|35|0.25|魚類|下あごが長く突き出た、ほっそりした魚です。
ダツ|Hound needlefish|Tylosurus crocodilus|beach,offshore|30|120|4|魚類|上下のあごが細長くのびています。
トビウオ|Japanese flyingfish|Cheilopogon agoo|offshore|15|35|0.5|魚類|大きな胸びれを広げて、水面の上をすべります。
マハゼ|Yellowfin goby|Acanthogobius flavimanus|pier,beach|5|25|0.2|魚類|砂や泥の海底で、小さな生き物を食べます。
シロギス|Japanese whiting|Sillago japonica|beach|8|30|0.3|魚類|砂の海底にすむ、細長い体の魚です。
メゴチ|Big-eyed flathead|Suggrundus meerdervoortii|beach|8|22|0.15|魚類|平たい頭で砂底にかくれる魚です。
マゴチ|Bartail flathead|Platycephalus indicus|beach|20|70|3.5|魚類|平たい頭を持ち、海底で獲物を待ちます。
イシモチ|Silver croaker|Pennahia argentata|beach,offshore|12|35|0.7|魚類|シログチとも呼ばれ、浮き袋を使って音を出します。
ニベ|Nibe croaker|Nibea mitsukurii|beach,offshore|15|60|2|魚類|砂や泥の海底でくらすニベ科の魚です。
クロダイ|Blackhead seabream|Acanthopagrus schlegelii|pier,rocks|15|55|3|魚類|黒っぽい銀色の体で、かたい歯を持ちます。
キチヌ|Yellowfin seabream|Acanthopagrus latus|pier,beach|15|45|2|魚類|腹びれやしりびれが黄色く見えるタイのなかまです。
ヘダイ|Goldlined seabream|Rhabdosargus sarba|beach,rocks|15|50|2.5|魚類|銀色の体に、うすい金色のすじが並びます。
マダイ|Red seabream|Pagrus major|rocks,offshore|15|90|10|魚類|赤い体に、青く光る小さな点があります。
チダイ|Crimson seabream|Evynnis tumifrons|offshore|12|40|1.2|魚類|えらぶたのふちが赤い、タイのなかまです。
キダイ|Yellowback seabream|Dentex hypselosomus|offshore,deep|12|35|0.8|魚類|体やひれに黄色みのあるタイのなかまです。
スズキ|Japanese seabass|Lateolabrax japonicus|pier,beach|20|100|10|魚類|大きな口で、小魚などをとらえます。
ヒラスズキ|Blackfin seabass|Lateolabrax latus|rocks|25|90|8|魚類|波の強い岩場で見られる、体高のあるスズキです。
メジナ|Largescale blackfish|Girella punctata|pier,rocks|10|50|3|魚類|岩場に多く、成長すると海藻も食べます。
クロメジナ|Smallscale blackfish|Girella leonina|rocks|15|60|4|魚類|尾びれの切れこみが深く、沖の岩場で見られます。
ウミタナゴ|Surfperch|Ditrema temminckii|pier,rocks|8|25|0.3|魚類|卵ではなく、小さな子どもの姿で産まれます。
イサキ|Chicken grunt|Parapristipoma trilineatum|rocks,offshore|12|45|1.8|魚類|若いときには体の横に黄色いしまがあります。
タカベ|Yellowstriped butterfish|Labracoglossa argentiventris|rocks|10|25|0.4|魚類|青い背と黄色い線が美しい、群れの魚です。
シマイサキ|Terapon perch|Rhyncopelates oxyrhynchus|pier,beach|10|30|0.5|魚類|体の横に黒っぽい線が並びます。
カゴカキダイ|Stripey|Microcanthus strigatus|pier,rocks|8|25|0.4|魚類|黄色い体に、黒いしま模様があります。
イシダイ|Striped beakfish|Oplegnathus fasciatus|rocks|15|70|6|魚類|若い魚には、はっきりした黒い縦じまがあります。
イシガキダイ|Spotted knifejaw|Oplegnathus punctatus|rocks|15|70|7|魚類|石垣のような黒い斑点が体にあります。
カワハギ|Threadsail filefish|Stephanolepis cirrhifer|pier,rocks|8|30|0.7|魚類|小さな口と、ざらざらした皮が特徴です。
ウマヅラハギ|Black scraper|Thamnaconus modestus|rocks,offshore|12|40|1|魚類|顔が長く、頭の上に強いとげがあります。
ウスバハギ|Unicorn filefish|Aluterus monoceros|offshore|20|70|4|魚類|体が左右にうすく、大きく育つカワハギのなかまです。
クサフグ|Grass puffer|Takifugu alboplumbeus|pier,beach|5|20|0.2|魚類|海岸で見られる小さなフグ。さわったり食べたりしないでね。
ハリセンボン|Long-spined porcupinefish|Diodon holocanthus|rocks|10|40|1.5|魚類|体をふくらませると、長いとげが立ちます。
キュウセン|Multicolorfin rainbowfish|Parajulis poecilepterus|pier,rocks|8|30|0.4|魚類|夜になると砂にもぐって休むベラのなかまです。
ホンベラ|Sundara wrasse|Halichoeres tenuispinis|rocks|6|18|0.12|魚類|海藻のある岩場で見られる小さなベラです。
ニシキベラ|Surge wrasse|Thalassoma cupido|rocks|8|25|0.3|魚類|緑や赤の模様をもつ、色あざやかな魚です。
コブダイ|Asian sheepshead wrasse|Semicossyphus reticulatus|rocks|20|100|15|魚類|大きなオスは、頭にこぶが発達します。
オハグロベラ|Cocktail wrasse|Pteragogus aurigarius|rocks|6|20|0.2|魚類|海藻の近くで、ゆっくり泳ぐベラのなかまです。
アイゴ|Mottled spinefoot|Siganus fuscescens|rocks|12|40|1.2|魚類|海藻を食べます。ひれのとげには毒があるので注意。
ニザダイ|Scalpel sawtail|Prionurus scalprum|rocks|15|45|2|魚類|尾のつけ根に、かたい板のような突起があります。
タカノハダイ|Spottedtail morwong|Goniistius zonatus|rocks|12|45|2|魚類|斜めのしま模様と、尾の白い点が目印です。
ミギマキ|Redlip morwong|Goniistius zebra|rocks|12|40|1.5|魚類|黒いしま模様と、赤いくちびるが特徴です。
カサゴ|Marbled rockfish|Sebastiscus marmoratus|pier,rocks|8|35|0.8|魚類|岩の色にまぎれて、海底でじっとしています。
クロソイ|Black rockfish|Sebastes schlegelii|pier,rocks|12|55|3|魚類|黒っぽい体の、岩場にすむ魚です。
ムラソイ|Spotbelly rockfish|Sebastes pachycephalus|rocks|10|35|1|魚類|浅い岩場のすき間にかくれます。
シロメバル|White rockfish|Sebastes cheni|pier,rocks|8|30|0.6|魚類|大きな目で、暗いところの獲物を見つけます。
アイナメ|Fat greenling|Hexagrammos otakii|pier,rocks|12|55|2.5|魚類|岩や海藻のある海底でくらします。
クジメ|Spotty-bellied greenling|Hexagrammos agrammus|pier,rocks|8|30|0.5|魚類|浅い岩場や海藻のそばにすむ魚です。
キジハタ|Red-spotted grouper|Epinephelus akaara|rocks|12|50|3|魚類|赤みのある体に、丸い斑点がたくさんあります。
マハタ|Sevenband grouper|Hyporthodus septemfasciatus|rocks,offshore|15|100|20|魚類|体に太いしまがある、大きなハタのなかまです。
クエ|Longtooth grouper|Epinephelus bruneus|rocks,offshore|25|150|40|魚類|大きな口をもつ、岩場の大型魚です。
アカハタ|Blacktip grouper|Epinephelus fasciatus|rocks|12|45|1.5|魚類|赤い体で、背びれの先に黒っぽい部分があります。
オオモンハタ|Areolate grouper|Epinephelus areolatus|rocks,offshore|15|60|4|魚類|体全体に、丸い茶色の斑点が並びます。
ヒラメ|Bastard halibut|Paralichthys olivaceus|beach,offshore|20|100|12|魚類|多くは体の左側に両目があり、砂にかくれます。
マコガレイ|Marbled flounder|Pseudopleuronectes yokohamae|beach|12|45|2|魚類|平たい体で、砂や泥の海底にくらします。
イシガレイ|Stone flounder|Platichthys bicoloratus|beach|15|60|3|魚類|体に石のようにかたい突起があるカレイです。
マガレイ|Yellow striped flounder|Pseudopleuronectes herzensteini|beach,offshore|12|40|1|魚類|冷たい海の砂や泥の底にすみます。
ホウボウ|Bluefin searobin|Chelidonichthys spinosus|beach,offshore|12|50|2|魚類|大きな胸びれを広げ、指のようなひれで底を探ります。
カナガシラ|Red gurnard|Lepidotrigla microptera|offshore|10|30|0.5|魚類|頭がかたく、赤みのある体をしています。
マトウダイ|John dory|Zeus faber|offshore|15|60|3|魚類|体の横に、的のような大きな黒い点があります。
ブリ|Japanese amberjack|Seriola quinqueradiata|offshore|25|110|15|魚類|成長にあわせて呼び名が変わる出世魚です。
ヒラマサ|Yellowtail amberjack|Seriola lalandi|offshore|30|150|30|魚類|黄色い線が体の横を走る、力強い魚です。
カンパチ|Greater amberjack|Seriola dumerili|offshore|25|140|35|魚類|頭の上から見ると、目の近くにしまが見えます。
シマアジ|Striped jack|Pseudocaranx dentex|offshore|20|90|10|魚類|体の横に黄色い帯のあるアジのなかまです。
ロウニンアジ|Giant trevally|Caranx ignobilis|rocks,offshore|30|150|50|魚類|強い尾びれをもつ、大きなアジのなかまです。
カツオ|Skipjack tuna|Katsuwonus pelamis|offshore|25|90|12|魚類|おなか側に、長いしま模様があります。
スマ|Kawakawa|Euthynnus affinis|offshore|25|90|12|魚類|胸びれの下の黒い点が特徴の魚です。
サワラ|Japanese Spanish mackerel|Scomberomorus niphonius|offshore|30|110|12|魚類|細長い体で、鋭い歯を持ちます。
シイラ|Common dolphinfish|Coryphaena hippurus|offshore|30|150|25|魚類|緑や金色に見える体で、海の表面近くを泳ぎます。
タチウオ|Largehead hairtail|Trichiurus japonicus|offshore,deep|40|150|3|魚類|刀のように細長く、銀色に光る魚です。
クロマグロ|Pacific bluefin tuna|Thunnus orientalis|offshore|50|250|250|魚類|速く泳ぐための、流線形の体をしています。
キハダ|Yellowfin tuna|Thunnus albacares|offshore|40|180|100|魚類|大きく育つと、黄色いひれが長くのびます。
メバチ|Bigeye tuna|Thunnus obesus|offshore|40|180|130|魚類|目が大きく、深い海にももぐるマグロです。
ビンナガ|Albacore|Thunnus alalunga|offshore|35|110|35|魚類|とても長い胸びれが目印のマグロです。
メカジキ|Swordfish|Xiphias gladius|offshore|70|300|250|魚類|上あごが平たい剣のように長くのびています。
キンメダイ|Splendid alfonsino|Beryx splendens|deep|15|55|3|魚類|赤い体と、光を反射して金色に見える大きな目が特徴です。
アカムツ|Blackthroat seaperch|Doederleinia berycoides|deep|15|50|2|魚類|口の中が黒く、のどぐろとも呼ばれます。
ムツ|Gnomefish|Scombrops boops|deep|15|65|4|魚類|大きな目と歯を持ち、深い海にもくらします。
クロムツ|Japanese bluefish|Scombrops gilberti|deep|20|70|5|魚類|黒っぽい体で、深い岩場にすみます。
ギンメダイ|Silvereye|Polymixia japonica|deep|12|40|1|魚類|あごに二本のひげを持っています。
アカアマダイ|Red tilefish|Branchiostegus japonicus|offshore,deep|15|50|2|魚類|砂や泥の海底に穴をほってくらします。
イトヨリダイ|Golden threadfin bream|Nemipterus virgatus|offshore|15|50|1.8|魚類|体に黄色い線があり、尾びれの先が長くのびます。
マダラ|Pacific cod|Gadus macrocephalus|deep|25|100|12|魚類|あごにひげがあり、冷たい海でくらします。
スケトウダラ|Alaska pollock|Gadus chalcogrammus|deep|20|80|3|魚類|背びれが三つある、タラのなかまです。
ホッケ|Okhotsk atka mackerel|Pleurogrammus azonus|offshore|15|55|2|魚類|北の海にくらす、アイナメ科の魚です。
アンコウ|Yellow goosefish|Lophius litulon|deep|25|120|25|魚類|平たい大きな頭で、海底で獲物を待ちます。
アオリイカ|Bigfin reef squid|Sepioteuthis lessoniana|pier,rocks|8|40|4|その他|大きなひれが、胴のまわりを取り囲んでいます。
スルメイカ|Japanese flying squid|Todarodes pacificus|offshore,deep|10|30|0.6|その他|海を回遊するイカで、腕を使って獲物をとらえます。
マダコ|Common octopus|Octopus sinensis|pier,rocks|10|60|4|その他|八本の腕の吸盤で、岩などにしっかりつかまります。
イセエビ|Japanese spiny lobster|Panulirus japonicus|rocks|12|35|1.5|その他|長い触角と、かたい殻をもつエビです。
ズワイガニ|Snow crab|Chionoecetes opilio|deep|5|16|1.5|その他|冷たい深い海にくらす、長い脚のカニです。
`
  .trim()
  .split("\n");
if (rows.length !== 100) throw new Error(`Expected 100, got ${rows.length}`);
const all = ["pier", "beach", "rocks", "offshore", "deep"];
const fish = rows.map((row, i) => {
  const [
    name,
    englishName,
    scientificName,
    spots,
    min,
    max,
    weight,
    category,
    description,
  ] = row.split("|");
  const rank = i === 0 ? 1 : 1 + (Math.floor(i / 5) % 5);
  return {
    id:
      i === 0 ? "starfish" : scientificName.toLowerCase().replaceAll(" ", "-"),
    name,
    englishName,
    scientificName,
    category,
    description,
    rarity: rank,
    spotIds: spots === "all" ? all : spots.split(","),
    minRank: rank,
    weight: [12, 9, 6, 3, 1][rank - 1],
    lengthCm: [+min, +max],
    weightKg: [Math.max(0.001, +weight * 0.01), +weight],
    measurement:
      i === 0
        ? "腕を含む直径"
        : name.includes("イカ")
          ? "外套長（胴の長さ）"
          : name === "マダコ"
            ? "腕を含む全長"
            : name === "ズワイガニ"
              ? "甲幅（殻の横幅）"
              : name === "イセエビ"
                ? "体長"
                : "全長",
    illustration:
      i === 0
        ? "assets/fish/starfish-placeholder.svg"
        : "assets/fish/fish-placeholder.svg",
    assetStatus: "placeholder",
    assetSource: "本プロジェクト独自制作の汎用シルエット。種同定には使用不可。",
    assetLicense: "CC0-1.0",
    ecologySources: [
      `https://www.marinespecies.org/aphia.php?p=taxlist&tName=${encodeURIComponent(scientificName)}`,
      category === "魚類"
        ? `https://www.fishbase.se/summary/${scientificName.replaceAll(" ", "-")}.html`
        : "https://www.sealifebase.se/",
    ],
    ecologyStatus: "review-needed",
  };
});
// Ensure a low-rank fish in every spot, without changing ecological spot assignments.
for (const id of all) {
  const target = fish.find(
    (f) => f.id !== "starfish" && f.spotIds.includes(id),
  );
  target.minRank = 1;
}
const taxonomyPath = new URL(
  "../docs/taxonomy-verification.json",
  import.meta.url,
);
if (existsSync(taxonomyPath)) {
  const verified = new Map(
    JSON.parse(readFileSync(taxonomyPath, "utf8")).records.map((r) => [
      r.id,
      r,
    ]),
  );
  for (const f of fish) {
    const record = verified.get(f.id);
    if (record?.marine === 1) {
      f.acceptedScientificName = record.acceptedName;
      f.taxonomyStatus = "verified-marine";
      f.taxonomySource = record.source;
      f.ecologySources.unshift(record.source);
    }
  }
}
writeFileSync(
  new URL("../src/data/fish.json", import.meta.url),
  JSON.stringify(fish, null, 2) + "\n",
);
console.log(
  `${fish.length} species; illustrations: 0 verified, 100 placeholders`,
);
