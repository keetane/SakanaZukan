import type { AssessmentRecord, AssessmentStage, AssessmentResponse, StoredAssessment, Language } from "../types";
import { recommendedLevel, settledLevel, stagePassed, trackLevels } from "../features/assessment/assessment";
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const finite = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number) => finite(v, min, max) && Number.isSafeInteger(v);
function validLegacyAssessment(value: unknown): value is AssessmentRecord {
  if (!obj(value) || typeof value.id !== "string" || !value.id || value.id.length > 100 || typeof value.endedAt !== "string" || !Number.isFinite(Date.parse(value.endedAt)) || !["ja", "en"].includes(value.track as string) || !obj(value.criteria)) return false;
  const c = value.criteria;
  if (c.version !== 1 || !integer(c.stageSeconds, 10, 120) || !finite(c.minimumAccuracy, 50, 100) || !integer(c.minimumCorrectKeys, 1, 1000) || !Array.isArray(value.stages) || !value.stages.length || value.stages.length > trackLevels(value.track as Language, true).length) return false;
  const criteria = c as unknown as AssessmentRecord["criteria"];
  const stages: AssessmentStage[] = [];
  for (let index = 0; index < value.stages.length; index++) {
    const s = value.stages[index];
    if (!obj(s) || s.levelId !== trackLevels(value.track as Language, true)[index] || !integer(s.correct, 0, 100000) || !integer(s.incorrect, 0, 100000) || !finite(s.accuracy, 0, 100) || !finite(s.cpm, 0, 600000) || !finite(s.minimumCpm, 1, 2000) || typeof s.passed !== "boolean") return false;
    const total = (s.correct as number) + (s.incorrect as number);
    if (Math.abs((s.accuracy as number) - (total ? (s.correct as number) * 100 / total : 0)) > 1e-6 || Math.abs((s.cpm as number) - (s.correct as number) * 60 / criteria.stageSeconds) > 1e-6) return false;
    const stage = s as unknown as AssessmentStage;
    if (stage.passed !== stagePassed(stage, criteria) || (index < value.stages.length - 1 && !stage.passed)) return false;
    stages.push(stage);
  }
  const last = stages.at(-1)!;
  if (last.passed && stages.length !== trackLevels(value.track as Language, true).length) return false;
  return value.recommendedLevelId === recommendedLevel(stages, criteria);
}

export function validAssessment(value: unknown): value is StoredAssessment {
  if (!obj(value) || !obj(value.criteria)) return false;
  if (value.criteria.version === 1) return validLegacyAssessment(value);
  if (typeof value.id !== "string" || !value.id || value.id.length > 100 || typeof value.endedAt !== "string" || !Number.isFinite(Date.parse(value.endedAt)) || !["ja", "en"].includes(value.track as string)) return false;
  const c = value.criteria;
  if (![2, 3, 4].includes(c.version as number) || ![30, 60, 90].includes(c.durationSeconds as number) || !integer(c.settlingResponses, 1, 100) || !integer(c.minimumResponses, 1, 1000) || !Array.isArray(value.responses) || value.responses.length > 100000 || !integer(value.correctKeys, 0, 100000) || !integer(value.incorrectKeys, 0, 100000) || (value.correctKeys as number) + (value.incorrectKeys as number) === 0) return false;
  const current = trackLevels(value.track as Language);
  if(c.version===4 && (!Array.isArray(c.levelIds) || !c.levelIds.length || c.levelIds.length>current.length || c.levelIds.some((id,i)=>id!==current[i])))return false;
  const levels = c.version===4 ? c.levelIds as import("../types").LevelId[] : trackLevels(value.track as Language,true);
  let index = 0, peak = 0, correct = 0, incorrect = 0;
  for (const r of value.responses) {
    if (!obj(r) || r.levelId !== levels[index] || !["correct", "incorrect"].includes(r.outcome as string)) return false;
    if (r.outcome === "correct") correct++; else incorrect++;
    index = Math.max(0, Math.min(levels.length - 1, index + (r.outcome === "correct" ? 1 : -1)));
    peak = Math.max(peak, index);
  }
  // v2 ended a question on its first error; v3 completes every answered question.
  // v3 can also include multiple errors, or errors in the unfinished last question.
  const validCounts = c.version === 2
    ? (value.correctKeys as number) >= correct && value.incorrectKeys === incorrect
    : (value.correctKeys as number) >= value.responses.length && (value.incorrectKeys as number) >= incorrect;
  return validCounts && value.finalLevelId === levels[index] && value.peakLevelId === levels[peak] && value.recommendedLevelId === settledLevel(value.responses as AssessmentResponse[], { settlingResponses: c.settlingResponses as number, minimumResponses: c.minimumResponses as number }, value.track as Language, levels);
}
