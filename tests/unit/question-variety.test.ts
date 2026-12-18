import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { QuestionDeck, questions } from '../../src/features/typing/questions';
import { createRandomStream } from '../../src/utils/random';
import type { LevelId } from '../../src/types';

const sentenceLevels: LevelId[] = ['JP6', 'JP7', 'JP8', 'EN3', 'EN5', 'EN6'];
describe('varied practice content', () => {
  it('offers substantial original sentence pools and complete metadata', () => {
    expect(questions.length).toBeGreaterThan(1100);
    for (const level of sentenceLevels) {
      const pool = questions.filter(q => q.levelId === level);
      const added = pool.filter(q => q.id.includes('-variety-'));
      expect(added.length, level).toBeGreaterThanOrEqual(60);
      expect(new Set(added.map(q => q.reading)).size, level).toBe(added.length);
      expect(new Set(added.map(q => q.topic)).size, level).toBeGreaterThanOrEqual(8);
      for (const q of added) expect(q.reading.trim(), q.id).toBe(q.reading);
    }
  });
  it.each(sentenceLevels)('separates repeated templates across full cycles at %s', level => {
    const count = questions.filter(q => q.levelId === level).length;
    for (const seed of [1, 7, 19, 42, 2026]) {
      const deck = new QuestionDeck(level, 'normal', {}, createRandomStream(seed));
      let previousId = '', previousFamily = '';
      for (let cycle = 0; cycle < 3; cycle++) {
        const seen = new Set<string>();
        for (let i = 0; i < count; i++) {
          const q = deck.next(), family = q.variationGroup ?? q.id;
          expect(q.id, `${level} seed ${seed}`).not.toBe(previousId);
          expect(family, `${level} seed ${seed}`).not.toBe(previousFamily);
          expect(seen.has(q.id)).toBe(false);
          seen.add(q.id); previousId = q.id; previousFamily = family;
        }
        expect(seen.size).toBe(count);
      }
    }
  });
  it('keeps the intended weakness weights while spreading duplicates', () => {
    const base = questions.filter(q => q.levelId === 'JP1');
    const deck = new QuestionDeck('JP1', 'weakness', { a: { correct: 1, incorrect: 9 } }, createRandomStream(9));
    const draw = Array.from({ length: base.length + 2 }, () => deck.next());
    expect(draw.filter(q => q.reading === 'a')).toHaveLength(3);
    expect(new Set(draw.map(q => q.id)).size).toBe(base.length);
    for (let i = 1; i < draw.length; i++) expect(draw[i].id).not.toBe(draw[i - 1].id);
  });
});

describe('requested mechanical sound assignment', () => {
  it('uses the previous correct-key waveform unchanged for errors', () => {
    const miss = readFileSync('public/assets/audio/miss.wav');
    expect(createHash('sha256').update(miss).digest('hex')).toBe('8afa53167d450d3cec012ad0bd9203e3234f2285e1177173bbe434674be3b787');
    expect(readFileSync('public/assets/audio/reel.wav').equals(miss)).toBe(false);
  });
  it('ships an unclipped brief ratchet with separate clicks and quiet gaps', () => {
    const wav = readFileSync('public/assets/audio/reel.wav');
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
    expect(wav.readUInt16LE(20)).toBe(1);
    expect(wav.readUInt16LE(22)).toBe(1);
    expect(wav.readUInt16LE(34)).toBe(16);
    const rate = wav.readUInt32LE(24), samples = Array.from({ length: wav.readUInt32LE(40) / 2 }, (_, i) => wav.readInt16LE(44 + 2 * i) / 32768);
    expect(samples.length / rate).toBeGreaterThan(.06);
    expect(samples.length / rate).toBeLessThan(.15);
    expect(Math.max(...samples.map(Math.abs))).toBeLessThan(.98);
    const windows = Array.from({ length: Math.floor(samples.length / (rate * .002)) }, (_, i) => {
      const part = samples.slice(Math.floor(i * rate * .002), Math.floor((i + 1) * rate * .002));
      return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length) > .025;
    });
    const clicks = windows.filter((active, i) => active && !windows[i - 1]).length;
    expect(clicks).toBeGreaterThanOrEqual(3);
    expect(windows.filter(active => !active).length).toBeGreaterThan(windows.length / 2);
  });
});
