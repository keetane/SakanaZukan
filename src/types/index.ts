export type Language = "ja" | "en";
export type LevelId =
  | "JP1"
  | "JP2"
  | "JP3"
  | "JP4"
  | "JP5"
  | "JP6"
  | "JP7"
  | "JP8"
  | "EN1"
  | "EN2"
  | "EN3"
  | "EN4"
  | "EN5"
  | "EN6";
export type SpotId = "pier" | "beach" | "rocks" | "diving" | "offshore" | "deep";
export type Rank = 1 | 2 | 3 | 4 | 5;
export type Rarity = Rank | 6;
export type Mode = "normal" | "weakness";
export type PracticeMode = Mode | "assessment";
export interface AssessmentStage {
  levelId: LevelId;
  correct: number;
  incorrect: number;
  accuracy: number;
  cpm: number;
  minimumCpm: number;
  passed: boolean;
}
export interface AssessmentRecord {
  id: string;
  endedAt: string;
  track: Language;
  criteria: { version: 1; stageSeconds: number; minimumAccuracy: number; minimumCorrectKeys: number };
  stages: AssessmentStage[];
  recommendedLevelId: LevelId | null;
}
export interface AssessmentResponse {
  levelId: LevelId;
  outcome: "correct" | "incorrect";
}
export interface AdaptiveAssessmentRecord {
  id: string;
  endedAt: string;
  track: Language;
  criteria: { version: 2 | 3 | 4; levelIds?: LevelId[]; durationSeconds: Duration; settlingResponses: number; minimumResponses: number };
  responses: AssessmentResponse[];
  correctKeys: number;
  incorrectKeys: number;
  finalLevelId: LevelId;
  peakLevelId: LevelId;
  recommendedLevelId: LevelId | null;
}
export type StoredAssessment = AssessmentRecord | AdaptiveAssessmentRecord;
export type Duration = 30 | 60 | 90;
export type Phase =
  | "idle"
  | "casting"
  | "waitingForBite"
  | "ready"
  | "playing"
  | "landing"
  | "result";
export interface Question {
  id: string;
  display: string;
  reading: string;
  levelId: LevelId;
  inputType: "romaji" | "literal";
  topic?: string;
  variationGroup?: string;
}
export interface KeyStat {
  correct: number;
  incorrect: number;
}
export type KeyStats = Record<string, KeyStat>;
export interface Score {
  points: number;
  correct: number;
  incorrect: number;
  combo: number;
  maxCombo: number;
}
export interface Metrics {
  accuracy: number;
  cpm: number;
  normalizedScore: number;
}
export interface GameOptions {
  spotId: SpotId;
  levelId: LevelId;
  durationSeconds: Duration;
  mode: Mode;
}
export interface Fish {
  id: string;
  name: string;
  englishName: string;
  scientificName: string;
  category: "魚類" | "哺乳類" | "その他";
  description: string;
  rarity: Rarity;
  spotIds: SpotId[];
  minRank: Rank;
  weight: number;
  lengthCm: [number, number];
  weightKg: [number, number];
  measurement: string;
  illustration: string;
  assetStatus: "placeholder" | "verified";
  assetSource: string;
  assetLicense: string;
  ecologySources: string[];
  ecologyStatus: "review-needed" | "reference-reviewed" | "verified";
  acceptedScientificName?: string;
  taxonomyStatus?: string;
  taxonomySource?: string;
}
export interface FishCatch {
  fishId: string;
  lengthCm: number;
  weightKg: number;
}
export interface PlaySession extends GameOptions, Metrics {
  perfectBonusApplied?: boolean;
  /** Absent on historical character-based records; never convert those values. */
  comboUnit?: "character" | "question";
  id: string;
  endedAt: string;
  localDate: string;
  correct: number;
  incorrect: number;
  maxCombo: number;
  points: number;
  catchRank: Rank | null;
  catch: FishCatch;
  keyStats: KeyStats;
}
export interface PlayerSettings {
  renderQuality?: "auto" | "high" | "standard" | "light";
  reducedMotion?: boolean;
  language: Language;
  showKeyboardGuide: boolean;
  keyboardLayout: "JIS" | "US";
  ambientVolume: number;
  ambientMuted: boolean;
  effectsVolume: number;
  effectsMuted: boolean;
}
export interface PlayerProfile {
  id: string;
  name: string;
  iconId: string;
  createdAt: string;
  settings: PlayerSettings;
  unlockedSpotIds: SpotId[];
  sessions: PlaySession[];
  assessments?: StoredAssessment[];
  lastLevelId?: LevelId;
}
export interface SaveData {
  schemaVersion: 1;
  language: Language;
  revision: number;
  activeProfileId: string | null;
  profiles: PlayerProfile[];
}
