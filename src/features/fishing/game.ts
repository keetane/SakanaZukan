import { createRandomStream } from "../../utils/random";
import config from "../../data/settings.json";
import type {
  GameOptions,
  KeyStats,
  Phase,
  PlaySession,
  Score,
} from "../../types";
import { PlayClock } from "./clock";
import { initialScore, metrics, scoreKey } from "./score";
import { isPerfect } from "./perfect";
import { drawCatch, fishById } from "./catch";
import { drawDivingEncounter } from "./divingEncounter";
import { TypingEngine, type KeyLike } from "../typing/engine";
import { QuestionDeck } from "../typing/questions";
import { localDate } from "../statistics/aggregate";
export class FishingGame {
  phase: Phase = "idle";
  paused = false;
  score: Score = initialScore();
  keyStats: KeyStats = {};
  engine: TypingEngine;
  session: PlaySession | null = null;
  reel = 0;
  completedQuestions = 0;
  private questionHadError = false;
  private comboUntil = 0;
  private comboValue = 0;
  private glimpseUntil = 0;
  previewCatch: import("../../types").FishCatch | null = null;
  private previewRng = createRandomStream();
  private lastEncounterFishId: string | null = null;
  get comboBadge() { return this.clock.elapsed < this.comboUntil ? this.comboValue : 0; }
  get glimpse() { return this.clock.elapsed < this.glimpseUntil ? this.previewCatch : null; }
  lastCorrect = true;
  private deadline = 0;
  private inactiveAt: number | null = null;
  readonly clock: PlayClock;
  private deck: QuestionDeck;
  constructor(
    readonly options: GameOptions,
    stats: KeyStats = {},
    private now = () => performance.now(),
    private rng = createRandomStream(),
    private id: string = crypto.randomUUID(),
  ) {
    this.deck = new QuestionDeck(options.levelId, options.mode, stats, rng);
    this.engine = new TypingEngine(this.deck.next());
    this.clock = new PlayClock(options.durationSeconds * 1000, now);
  }
  start() {
    if (this.phase !== "idle") return;
    this.phase = "casting";
    this.deadline = this.now() + config.animationMs.casting;
  }
  advance() {
    if (this.inactiveAt !== null) return;
    const at = this.now();
    if (this.phase === "casting" && at >= this.deadline) {
      this.phase = "waitingForBite";
      this.deadline += config.animationMs.waitingForBite;
    }
    if (this.phase === "waitingForBite" && at >= this.deadline) {
      this.phase = "ready";
    }
    if (this.phase === "playing" && !this.paused && this.clock.expired)
      this.finish();
    if (this.phase === "landing" && at >= this.deadline) this.phase = "result";
  }
  key(e: KeyLike): "correct" | "incorrect" | null {
    this.advance();
    if (!['ready', 'playing'].includes(this.phase) || this.paused || this.inactiveAt !== null || !this.engine.acceptsEvent(e))
      return null;
    if (this.phase === "ready") {
      this.phase = "playing";
      this.clock.start();
    }
    const expected = this.engine.remaining[0],
      oldPoints = this.score.points;
    const correct = this.engine.input(e.key);
    const target = correct
      ? this.engine.question.inputType === "romaji"
        ? e.key.toLowerCase()
        : e.key
      : expected;
    const stat = this.keyStats[target] ?? { correct: 0, incorrect: 0 };
    this.keyStats[target] = {
      correct: stat.correct + (correct ? 1 : 0),
      incorrect: stat.incorrect + (correct ? 0 : 1),
    };
    if (!correct) {
      this.questionHadError = true;
      this.comboUntil = 0;
      this.comboValue = 0;
    }
    this.score = scoreKey(this.score, correct, this.engine.done, !this.questionHadError);
    this.lastCorrect = correct;
    if (correct) this.reel++;
    else if (oldPoints > 0) this.reel--;
    if(correct && this.engine.done && !this.questionHadError && this.score.combo > 0 && this.score.combo % 10 === 0) {this.comboValue=this.score.combo;this.comboUntil=this.clock.elapsed+config.feedback.comboMs;}
    if (this.engine.done) {
      this.completedQuestions++;
      this.questionHadError = false;
      if(this.options.spotId==='diving') {
        this.previewCatch=drawDivingEncounter(this.score,this.options.durationSeconds,this.options.levelId,this.lastEncounterFishId,this.previewRng);
        this.glimpseUntil=this.previewCatch?this.clock.elapsed+config.feedback.glimpseMs:0;
        if(this.previewCatch && this.previewCatch.fishId!=='starfish')this.lastEncounterFishId=this.previewCatch.fishId;
      }
      this.engine = new TypingEngine(this.deck.next());
    }
    return correct ? "correct" : "incorrect";
  }
  pause() {
    this.advance();
    if (this.phase === "playing" && !this.paused) {
      this.clock.pause();
      this.paused = true;
    }
  }
  resume() {
    if (this.phase === "playing" && this.paused) {
      this.clock.resume();
      this.paused = false;
    }
  }
  deactivate() {
    if (this.phase === "playing") {
      this.pause();
      return;
    }
    if (
      ["casting", "waitingForBite", "ready"].includes(this.phase) &&
      this.inactiveAt === null
    )
      this.inactiveAt = this.now();
  }
  activate() {
    if (this.inactiveAt !== null) {
      this.deadline += this.now() - this.inactiveAt;
      this.inactiveAt = null;
    }
  }
  abort() {
    if (this.phase !== "playing") return false;
    this.clock.pause();
    this.phase = "idle";
    this.session = null;
    return true;
  }
  skipLanding() {
    if (this.phase !== "landing" || !this.session) return false;
    this.phase = "result";
    return true;
  }
  private finish() {
    if (this.session) return;
    this.clock.pause();
    this.phase = "landing";
    this.paused = false;
    this.deadline = this.now() + config.animationMs.landing;
    const date = new Date();
    this.session = {
      id: this.id,
      ...this.options,
      endedAt: date.toISOString(),
      localDate: localDate(date),
      ...metrics(this.score, this.options.durationSeconds),
      correct: this.score.correct,
      incorrect: this.score.incorrect,
      maxCombo: this.score.maxCombo,
      comboUnit: "question",
      perfectBonusApplied: isPerfect(this.score),
      points: this.score.points,
      keyStats: structuredClone(this.keyStats),
      ...drawCatch(
        this.score,
        this.options.durationSeconds,
        this.options.levelId,
        this.options.spotId,
        this.rng,
        [],
        isPerfect(this.score),
      ),
    };
    if(!isPerfect(this.score) && this.options.spotId==='diving' && this.previewCatch && this.previewCatch.fishId!=='starfish' && this.session.catchRank && fishById.get(this.previewCatch.fishId)!.minRank<=this.session.catchRank) this.session.catch={...this.previewCatch};
  }
}
