import type { KeyStats, LevelId, Question, Mode } from "../../types";
import questionData from "../../data/questions/questions.json";
import config from "../../data/settings.json";
import { TypingEngine } from "./engine";
import { questionFeatures, questionSimilarity } from "./questionSimilarity";
export const questions = questionData as Question[];
export function shuffle<T>(items: T[], rng = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function weakKeys(stats: KeyStats): string[] {
  return Object.entries(stats)
    .filter(
      ([, s]) =>
        s.correct + s.incorrect >= config.weakness.minimumAttempts &&
        s.incorrect > 0,
    )
    .sort(
      (a, b) =>
        b[1].incorrect / (b[1].correct + b[1].incorrect) -
        a[1].incorrect / (a[1].correct + a[1].incorrect),
    )
    .slice(0, config.weakness.topKeys)
    .map(([key]) => key);
}
export class QuestionDeck {
  private queue: Question[] = [];
  private recent: Question[] = [];
  private pool: Question[];
  constructor(
    level: LevelId,
    mode: Mode,
    stats: KeyStats = {},
    private rng = Math.random,
  ) {
    const base = questions.filter((q) => q.levelId === level);
    const keys = weakKeys(stats);
    this.pool = base.flatMap((q) => {
      const engine = new TypingEngine(q);
      const preferred = engine.remaining;
      const favored = keys.some((k) => preferred.includes(k));
      return Array(
        mode === "weakness" && favored ? config.weakness.priorityRepeats : 1,
      ).fill(q) as Question[];
    });
    if (!this.pool.length) throw new Error("問題がありません");
  }
  next(): Question {
    if (!this.queue.length) {
      this.queue = shuffle(this.pool, this.rng);
    }
    const group = (q: Question) => q.variationGroup ?? q.id;
    const counts = new Map<string, number>(), topics = new Map<string, number>();
    for (const q of this.queue) {
      counts.set(group(q), (counts.get(group(q)) ?? 0) + 1);
      const topic = questionFeatures(q).topic;
      if (topic) topics.set(topic, (topics.get(topic) ?? 0) + 1);
    }
    const previous = this.recent[0];
    // Spread crowded families/topics before only similar material remains.
    const crowded = [...counts].find(([, count]) => count * 2 > this.queue.length)?.[0];
    const required = !previous || crowded !== group(previous) ? crowded : undefined;
    let candidates = this.queue.map((q, index) => ({ q, index }))
      .filter(({ q }) => !required || group(q) === required);
    const differentFamily = candidates.filter(({ q }) => !previous || group(q) !== group(previous));
    if (differentFamily.length) candidates = differentFamily;
    const crowdedTopic = [...topics].find(([, count]) => count * 2 > this.queue.length)?.[0];
    if (crowdedTopic && (!previous || crowdedTopic !== questionFeatures(previous).topic)) {
      const spread = candidates.filter(({ q }) => questionFeatures(q).topic === crowdedTopic);
      if (spread.length) candidates = spread;
    }
    let index = candidates[0].index, best = Infinity;
    for (const candidate of candidates) {
      let penalty = 0;
      for (let i = 0; i < this.recent.length; i++) {
        const recent = this.recent[i], similarity = questionSimilarity(candidate.q, recent);
        penalty += similarity * similarity * (100 / (i + 1));
        if (candidate.q.id === recent.id) penalty += 10000;
      }
      if (penalty < best) { index = candidate.index; best = penalty; }
      if (best === 0) break;
    }
    const [q] = this.queue.splice(index, 1);
    this.recent = [q, ...this.recent].slice(0, 8);
    return q;
  }
}
