import type { Score } from '../../types';
export function isPerfect(score: Pick<Score, 'correct' | 'incorrect'>): boolean {
  return score.correct > 0 && score.incorrect === 0;
}
