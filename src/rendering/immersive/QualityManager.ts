import config from "../../data/rendering.json";
export type Quality = "auto" | "high" | "standard" | "light";
export type ResolvedQuality = Exclude<Quality, "auto">;
export const isQuality = (value: unknown): value is Quality => ["auto", "high", "standard", "light"].includes(value as string);
export function resolveQuality(quality: Quality, pixelRatio = 1, cores = 4): ResolvedQuality {
  return quality !== "auto" ? quality : cores <= 4 || pixelRatio >= 3 ? "light" : "standard";
}
export const qualityPreset = (quality: ResolvedQuality) => config.presets[quality];
export class FrameMetrics {
  private frames: number[] = [];
  add(ms: number) { if (ms > 0 && ms < 500) { this.frames.push(ms); if (this.frames.length > 240) this.frames.shift(); } }
  summary() {
    const times = [...this.frames].sort((a,b) => a-b);
    return { samples: times.length, fps: times.length ? 1000 / (times.reduce((a,b) => a+b,0) / times.length) : 0, frameP95: times[Math.min(times.length-1, Math.floor(times.length*.95))] ?? 0 };
  }
}
