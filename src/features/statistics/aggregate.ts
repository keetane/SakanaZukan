import type { KeyStats, PlaySession, PlayerProfile, SpotId } from "../../types";
import spots from "../../data/fishingSpots.json";
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function combineKeys(sessions: PlaySession[]): KeyStats {
  const stats: KeyStats = {};
  for (const s of sessions)
    for (const [key, value] of Object.entries(s.keyStats)) {
      const old = stats[key] ?? { correct: 0, incorrect: 0 };
      stats[key] = {
        correct: old.correct + value.correct,
        incorrect: old.incorrect + value.incorrect,
      };
    }
  return stats;
}
export function aggregate(sessions: PlaySession[]) {
  const correct = sessions.reduce((n, s) => n + s.correct, 0),
    incorrect = sessions.reduce((n, s) => n + s.incorrect, 0);
  const seconds = sessions.reduce((n, s) => n + s.durationSeconds, 0);
  const best: Record<
    string,
    { normalizedScore: number; cpm: number; accuracy: number }
  > = {};
  for (const s of sessions) {
    const old = best[s.levelId] ?? { normalizedScore: 0, cpm: 0, accuracy: 0 };
    best[s.levelId] = {
      normalizedScore: Math.max(old.normalizedScore, s.normalizedScore),
      cpm: Math.max(old.cpm, s.cpm),
      accuracy: Math.max(old.accuracy, s.accuracy),
    };
  }
  const calendar: Record<string, number> = {};
  for (const s of sessions)
    calendar[s.localDate] = (calendar[s.localDate] ?? 0) + 1;
  return {
    plays: sessions.length,
    seconds,
    correct,
    incorrect,
    cpm: seconds ? (correct * 60) / seconds : 0,
    accuracy: correct + incorrect ? (correct / (correct + incorrect)) * 100 : 0,
    maxCombo: Math.max(0, ...sessions.filter(s => s.comboUnit === "question").map(s => s.maxCombo)),
    legacyMaxCombo: Math.max(0, ...sessions.filter(s => s.comboUnit !== "question").map(s => s.maxCombo)),
    best,
    calendar,
    keys: combineKeys(sessions),
  };
}
export function collection(sessions: PlaySession[]) {
  const result: Record<
    string,
    { count: number; maxLength: number; maxWeight: number; firstDate: string }
  > = {};
  for (const s of sessions) {
    const c = s.catch,
      old = result[c.fishId];
    result[c.fishId] = {
      count: (old?.count ?? 0) + 1,
      maxLength: Math.max(old?.maxLength ?? 0, c.lengthCm),
      maxWeight: Math.max(old?.maxWeight ?? 0, c.weightKg),
      firstDate: old && old.firstDate < s.endedAt ? old.firstDate : s.endedAt,
    };
  }
  return result;
}
export function unlockedSpots(profile: PlayerProfile): SpotId[] {
  const total = profile.sessions.length,
    species = Object.keys(collection(profile.sessions)).length;
  return [
    ...new Set<SpotId>([
      ...profile.unlockedSpotIds,
      ...(profile.unlockedSpotIds.some(id=>id==="offshore"||id==="deep") ? ["diving" as SpotId] : []),
      ...spots
        .filter((s) => total >= s.captures || species >= s.species)
        .map((s) => s.id as SpotId),
    ]),
  ];
}
export function highestUnlockedSpot(profile: PlayerProfile): SpotId {
  const unlocked = unlockedSpots(profile);
  return (spots.slice().reverse().find(spot => unlocked.includes(spot.id as SpotId))?.id ?? "pier") as SpotId;
}
export function recordSession(
  profile: PlayerProfile,
  session: PlaySession,
): PlayerProfile {
  if (profile.sessions.some((s) => s.id === session.id)) return profile;
  const next = { ...profile, lastLevelId: session.levelId, sessions: [...profile.sessions, session] };
  return { ...next, unlockedSpotIds: unlockedSpots(next) };
}
