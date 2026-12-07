import { describe, it, expect } from "vitest";
import { TypingEngine } from "../../src/features/typing/engine";
import {
  QuestionDeck,
  questions,
  weakKeys,
} from "../../src/features/typing/questions";
import type { Question } from "../../src/types";
const q = (reading: string, literal = false): Question => ({
  id: "test",
  display: reading,
  reading,
  levelId: literal ? "EN3" : "JP5",
  inputType: literal ? "literal" : "romaji",
});
describe("romaji state graph", () => {
  it.each([
    ["し", "shi"],
    ["し", "si"],
    ["ち", "chi"],
    ["ち", "ti"],
    ["つ", "tsu"],
    ["つ", "tu"],
    ["ふ", "fu"],
    ["ふ", "hu"],
    ["きょう", "kyou"],
    ["しゃ", "sya"],
    ["ちゃ", "cha"],
    ["じゃ", "zya"],
    ["がっこう", "gakkou"],
    ["がっこう", "gaxtukou"],
    ["まっちゃ", "maccha"],
    ["まっちゃ", "mattya"],
    ["しんぶん", "shinbunn"],
    ["しんぶん", "shinnbunn"],
    ["かんい", "kanni"],
    ["かんい", "kan'i"],
    ["こんにゃく", "konnyaku"],
    ["こんにゃく", "konnnyaku"],
    ["うみでさかなをつる", "umidesakanawotsuru"],
    ["きゃ", "kixya"],
    ["っ", "ltu"],
    ["ん", "xn"],
  ])("%s allows %s", (kana, input) => {
    const e = new TypingEngine(q(kana));
    for (const key of input) expect(e.input(key)).toBe(true);
    expect(e.done).toBe(true);
  });
  it("rejects wrong keys without moving", () => {
    const e = new TypingEngine(q("ねこ"));
    expect(e.input("x")).toBe(false);
    expect(e.typed).toBe("");
    expect(e.remaining).toBe("neko");
  });
  it("keeps terminal n ambiguous until nn or apostrophe", () => {
    const e = new TypingEngine(q("かん"));
    for (const k of "kan") expect(e.input(k)).toBe(true);
    expect(e.done).toBe(false);
    expect(e.input("n")).toBe(true);
    expect(e.done).toBe(true);
  });
  it("does not accept n before a vowel as completed", () => {
    const e = new TypingEngine(q("かんい"));
    for (const k of "kan") e.input(k);
    expect(e.input("i")).toBe(false);
  });
  it("shows valid alternative routes after a choice", () => {
    const e = new TypingEngine(q("ちょう"));
    expect(e.nextKeys).toEqual(expect.arrayContaining(["c", "t"]));
    e.input("t");
    expect(e.remaining).toBe("you");
  });
  it("rejects mismatched doubled consonants", () => {
    const e = new TypingEngine(q("っち"));
    e.input("c");
    expect(e.input("t")).toBe(false);
  });
  it("uses a linear size graph for many ambiguous kana", () => {
    const e = new TypingEngine(q("しちつふ".repeat(100)));
    expect(e.graphSize).toBeLessThan(5000);
  });
  it("English spaces, uppercase and punctuation are exact", () => {
    const e = new TypingEngine(q("I like fishing.", true));
    expect(e.input("i")).toBe(false);
    for (const k of "I like fishing.") expect(e.input(k)).toBe(true);
    expect(e.done).toBe(true);
  });
  it.each([
    { key: "a", repeat: true },
    { key: "a", isComposing: true },
    { key: "a", ctrlKey: true },
    { key: "a", metaKey: true },
    { key: "a", altKey: true },
    { key: "Backspace" },
    { key: "ArrowRight" },
    { key: "Shift" },
    { key: " " },
    { key: "." },
    { key: "あ" },
  ])("ignores non-target event %j", (event) => {
    expect(new TypingEngine(q("さかな")).acceptsEvent(event)).toBe(false);
  });
  it("all questions can be completed by their suggested path", () => {
    for (const question of questions) {
      const e = new TypingEngine(question);
      for (const key of e.remaining)
        expect(e.input(key), question.id).toBe(true);
      expect(e.done, question.id).toBe(true);
    }
  });
});
describe("question decks", () => {
  it("does not repeat within a normal cycle or at the boundary", () => {
    const d = new QuestionDeck("EN1", "normal", {}, () => 0.4);
    const count = questions.filter((q) => q.levelId === "EN1").length;
    const first = Array.from({ length: count }, () => d.next().id);
    expect(new Set(first).size).toBe(count);
    expect(d.next().id).not.toBe(first.at(-1));
  });
  it("falls back with sparse stats", () => {
    expect(weakKeys({ a: { correct: 0, incorrect: 1 } })).toEqual([]);
  });
  it("prioritizes questions containing sufficiently sampled intended keys", () => {
    const d = new QuestionDeck(
      "JP1",
      "weakness",
      { a: { correct: 1, incorrect: 9 } },
      () => 0.4,
    );
    const cycle = Array.from({ length: 28 }, () => d.next().reading);
    expect(cycle.filter((k) => k === "a").length).toBe(3);
    expect(cycle.filter((k) => k === "b").length).toBe(1);
  });
});
