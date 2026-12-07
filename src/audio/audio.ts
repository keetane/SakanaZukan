import type { PlayerSettings, SpotId } from "../types";
type Effect = "cast" | "splash" | "reel" | "miss" | "combo" | "landing";
// Optional sound must never block keyboard input, including autoplay/decoder failures.
export class GameAudio {
  private context: AudioContext | null = null;
  private gear: AudioBufferSourceNode | null = null;
  private gearGain: GainNode | null = null;
  private gearFilter: BiquadFilterNode | null = null;
  private ambient: HTMLAudioElement[] = [];
  private effects = new Map<Effect, HTMLAudioElement>();
  private lastEffect = 0;
  private settings: PlayerSettings | null = null;
  constructor() {
    try {
      for (const name of ["waves", "wind"]) {
        const a = new Audio(
          `${import.meta.env.BASE_URL}assets/audio/${name}.wav`,
        );
        a.loop = true;
        this.ambient.push(a);
      }
      for (const name of [
        "cast",
        "splash",
        "reel",
        "miss",
        "combo",
        "landing",
      ] as Effect[])
        this.effects.set(
          name,
          new Audio(`${import.meta.env.BASE_URL}assets/audio/${name}.wav`),
        );
    } catch {
      this.ambient = [];
      this.effects.clear();
    }
  }
  configure(settings: PlayerSettings, spot: SpotId) {
    this.settings = settings;
    this.ambient.forEach((a, i) => {
      a.volume = settings.ambientMuted
        ? 0
        : settings.ambientVolume *
          (spot === "diving" ? (i===0?.22:0) : i === 0 ? 0.8 : spot === "offshore" || spot === "deep" ? 0.8 : 0.3);
      a.playbackRate = spot === "diving" ? .65 : spot === "deep" ? 0.8 : spot === "rocks" ? 1.15 : 1;
    });
    for (const a of this.effects.values())
      a.volume = settings.effectsMuted ? 0 : settings.effectsVolume;
  }
  start() {
    if (!this.settings?.ambientMuted)
      for (const a of this.ambient)
        try {
          void a.play().catch(() => {});
        } catch {
          /* Sound is optional. */
        }
  }
  reelActivity(reverse = false) {
    if (this.settings?.effectsMuted) return;
    try {
      if (!this.context) {
        const context = new AudioContext(); this.context = context;
        const buffer = context.createBuffer(1, Math.round(context.sampleRate * .25), context.sampleRate), samples = buffer.getChannelData(0);
        let seed = 4371;
        for (let i=0;i<samples.length;i++) { seed=(Math.imul(seed,1664525)+1013904223)>>>0; const tooth=(i/context.sampleRate)%.018; samples[i]=(seed/4294967296-.5)*Math.exp(-tooth*900)*.6; }
        this.gear=context.createBufferSource();this.gear.buffer=buffer;this.gear.loop=true;
        this.gearFilter=context.createBiquadFilter();this.gearFilter.type="bandpass";this.gearFilter.frequency.value=1800;this.gearFilter.Q.value=.6;
        this.gearGain=context.createGain();this.gearGain.gain.value=0;
        this.gear.connect(this.gearFilter).connect(this.gearGain).connect(context.destination);this.gear.start();
      }
      const context=this.context,now=context.currentTime;
      void context.resume().catch(()=>{});
      this.gearFilter!.frequency.setTargetAtTime(reverse?700:1800,now,.01);
      this.gear!.playbackRate.setTargetAtTime(reverse?.65:1.1,now,.01);
      const gain=this.gearGain!.gain;gain.cancelScheduledValues(now);gain.setTargetAtTime((this.settings?.effectsVolume??0)*.11,now,.006);gain.setTargetAtTime(0,now+.045,.06);
    } catch { /* Optional audio never blocks an accepted key. */ }
  }
  effect(name: Effect) {
    if (this.settings?.effectsMuted) return;
    if (name === "reel") { this.reelActivity(); return; }
    const now = performance.now();
    if (name === "miss" && now - this.lastEffect < 65)
      return;
    this.lastEffect = now;
    const a = this.effects.get(name);
    if (a)
      try {
        a.currentTime = 0;
        void a.play().catch(() => {});
      } catch {
        /* Decoder/seek errors must never interrupt typing. */
      }
  }
  stop() {
    try { if(this.context && this.gearGain){this.gearGain.gain.cancelScheduledValues(this.context.currentTime);this.gearGain.gain.setValueAtTime(0,this.context.currentTime);} } catch { /* Optional audio. */ }
    for (const a of [...this.ambient, ...this.effects.values()])
      try {
        a.pause();
      } catch {
        /* Optional audio. */
      }
  }
  dispose() {
    this.stop();
    try { this.gear?.stop(); void this.context?.close().catch(()=>{}); } catch { /* Optional audio. */ }
    this.gear=null;this.context=null;
    for (const a of [...this.ambient, ...this.effects.values()])
      a.removeAttribute("src");
  }
}
