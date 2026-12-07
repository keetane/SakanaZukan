import type { KeyStats, LevelId, Question, Mode } from "../../types";
import questionData from "../../data/questions/questions.json";
import config from "../../data/settings.json";
import { TypingEngine } from "./engine";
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
  private last = "";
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
      if (this.queue.length > 1 && this.queue[0].id === this.last) {
        const other = this.queue.findIndex((q) => q.id !== this.last);
        if (other > 0)
          [this.queue[0], this.queue[other]] = [
            this.queue[other],
            this.queue[0],
          ];
      }
    }
    const q = this.queue.shift()!;
    this.last = q.id;
    return q;
  }
}
