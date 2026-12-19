import type {
  Fish,
  FishCatch,
  LevelId,
  Rank,
  Score,
  SpotId,
} from "../../types";
import thresholds from "../../data/scoring.json";
import config from "../../data/settings.json";
import diving from "../../data/diving.json";
import fishData from "../../data/fish.json";
import { isPerfect } from "./perfect";
import { metrics } from "./score";
// JSON tuple/enum shapes are validated by the master-data tests before release.
export const fish = fishData as unknown as Fish[];
export const fishById = new Map(fish.map((f) => [f.id, f]));
export function catchRank(level: LevelId, score: number): Rank {
  return (1 + thresholds[level].filter((min) => score >= min).length) as Rank;
}
export function candidates(spot: SpotId, rank: Rank): Fish[] {
  return fish.filter(
    (f) => f.id !== "starfish" && (spot === "diving" ? diving.speciesIds.includes(f.id) : f.spotIds.includes(spot)) && f.minRank <= rank,
  );
}
export const spotSpecies = (spot: SpotId): Fish[] => [fishById.get("starfish")!, ...candidates(spot,5)];
export function drawCatch(
  s: Pick<Score, "correct" | "incorrect" | "points">,
  duration: number,
  level: LevelId,
  spot: SpotId,
  rng = Math.random,
  excludedIds: readonly string[] = [],
  perfectBonus = false,
): { catchRank: Rank | null; catch: FishCatch } {
  const m = metrics(s, duration);
  const special = s.correct + s.incorrect === 0 || m.accuracy < 10;
  const rank = special ? null : catchRank(level, m.normalizedScore);
  let selected = fishById.get("starfish")!;
  if (rank) {
    const pool = candidates(spot, rank).filter(f => !excludedIds.includes(f.id));
    if (!pool.length) throw new Error("釣果候補がありません");
    const weights = pool.map(
      (f) =>
        f.weight *
        (1 + (rank - 1) * (f.rarity - 1) * config.catch.rarityBoostPerRank) *
        (1 + (perfectBonus && isPerfect(s) ? (f.rarity - 1) * config.catch.perfectRarityBoostPerStar : 0)),
    );
    let target = rng() * weights.reduce((a, b) => a + b, 0);
    selected = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) {
      target -= weights[i];
      if (target < 0) {
        selected = pool[i];
        break;
      }
    }
  }
  const fraction = Math.pow(
    rng(),
    1 / (1 + ((rank ?? 1) - 1) * config.catch.sizeBiasPerRank),
  );
  const lengthCm =
    selected.lengthCm[0] +
    fraction * (selected.lengthCm[1] - selected.lengthCm[0]);
  const ratio = lengthCm / selected.lengthCm[1];
  const weightKg = Math.min(
    selected.weightKg[1],
    Math.max(selected.weightKg[0], selected.weightKg[1] * ratio ** 3),
  );
  return {
    catchRank: rank,
    catch: { fishId: selected.id, lengthCm, weightKg },
  };
}
