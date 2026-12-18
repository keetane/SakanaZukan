import config from '../../data/diving.json';
import { divingAppearance } from '../../data/divingAppearance';
import type { FishCatch, LevelId, Score } from '../../types';
import { candidates, catchRank, drawCatch } from './catch';
import { metrics } from './score';

/** Conditional weighted draw, independent of the question/final-catch random stream. */
export function drawDivingEncounter(
  score: Pick<Score, 'correct' | 'incorrect' | 'points'>,
  duration: number,
  level: LevelId,
  previousId: string | null,
  rng = Math.random,
): FishCatch | null {
  const m = metrics(score, duration);
  // Keep the existing low-accuracy starfish rule; no replacement sprite is available.
  if (score.correct + score.incorrect === 0 || m.accuracy < 10)
    return drawCatch(score, duration, level, 'diving', rng).catch;
  const pool = candidates('diving', catchRank(level, m.normalizedScore));
  const excluded = pool.filter(f => previousId && (
    (config.encounters.avoidConsecutiveSpecies && f.id === previousId) ||
    (config.encounters.avoidConsecutiveAppearance && divingAppearance(f.id) === divingAppearance(previousId))
  )).map(f => f.id);
  // Bounded even with a constant RNG or a future single-species configuration.
  if (excluded.length === pool.length) return null;
  return drawCatch(score, duration, level, 'diving', rng, excluded).catch;
}
