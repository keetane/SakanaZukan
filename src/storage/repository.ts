import type {
  SaveData,
  PlayerProfile,
  PlayerSettings,
  PlaySession,
  Language,
} from "../types";
import config from "../data/settings.json";
import levels from "../data/levels.json";
import spots from "../data/fishingSpots.json";
import { fishById } from "../features/fishing/catch";
import { localDate } from "../features/statistics/aggregate";
import { isQuality } from "../rendering/immersive/QualityManager";
import { validAssessment } from "./assessment";
export const STORAGE_KEY = "typing-fishing.save";
export const emptySave = (): SaveData => ({
  schemaVersion: 1,
  language: config.defaultSettings.language as Language,
  revision: 0,
  activeProfileId: null,
  profiles: [],
});
export const defaultSettings = (): PlayerSettings => ({
  ...config.defaultSettings,
  language: config.defaultSettings.language as Language,
  keyboardLayout: config.defaultSettings
    .keyboardLayout as PlayerSettings["keyboardLayout"],
});
export function newProfile(
  name: string,
  iconId: string,
  language: Language = config.defaultSettings.language as Language,
): PlayerProfile {
  return {
    id: crypto.randomUUID(),
    name: name.trim().slice(0, config.maxProfileNameLength),
    iconId,
    createdAt: new Date().toISOString(),
    settings: { ...defaultSettings(), language },
    unlockedSpotIds: ["pier"],
    sessions: [],
    assessments: [],
  };
}
type Obj = Record<string, unknown>;
const obj = (v: unknown): v is Obj =>
  !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min = 0) => num(v, min) && Number.isSafeInteger(v);
const date = (v: unknown): v is string =>
  typeof v === "string" && Number.isFinite(Date.parse(v));
const id = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= 100;
const spot = (v: unknown) => spots.some((s) => s.id === v);
const keyStats = (v: unknown) =>
  obj(v) &&
  Object.entries(v).length <= 100 &&
  Object.entries(v).every(
    ([k, s]) =>
      k.length === 1 && obj(s) && integer(s.correct) && integer(s.incorrect),
  );
function session(v: unknown): v is PlaySession {
  if (
    !obj(v) ||
    !id(v.id) ||
    !date(v.endedAt) ||
    typeof v.localDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v.localDate) ||
    !spot(v.spotId) ||
    !levels.some((l) => l.id === v.levelId) ||
    ![30, 60, 90].includes(v.durationSeconds as number) ||
    !["normal", "weakness"].includes(v.mode as string)
  )
    return false;
  if (
    !["correct", "incorrect", "maxCombo", "points"].every((k) =>
      integer(v[k]),
    ) ||
    !num(v.accuracy, 0, 100) ||
    !num(v.cpm) ||
    !num(v.normalizedScore) ||
    (v.perfectBonusApplied !== undefined && typeof v.perfectBonusApplied !== "boolean") ||
    (v.comboUnit !== undefined && v.comboUnit !== "character" && v.comboUnit !== "question") ||
    !keyStats(v.keyStats)
  )
    return false;
  if (!obj(v.catch) || typeof v.catch.fishId !== "string") return false;
  // Historical catches remain valid after provisional size ranges are retuned.
  const f = fishById.get(v.catch.fishId);
  if (
    !f ||
    !num(v.catch.lengthCm, Number.MIN_VALUE) ||
    !num(v.catch.weightKg, Number.MIN_VALUE)
  )
    return false;
  if (v.catchRank !== null && ![1, 2, 3, 4, 5].includes(v.catchRank as number))
    return false;
  const total = (v.correct as number) + (v.incorrect as number),
    duration = v.durationSeconds as number;
  const approx = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  return (
    (v.maxCombo as number) <= (v.correct as number) &&
    (v.points as number) <=
      (v.correct as number) + Math.floor((v.correct as number) / 10) * 5 &&
    approx(v.accuracy, total ? ((v.correct as number) / total) * 100 : 0) &&
    approx(v.cpm, ((v.correct as number) * 60) / duration) &&
    approx(v.normalizedScore, ((v.points as number) * 60) / duration)
  );
}
export function validateSave(v: unknown): v is SaveData {
  if (
    !obj(v) ||
    v.schemaVersion !== 1 ||
    !["ja", "en"].includes(v.language as string) ||
    !integer(v.revision) ||
    !Array.isArray(v.profiles) ||
    v.profiles.length > config.maxProfiles
  )
    return false;
  const ids = new Set<string>();
  for (const p of v.profiles) {
    if (
      !obj(p) ||
      !id(p.id) ||
      ids.has(p.id) ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      p.name.length > config.maxProfileNameLength ||
      !config.icons.includes(p.iconId as string) ||
      !date(p.createdAt)
    )
      return false;
    ids.add(p.id);
    if (
      !obj(p.settings) ||
      !["ja", "en"].includes(p.settings.language as string) ||
      (p.settings.renderQuality !== undefined && !isQuality(p.settings.renderQuality)) ||
      (p.settings.reducedMotion !== undefined && typeof p.settings.reducedMotion !== "boolean") ||
      typeof p.settings.showKeyboardGuide !== "boolean" ||
      !["JIS", "US"].includes(p.settings.keyboardLayout as string) ||
      !num(p.settings.ambientVolume, 0, 1) ||
      !num(p.settings.effectsVolume, 0, 1) ||
      typeof p.settings.ambientMuted !== "boolean" ||
      typeof p.settings.effectsMuted !== "boolean"
    )
      return false;
    if (
      (p.lastLevelId !== undefined && !levels.some(l => l.id === p.lastLevelId)) ||
      !Array.isArray(p.unlockedSpotIds) ||
      !p.unlockedSpotIds.includes("pier") ||
      !p.unlockedSpotIds.every(spot) ||
      (p.assessments !== undefined && (!Array.isArray(p.assessments) || p.assessments.length > 50000 || !p.assessments.every(validAssessment) || new Set(p.assessments.map(a => a.id)).size !== p.assessments.length)) ||
      !Array.isArray(p.sessions) ||
      p.sessions.length > 50000 ||
      !p.sessions.every(session) ||
      new Set(p.sessions.map((s) => s.id)).size !== p.sessions.length
    )
      return false;
  }
  return v.activeProfileId === null || ids.has(v.activeProfileId as string);
}
export function migrate(raw: unknown): SaveData {
  if (!obj(raw)) throw new StorageError("corrupt");
  let candidate: unknown = raw;
  // v0 is the documented pre-release schema: same profile/session data, no revision or layout.
  if (raw.schemaVersion === 0 && Array.isArray(raw.profiles))
    candidate = {
      ...raw,
      schemaVersion: 1,
      revision: 0,
      profiles: raw.profiles.map((p: unknown) =>
        obj(p)
          ? {
              ...p,
              settings: obj(p.settings)
                ? {
                    ...p.settings,
                    keyboardLayout: p.settings.keyboardLayout ?? "JIS",
                  }
                : p.settings,
              sessions: Array.isArray(p.sessions)
                ? p.sessions.map((s) =>
                    obj(s) && date(s.endedAt)
                      ? {
                          ...s,
                          localDate:
                            s.localDate ?? localDate(new Date(s.endedAt)),
                        }
                      : s,
                  )
                : p.sessions,
            }
          : p,
      ),
    };
  // Additive v1 migration: older saves did not contain display-language fields.
  // Only missing fields get defaults; unsupported or malformed values stay invalid.
  if (
    obj(candidate) &&
    candidate.schemaVersion === 1 &&
    Array.isArray(candidate.profiles)
  ) {
    candidate = {
      ...candidate,
      language: candidate.language === undefined ? "ja" : candidate.language,
      profiles: candidate.profiles.map((p) =>
        obj(p) && obj(p.settings)
          ? {
              ...p,
              settings: {
                ...p.settings,
                language:
                  p.settings.language === undefined
                    ? "ja"
                    : p.settings.language,
              },
            }
          : p,
      ),
    };
  }
  if (!validateSave(candidate)) throw new StorageError("corrupt");
  return candidate;
}
export class StorageError extends Error {
  constructor(readonly code: "corrupt" | "conflict" | "quota" | "unavailable") {
    super(
      {
        corrupt: "保存データを読み込めません。元のデータは消していません。",
        conflict:
          "別のタブで記録が変更されました。このタブの自動保存を止めました。",
        quota:
          "ブラウザの保存容量が足りません。この結果はまだ保存できていません。",
        unavailable:
          "ブラウザへの保存ができません。保存の許可・プライベートモードを確認してください。",
      }[code],
    );
  }
}
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export class LocalRepository {
  constructor(private storage: StoragePort) {}
  load(): SaveData {
    let raw: string | null;
    try {
      raw = this.storage.getItem(STORAGE_KEY);
    } catch {
      throw new StorageError("unavailable");
    }
    if (raw === null) return emptySave();
    if (raw.length > 20_000_000) throw new StorageError("corrupt");
    try {
      return migrate(JSON.parse(raw));
    } catch (e) {
      if (e instanceof StorageError) throw e;
      throw new StorageError("corrupt");
    }
  }
  commit(next: SaveData, expectedRevision: number): SaveData {
    const current = this.load();
    if (current.revision !== expectedRevision)
      throw new StorageError("conflict");
    const value = { ...next, revision: expectedRevision + 1 };
    if (!validateSave(value)) throw new StorageError("corrupt");
    const serialized = JSON.stringify(value);
    if (serialized.length > 20_000_000) throw new StorageError("quota");
    try {
      this.storage.setItem(STORAGE_KEY, serialized);
    } catch (e) {
      throw new StorageError(
        e instanceof DOMException &&
        (e.name === "QuotaExceededError" ||
          e.name === "NS_ERROR_DOM_QUOTA_REACHED")
          ? "quota"
          : "unavailable",
      );
    }
    return value;
  }
  async save(next: SaveData, expectedRevision: number): Promise<SaveData> {
    if (typeof navigator !== "undefined" && navigator.locks)
      return navigator.locks.request(STORAGE_KEY, () =>
        this.commit(next, expectedRevision),
      );
    return this.commit(next, expectedRevision);
  }
  async reset(): Promise<void> {
    const erase = () => {
      try {
        this.storage.removeItem(STORAGE_KEY);
      } catch {
        throw new StorageError("unavailable");
      }
    };
    if (typeof navigator !== "undefined" && navigator.locks)
      await navigator.locks.request(STORAGE_KEY, erase);
    else erase();
  }
}
