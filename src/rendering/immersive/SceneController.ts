import type { Phase, SpotId } from "../../types";
import timing from "../../data/settings.json";
import config from "../../data/rendering.json";
export interface SceneSnapshot {
  phase: Phase;
  points: number;
  correct: number;
  incorrect: number;
  combo: number;
  reel: number;
  completedQuestions?: number;
  /** Ephemeral presentation IDs only; never persisted by a renderer. */
  previewFishId?: string | null;
  catchFishId?: string | null;
  paused: boolean;
}
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const visualProgress = (score: number) => 1 - Math.exp(-Math.max(0, score) / config.progressScale);
// A private deterministic generator: never consumes the game's question/catch RNG.
export function sceneRandom(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
export class SceneController {
  phase: Phase = "idle";
  phaseTime = 0;
  time = 0;
  tension = 0;
  reelAngle = 0;
  reelTarget = 0;
  progress = 0;
  splash = 0;
  comboPulse = 0;
  impulse = 0;
  private previous: SceneSnapshot | null = null;
  constructor(readonly spot: SpotId, readonly reducedMotion = false) {}
  update(snapshot: SceneSnapshot, delta: number) {
    const dt = clamp(delta, 0, 0.06);
    if (snapshot.phase !== this.phase) {
      this.phase = snapshot.phase; this.phaseTime = 0;
      if (snapshot.phase === "waitingForBite" || snapshot.phase === "landing") this.splash = 1;
    }
    if (snapshot.paused) return;
    this.time += dt; this.phaseTime += dt;
    if (this.previous) {
      // One bounded impulse, no animation queue even for hundreds of keys per frame.
      const correct = snapshot.correct - this.previous.correct;
      const wrong = snapshot.incorrect - this.previous.incorrect;
      this.reelTarget += (snapshot.reel - this.previous.reel) * config.reelRadiansPerKey;
      if (wrong > 0) this.comboPulse = 0;
      if (correct > 0) this.impulse = clamp(this.impulse + Math.min(correct, 12) * 0.06);
      if (wrong > 0 && this.previous.points > 0) this.impulse = -0.6;
      if (snapshot.combo >= 10 && Math.floor(snapshot.combo / 10) > Math.floor(this.previous.combo / 10)) { this.splash = Math.max(this.splash, .45); this.comboPulse = 1; }
    } else this.reelTarget = Math.max(0, snapshot.reel) * config.reelRadiansPerKey;
    this.previous = { ...snapshot };
    const a = 1 - Math.exp(-dt * 12);
    this.progress += (visualProgress(snapshot.points) - this.progress) * a;
    this.reelAngle += (this.reelTarget - this.reelAngle) * (1 - Math.exp(-dt * 20));
    const resistance = this.phase === "playing" ? .12 + this.progress * .56 + Math.sin(this.time * 2.3) * .05 : this.phase === "landing" ? .65 : .035;
    this.tension += (clamp(resistance + Math.abs(this.impulse) * .2) - this.tension) * a;
    this.impulse *= Math.exp(-dt * 7);
    this.comboPulse *= Math.exp(-dt * 3);
    this.splash *= Math.exp(-dt * 2.2);
  }
  get cast() { return this.phase === "casting" ? clamp(this.phaseTime / (timing.animationMs.casting / 1000)) : this.phase === "idle" ? 0 : 1; }
  get landing() { return this.phase === "landing" ? clamp(this.phaseTime / (timing.animationMs.landingLift / 1000)) : 0; }
}
