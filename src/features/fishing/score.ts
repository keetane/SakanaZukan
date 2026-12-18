import type { Score, Metrics } from "../../types";
export const initialScore = (): Score => ({
  points: 0,
  correct: 0,
  incorrect: 0,
  combo: 0,
  maxCombo: 0,
});
export function scoreKey(s: Score, correct: boolean, completed = false, clean = true): Score {
  if (!correct)
    return {
      ...s,
      incorrect: s.incorrect + 1,
      combo: 0,
      points: Math.max(0, s.points - 1),
    };
  const combo = s.combo + (completed && clean ? 1 : 0);
  return {
    ...s,
    correct: s.correct + 1,
    combo,
    maxCombo: Math.max(s.maxCombo, combo),
    points: s.points + 1 + (completed && clean && combo > 0 && combo % 10 === 0 ? 5 : 0),
  };
}
export function metrics(
  s: Pick<Score, "correct" | "incorrect" | "points">,
  duration: number,
): Metrics {
  const total = s.correct + s.incorrect;
  return {
    accuracy: total ? (s.correct / total) * 100 : 0,
    cpm: duration > 0 ? (s.correct * 60) / duration : 0,
    normalizedScore: duration > 0 ? (s.points * 60) / duration : 0,
  };
}
