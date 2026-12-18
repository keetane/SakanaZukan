import type { PlayerSettings, SpotId } from '../types';
export type Effect = 'cast' | 'splash' | 'reel' | 'miss' | 'combo' | 'landing' | 'start';
const effectNames: Effect[] = ['cast', 'splash', 'reel', 'miss', 'combo', 'landing', 'start'];
const maxVoices = 32;

// Every accepted key gets its own short voice. Optional audio never blocks input.
export class GameAudio {
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private buffers = new Map<Effect, AudioBuffer>();
  private voices = new Set<AudioBufferSourceNode>();
  private fallbackVoices = new Set<HTMLAudioElement>();
  private ambient: HTMLAudioElement[] = [];
  private effects = new Map<Effect, HTMLAudioElement>();
  private settings: PlayerSettings | null = null;
  private loading = new AbortController();
  private disposed = false;

  constructor() {
    try {
      for (const name of ['waves', 'wind']) {
        const element = new Audio(`${import.meta.env.BASE_URL}assets/audio/${name}.wav`);
        element.loop = true;
        this.ambient.push(element);
      }
      for (const name of effectNames) {
        const element = new Audio(`${import.meta.env.BASE_URL}assets/audio/${name}.wav`);
        element.preload = 'auto';
        this.effects.set(name, element);
      }
    } catch {
      this.ambient = [];
      this.effects.clear();
    }
    try {
      const context = new AudioContext();
      this.context = context;
      this.gain = context.createGain();
      this.gain.gain.value = 0;
      this.gain.connect(context.destination);
      for (const name of effectNames) {
        void fetch(`${import.meta.env.BASE_URL}assets/audio/${name}.wav`, { signal: this.loading.signal })
          .then(response => { if (!response.ok) throw new Error('Sound unavailable'); return response.arrayBuffer(); })
          .then(bytes => context.decodeAudioData(bytes))
          .then(buffer => { if (!this.disposed) this.buffers.set(name, buffer); })
          .catch(() => { /* The HTML audio fallback remains available. */ });
      }
    } catch { /* Web Audio is optional. */ }
  }

  configure(settings: PlayerSettings, spot: SpotId) {
    this.settings = settings;
    this.ambient.forEach((element, i) => {
      element.volume = settings.ambientMuted ? 0 : settings.ambientVolume *
        (spot === 'diving' ? (i === 0 ? .22 : 0) : i === 0 ? .8 : spot === 'offshore' || spot === 'deep' ? .8 : .3);
      element.playbackRate = spot === 'diving' ? .65 : spot === 'deep' ? .8 : spot === 'rocks' ? 1.15 : 1;
    });
    const volume = settings.effectsMuted ? 0 : settings.effectsVolume;
    if (this.gain) this.gain.gain.value = volume;
    for (const element of [...this.effects.values(), ...this.fallbackVoices]) element.volume = volume;
  }

  private unlock() {
    try { if (this.context?.state === 'suspended') void this.context.resume().catch(() => {}); } catch { /* Optional. */ }
  }

  start() {
    if (this.disposed) return;
    this.unlock();
    if (!this.settings?.ambientMuted) for (const element of this.ambient) {
      try { void element.play().catch(() => {}); } catch { /* Optional. */ }
    }
  }

  effect(name: Effect) {
    if (this.disposed || this.settings?.effectsMuted || this.settings?.effectsVolume === 0) return;
    this.unlock();
    const context = this.context, buffer = this.buffers.get(name);
    if (context?.state === 'running' && buffer && this.gain) {
      let voice: AudioBufferSourceNode | undefined;
      try {
        if (this.voices.size >= maxVoices) {
          const oldest = this.voices.values().next().value;
          if (oldest) { this.voices.delete(oldest); oldest.stop(); oldest.disconnect(); }
        }
        voice = context.createBufferSource();
        voice.buffer = buffer;
        voice.connect(this.gain);
        const current = voice;
        voice.onended = () => { this.voices.delete(current); current.disconnect(); };
        this.voices.add(voice);
        voice.start();
        return;
      } catch {
        if (voice) { this.voices.delete(voice); try { voice.disconnect(); } catch { /* Optional. */ } }
      }
    }
    const template = this.effects.get(name);
    if (!template) return;
    let voice: HTMLAudioElement | undefined;
    try {
      if (this.fallbackVoices.size >= maxVoices) {
        const oldest = this.fallbackVoices.values().next().value;
        if (oldest) { oldest.pause(); oldest.removeAttribute('src'); this.fallbackVoices.delete(oldest); }
      }
      voice = template.cloneNode(true) as HTMLAudioElement;
      voice.volume = this.settings?.effectsVolume ?? .35;
      const current = voice;
      const clean = () => { this.fallbackVoices.delete(current); current.removeAttribute('src'); };
      voice.addEventListener('ended', clean, { once: true });
      voice.addEventListener('error', clean, { once: true });
      this.fallbackVoices.add(voice);
      void voice.play().catch(clean);
    } catch { if (voice) this.fallbackVoices.delete(voice); }
  }

  stop() {
    for (const voice of this.voices) {
      try { voice.stop(); voice.disconnect(); } catch { /* Optional. */ }
    }
    this.voices.clear();
    for (const element of [...this.ambient, ...this.effects.values(), ...this.fallbackVoices]) {
      try { element.pause(); } catch { /* Optional. */ }
    }
    for (const element of this.fallbackVoices) element.removeAttribute('src');
    this.fallbackVoices.clear();
  }

  dispose() {
    this.disposed = true;
    this.loading.abort();
    this.stop();
    try { void this.context?.close().catch(() => {}); } catch { /* Optional. */ }
    this.context = null;
    this.gain = null;
    this.buffers.clear();
    for (const element of [...this.ambient, ...this.effects.values()]) element.removeAttribute('src');
  }
}
