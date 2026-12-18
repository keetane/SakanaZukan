import type { Question } from '../../types';

// Small local vocabulary groups supplement spelling similarity; no external service.
const vocabulary: Record<string, string> = {
  animals: 'cat dog mouse rabbit hamster hedgehog elephant giraffe lion tiger bear deer fox squirrel monkey cow sheep horse zebra panda pet ねこ いぬ うし くま しか りす とら さる ぞう どうぶつ どうぶつえん',
  seaLife: 'fish crab squid octopus shrimp shell clam oyster mussel jellyfish seahorse dolphin whale shark seal turtle coral さかな かに たこ いか えび かい あさり ほたて うに いるか くじら かめ じんべえざめ しんかいぎょ うみのいきもの',
  sea: 'sea ocean beach coast harbor bay island tide wave sand うみ はまべ みなと いそ なみ すな すいへいせん うみべ うみほたる さくらがい',
  fishing: 'fishing fisherman rod reel bait float hook catch つり さお うき えさ りーる ぎょぎょう',
  weather: 'rain rainy snow snowy sun sunny cloud cloudy wind windy storm thunder rainbow weather spring summer autumn winter あめ ゆき そら くも かぜ にじ はる なつ あき ふゆ たいよう ゆきだるま',
  food: 'food bread rice egg milk apple orange banana lemon fruit potato tomato carrot cucumber bean cookie cake soup dinner lunch breakfast cook cooking kitchen salt sugar taste delicious もち こめ まめ なす なし うめ くり たまねぎ じゃがいも さつまいも ほうれんそう とうもろこし おべんとう あさごはん ゆうごはん たまごやき ぎゅうにゅう きゃべつ きゅうり ぎゅうどん ほっとけーき さくらもち',
  travel: 'boat ship train bus car bike bicycle plane airplane airport station ticket journey travel trip map road bridge hotel suitcase backpack ふね みち はし まち えき ひこうき りょこう きゃくせん しゅっぱつ じてんしゃ しょうぼうしゃ おうだんほどう りょひ りゅっく ろけっと',
  school: 'school classroom teacher student lesson book library notebook dictionary pencil paper ruler question answer learn learning science experiment ほん ほんや がっこう きょうしつ しゅくだい せんせい としょかん じしょ えにっき にっき にゅうがく',
  craft: 'draw drawing paint painting art craft fold glue scissors model build wooden sketchbook color red blue yellow green white black brown pink purple gray beautiful え かみ えのぐ はさみ おりがみ つみき かみひこうき たけとんぼ',
  music: 'music musician piano guitar drum flute whistle bell sing singing song tune sound concert clap うた おと たいこ ぴあの ふえ すず がっき こもりうた らっぱ',
  play: 'play game sport team ball race run running jump jumping swim swimming kite win goal exercise かくれんぼ なわとび かけっこ ぼーる うんどうかい さかあがり たからさがし しゅりけん じゃんけん',
  home: 'house home room window door bed pillow blanket curtain drawer shelf desk clock glasses key sock shoe coat mittens shoelace いえ いす まど かぎ くつ くつした かさ はんかち せっけん',
  nature: 'tree leaf forest garden grass flower sunflower seed feather pebble river pond lake mountain hill path waterfall bird もり やま かわ いけ はな とり こえだ はっぱ わかば たね ひまわり まつぼっくり いちょうなみき',
  friendship: 'friend family kindness kind help share sharing letter message thank promise together かぞく ともだち てがみ へんじ ありがとう いっしょ おてがみ',
  space: 'star moon earth space planet telescope ほし つき ちきゅう あまのがわ ほくとしちせい ほしぞら おほしさま',
};
const groups = Object.entries(vocabulary).map(([name, words]) => [name, words.split(' ')] as const);
const wordLevels = new Set(['JP1', 'JP2', 'JP3', 'JP4', 'JP5', 'EN1', 'EN2', 'EN4']);
const stopWords = new Set('a an the i you he she it we they my your his her our their this that these those is am are was were be been to of on in at for with and or but as so do does did can could will would have has had'.split(' '));
export interface QuestionFeatures {
  text: string;
  word: boolean;
  grams: Set<string>;
  tokens: Set<string>;
  themes: Set<string>;
  topic: string | undefined;
}
const features = new WeakMap<Question, QuestionFeatures>();
const similarities = new WeakMap<Question, WeakMap<Question, number>>();
export function questionFeatures(q: Question): QuestionFeatures {
  const cached = features.get(q);
  if (cached) return cached;
  const word = wordLevels.has(q.levelId), english = q.levelId.startsWith('EN');
  const reading = q.reading.normalize('NFKC').toLowerCase();
  const text = reading.replace(/[^a-z0-9ぁ-ゖー]/gu, '');
  const words = (reading.match(/[a-z]+/g) ?? []).map(w => w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  const tokens = new Set(words.filter(w => !stopWords.has(w)));
  const themes = new Set(groups.filter(([, aliases]) => aliases.some(alias =>
    english ? words.includes(alias) : word ? reading === alias : reading.includes(alias),
  )).map(([name]) => name));
  const grams = new Set<string>(), size = word ? 2 : 3;
  for (let i = 0; i <= text.length - size; i++) grams.add(text.slice(i, i + size));
  const result = { text, word, grams, tokens, themes, topic: word ? themes.values().next().value : q.topic ?? themes.values().next().value };
  features.set(q, result); return result;
}
function overlap(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0;
  let shared = 0; for (const part of a) if (b.has(part)) shared++;
  return 2 * shared / (a.size + b.size);
}
export function questionSimilarity(a: Question, b: Question): number {
  if (a === b) return 1;
  const cached = similarities.get(a)?.get(b);
  if (cached !== undefined) return cached;
  const left = questionFeatures(a), right = questionFeatures(b);
  let prefix = 0, suffix = 0;
  const length = Math.min(left.text.length, right.text.length);
  while (prefix < length && left.text[prefix] === right.text[prefix]) prefix++;
  while (suffix < length && left.text.at(-1 - suffix) === right.text.at(-1 - suffix)) suffix++;
  const word = left.word && right.word;
  const phraseLength = a.levelId.startsWith('JP') && b.levelId.startsWith('JP') ? 8 : 12;
  const beginning = prefix / Math.max(1, word ? length : phraseLength);
  const ending = suffix / Math.max(1, word ? length : phraseLength);
  const value = left.text === right.text || a.variationGroup && a.variationGroup === b.variationGroup ? 1 : Math.min(1, Math.max(
    overlap(left.grams, right.grams) * .75 + Math.min(1, beginning) * .15 + Math.min(1, ending) * .1,
    overlap(left.tokens, right.tokens) * .85,
    overlap(left.themes, right.themes) * .65,
    beginning * (word ? .8 : .65),
    ending * (word ? .6 : .8),
    left.topic && left.topic === right.topic ? .6 : 0,
  ));
  for (const [x, y] of [[a, b], [b, a]]) {
    let row = similarities.get(x); if (!row) { row = new WeakMap(); similarities.set(x, row); } row.set(y, value);
  }
  return value;
}
