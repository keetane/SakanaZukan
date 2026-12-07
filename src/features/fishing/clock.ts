// All elapsed time comes from one monotonic clock, never frame counts.
export class PlayClock {
  private started = 0;
  private accumulated = 0;
  private running = false;
  constructor(
    readonly durationMs: number,
    private now = () => performance.now(),
  ) {}
  start(at = this.now()) {
    this.accumulated = 0;
    this.started = at;
    this.running = true;
  }
  pause() {
    if (this.running) {
      this.accumulated += this.now() - this.started;
      this.running = false;
    }
  }
  resume() {
    if (!this.running) {
      this.started = this.now();
      this.running = true;
    }
  }
  get elapsed() {
    return Math.min(
      this.durationMs,
      this.accumulated + (this.running ? this.now() - this.started : 0),
    );
  }
  get remaining() {
    return Math.max(0, this.durationMs - this.elapsed);
  }
  get expired() {
    return this.remaining <= 0;
  }
}
