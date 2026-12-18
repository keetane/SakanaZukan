import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameAudio } from '../../src/audio/audio';
import settings from '../../src/data/settings.json';
import type { PlayerSettings } from '../../src/types';

const tags: Record<string, number> = { reel: 1, miss: 2, start: 3, cast: 4, splash: 5, combo: 6, landing: 7 };
const sources: { buffer: { tag: number } | null; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn>; onended: (() => void) | null }[] = [];
const mediaPlays: string[] = [];
const gains: { value: number }[] = [];
const instances: GameAudio[] = [];
class FakeMedia {
  loop = false; volume = 1; playbackRate = 1; preload = '';
  constructor(readonly src: string) {}
  play() { mediaPlays.push(this.src); return Promise.resolve(); }
  pause = vi.fn();
  cloneNode() { return new FakeMedia(this.src); }
  addEventListener() {}
  removeAttribute() {}
}
class FakeContext {
  state = 'running'; destination = {};
  createGain() { const gain = { value: 0 }; gains.push(gain); return { gain, connect: vi.fn() }; }
  createBufferSource() {
    const source = { buffer: null as { tag: number } | null, connect: vi.fn(), start: vi.fn(), stop: vi.fn(), disconnect: vi.fn(), onended: null as (() => void) | null };
    sources.push(source); return source;
  }
  decodeAudioData(bytes: ArrayBuffer) { return Promise.resolve({ tag: new Uint8Array(bytes)[0] }); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  close() { return Promise.resolve(); }
}
async function ready(overrides: Partial<PlayerSettings> = {}) {
  const audio = new GameAudio(); instances.push(audio);
  audio.configure({ ...settings.defaultSettings, ...overrides } as PlayerSettings, 'offshore');
  for (let i = 0; i < 12; i++) await Promise.resolve();
  return audio;
}
beforeEach(() => {
  sources.length = mediaPlays.length = gains.length = 0;
  vi.stubGlobal('Audio', FakeMedia); vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array([tags[url.split('/').at(-1)!.replace('.wav', '')]]).buffer) })));
});
afterEach(() => { instances.splice(0).forEach(audio => audio.dispose()); vi.unstubAllGlobals(); });
describe('independent key sounds and the start horn', () => {
  it('plays a separate reel voice for every rapid correct key and a different voice for every error', async () => {
    const audio = await ready();
    for (let i = 0; i < 12; i++) audio.effect('reel');
    for (let i = 0; i < 4; i++) audio.effect('miss');
    audio.effect('start');
    expect(sources.map(s => s.buffer?.tag)).toEqual([...Array(12).fill(1), ...Array(4).fill(2), 3]);
    expect(sources.every(s => s.start.mock.calls.length === 1)).toBe(true);
    expect(sources.every(s => s.stop.mock.calls.length === 0)).toBe(true);
  });
  it('honors muted and zero-volume effects while keeping the sound objects reusable', async () => {
    const muted = await ready({ effectsMuted: true }); muted.effect('start'); muted.effect('reel'); muted.effect('miss');
    const silent = await ready({ effectsVolume: 0 }); silent.effect('reel');
    expect(sources).toHaveLength(0); expect(mediaPlays).toHaveLength(0); expect(gains.every(g => g.value === 0)).toBe(true);
    muted.configure({ ...settings.defaultSettings, effectsVolume: .5 } as PlayerSettings, 'offshore'); muted.effect('reel');
    expect(sources).toHaveLength(1); expect(gains[0].value).toBe(.5);
  });
  it('bounds overlapping voices and stops active sounds on pause/disposal', async () => {
    const audio = await ready(); for (let i = 0; i < 40; i++) audio.effect('reel');
    expect(sources.filter(s => s.stop.mock.calls.length === 0)).toHaveLength(32);
    audio.stop(); expect(sources.every(s => s.stop.mock.calls.length > 0)).toBe(true);
    audio.dispose(); audio.effect('start'); expect(sources).toHaveLength(40);
  });
  it('uses separate HTML voices if Web Audio is unavailable, without throttling repeated errors', async () => {
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('Unavailable'); } });
    const audio = await ready(); audio.effect('reel'); audio.effect('miss'); audio.effect('miss');
    expect(mediaPlays.map(p => p.split('/').at(-1))).toEqual(['reel.wav', 'miss.wav', 'miss.wav']);
  });
  it('does not throw when both audio APIs fail', async () => {
    vi.stubGlobal('Audio', class { constructor() { throw new Error('Unavailable'); } });
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('Unavailable'); } });
    const audio = await ready(); expect(() => { audio.start(); audio.effect('start'); audio.effect('reel'); audio.effect('miss'); audio.stop(); audio.dispose(); }).not.toThrow();
  });
});
