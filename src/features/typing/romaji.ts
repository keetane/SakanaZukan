// Each kana group contributes a small local graph. Alternatives are never multiplied.
export const kana: Record<string, string[]> = {
  あ: ["a"],
  い: ["i", "yi"],
  う: ["u", "wu", "whu"],
  え: ["e"],
  お: ["o"],
  か: ["ka", "ca"],
  き: ["ki"],
  く: ["ku", "cu", "qu"],
  け: ["ke"],
  こ: ["ko", "co"],
  さ: ["sa"],
  し: ["shi", "si", "ci"],
  す: ["su"],
  せ: ["se", "ce"],
  そ: ["so"],
  た: ["ta"],
  ち: ["chi", "ti"],
  つ: ["tsu", "tu"],
  て: ["te"],
  と: ["to"],
  な: ["na"],
  に: ["ni"],
  ぬ: ["nu"],
  ね: ["ne"],
  の: ["no"],
  は: ["ha"],
  ひ: ["hi"],
  ふ: ["fu", "hu"],
  へ: ["he"],
  ほ: ["ho"],
  ま: ["ma"],
  み: ["mi"],
  む: ["mu"],
  め: ["me"],
  も: ["mo"],
  や: ["ya"],
  ゆ: ["yu"],
  よ: ["yo"],
  ら: ["ra"],
  り: ["ri"],
  る: ["ru"],
  れ: ["re"],
  ろ: ["ro"],
  わ: ["wa"],
  を: ["wo"],
  が: ["ga"],
  ぎ: ["gi"],
  ぐ: ["gu"],
  げ: ["ge"],
  ご: ["go"],
  ざ: ["za"],
  じ: ["ji", "zi"],
  ず: ["zu"],
  ぜ: ["ze"],
  ぞ: ["zo"],
  だ: ["da"],
  ぢ: ["di"],
  づ: ["du"],
  で: ["de"],
  ど: ["do"],
  ば: ["ba"],
  び: ["bi"],
  ぶ: ["bu"],
  べ: ["be"],
  ぼ: ["bo"],
  ぱ: ["pa"],
  ぴ: ["pi"],
  ぷ: ["pu"],
  ぺ: ["pe"],
  ぽ: ["po"],
  ゔ: ["vu"],
  ぁ: ["xa", "la"],
  ぃ: ["xi", "li"],
  ぅ: ["xu", "lu"],
  ぇ: ["xe", "le"],
  ぉ: ["xo", "lo"],
  ゃ: ["xya", "lya"],
  ゅ: ["xyu", "lyu"],
  ょ: ["xyo", "lyo"],
  ゎ: ["xwa", "lwa"],
  ー: ["-"],
  "、": [","],
  "。": ["."],
  "？": ["?"],
  "！": ["!"],
  " ": [" "],
};
const contractions: Record<string, string[]> = {
  きゃ: ["kya"],
  きゅ: ["kyu"],
  きょ: ["kyo"],
  しゃ: ["sha", "sya"],
  しゅ: ["shu", "syu"],
  しょ: ["sho", "syo"],
  ちゃ: ["cha", "tya", "cya"],
  ちゅ: ["chu", "tyu", "cyu"],
  ちょ: ["cho", "tyo", "cyo"],
  にゃ: ["nya"],
  にゅ: ["nyu"],
  にょ: ["nyo"],
  ひゃ: ["hya"],
  ひゅ: ["hyu"],
  ひょ: ["hyo"],
  みゃ: ["mya"],
  みゅ: ["myu"],
  みょ: ["myo"],
  りゃ: ["rya"],
  りゅ: ["ryu"],
  りょ: ["ryo"],
  ぎゃ: ["gya"],
  ぎゅ: ["gyu"],
  ぎょ: ["gyo"],
  じゃ: ["ja", "jya", "zya"],
  じゅ: ["ju", "jyu", "zyu"],
  じょ: ["jo", "jyo", "zyo"],
  びゃ: ["bya"],
  びゅ: ["byu"],
  びょ: ["byo"],
  ぴゃ: ["pya"],
  ぴゅ: ["pyu"],
  ぴょ: ["pyo"],
  ふぁ: ["fa"],
  ふぃ: ["fi"],
  ふぇ: ["fe"],
  ふぉ: ["fo"],
  てぃ: ["thi"],
  でぃ: ["dhi"],
  しぇ: ["she", "sye"],
  ちぇ: ["che", "tye"],
};
function ordinary(
  reading: string,
  index: number,
): { options: string[]; width: number } {
  const pair = reading.slice(index, index + 2);
  if (contractions[pair]) {
    const separate = kana[pair[0]].flatMap((a) =>
      kana[pair[1]].map((b) => a + b),
    );
    return { options: [...contractions[pair], ...separate], width: 2 };
  }
  if (!kana[reading[index]])
    throw new Error(`未対応の読み文字: ${reading[index]}`);
  return { options: kana[reading[index]], width: 1 };
}
export function romajiGroups(reading: string): string[][] {
  const groups: string[][] = [];
  for (let i = 0; i < reading.length; ) {
    const ch = reading[i];
    if (ch === "ん") {
      const next = reading[i + 1];
      // Terminal n and n before vowels/y require explicit disambiguation.
      // Before na/nya, the next group's n keeps konnyaku/konnichiha valid.
      const single =
        next && !"あいうえおやゆよんぁぃぅぇぉゃゅょ".includes(next);
      groups.push(single ? ["n", "nn", "n'", "xn"] : ["nn", "n'", "xn"]);
      i++;
      continue;
    }
    if (ch === "っ") {
      const explicit = ["xtsu", "xtu", "ltsu", "ltu"];
      if (reading[i + 1] && !["ん", "っ"].includes(reading[i + 1])) {
        const next = ordinary(reading, i + 1);
        const doubled = next.options
          .filter((s) => /^[bcdfghjklmpqrstvwxyz]/.test(s))
          .map((s) => s[0] + s);
        groups.push([
          ...doubled,
          ...explicit.flatMap((a) => next.options.map((b) => a + b)),
        ]);
        i += 1 + next.width;
      } else {
        groups.push(explicit);
        i++;
      }
      continue;
    }
    const group = ordinary(reading, i);
    groups.push(group.options);
    i += group.width;
  }
  return groups;
}
