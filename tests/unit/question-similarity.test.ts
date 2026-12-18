import { describe, expect, it } from 'vitest';
import { QuestionDeck, questions } from '../../src/features/typing/questions';
import { questionFeatures, questionSimilarity } from '../../src/features/typing/questionSimilarity';
import { createRandomStream } from '../../src/utils/random';
import type { LevelId, Question } from '../../src/types';

function example(reading: string, levelId: LevelId = 'EN1'): Question {
  return { id: reading, display: reading, reading, levelId, inputType: levelId.startsWith('EN') ? 'literal' : 'romaji' };
}
describe('content similarity without template tags', () => {
  it('recognizes related words even when their spelling differs', () => {
    expect(questionSimilarity(example('cat'), example('dog'))).toBeGreaterThan(questionSimilarity(example('cat'), example('window')));
    expect(questionSimilarity(example('ねこ', 'JP3'), example('いぬ', 'JP3'))).toBeGreaterThan(questionSimilarity(example('ねこ', 'JP3'), example('まど', 'JP3')));
    expect(questionSimilarity(example('fish'), example('fishing', 'EN2'))).toBeGreaterThan(.75);
    expect(questionSimilarity(example('star'), example('start'))).toBeGreaterThan(.75);
  });
  it('recognizes repeated sentence structures without any metadata', () => {
    const a = example('The red boat is waiting near the shore.', 'EN3');
    const b = example('The blue boat is waiting near the shore.', 'EN3');
    expect(questionSimilarity(a, b)).toBeGreaterThan(.75);
    expect(questionSimilarity(a, example('Please fold this paper in half.', 'EN3'))).toBeLessThan(.5);
    expect(questionSimilarity(example('あおいうみでいるかがゆっくりすすむ', 'JP7'), example('ひろいうみでくじらがゆっくりすすむ', 'JP7'))).toBeGreaterThan(.75);
  });
  it('compares wording case-insensitively without changing the actual input', () => {
    const a = example('Fish!'), b = example('fish');
    expect(questionSimilarity(a, b)).toBe(1);
    expect(a.reading).toBe('Fish!'); expect(b.reading).toBe('fish');
  });
});

describe('varied question order', () => {
  const levels: LevelId[] = ['JP1','JP2','JP3','JP4','JP5','JP6','JP7','JP8','EN1','EN2','EN3','EN4','EN5','EN6'];
  it.each(levels)('keeps complete cycles and the last eight questions distinct at %s', level => {
    const size = questions.filter(q => q.levelId === level).length;
    for (const seed of [5, 29, 2026]) {
      const deck = new QuestionDeck(level, 'normal', {}, createRandomStream(seed));
      let recent: string[] = [];
      for (let cycle = 0; cycle < 3; cycle++) {
        const seen = new Set<string>();
        for (let i = 0; i < size; i++) {
          const q = deck.next();
          expect(recent, `${level} seed ${seed}`).not.toContain(q.id);
          expect(seen.has(q.id)).toBe(false); seen.add(q.id);
          recent = [q.id, ...recent].slice(0, 8);
        }
        expect(seen.size).toBe(size);
      }
    }
  });
  it.each(['JP3','JP4','JP5','EN1','EN2','EN4'] as const)('spreads close spellings and known word topics at %s', level => {
    for (const seed of [5, 29, 2026]) {
      const deck = new QuestionDeck(level, 'normal', {}, createRandomStream(seed));
      const run = Array.from({ length: 24 }, () => deck.next());
      for (let i = 1; i < run.length; i++) {
        expect(questionSimilarity(run[i], run[i - 1]), `${run[i - 1].reading} -> ${run[i].reading}`).toBeLessThan(.8);
        const topic = questionFeatures(run[i]).topic;
        if (topic) expect(topic, `${run[i - 1].reading} -> ${run[i].reading}`).not.toBe(questionFeatures(run[i - 1]).topic);
      }
    }
  });
  it('preserves weakness weights across a complete cycle', () => {
    const level = 'EN1', base = questions.filter(q => q.levelId === level);
    const weights = base.map(q => q.reading.includes('a') ? 3 : 1);
    const deck = new QuestionDeck(level, 'weakness', { a: { correct: 1, incorrect: 9 } }, createRandomStream(29));
    const counts = new Map<string, number>();
    for (let i = 0; i < weights.reduce((a,b) => a+b, 0); i++) { const q = deck.next(); counts.set(q.id, (counts.get(q.id) ?? 0) + 1); }
    for (let i = 0; i < base.length; i++) expect(counts.get(base[i].id), base[i].id).toBe(weights[i]);
  });
});
