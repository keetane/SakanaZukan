import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { candidates, drawCatch, fish } from '../../src/features/fishing/catch';
import { creatureInfo, matchesCreatureSearch } from '../../src/features/encyclopedia/creatureInfo';
import { speciesDetailsById } from '../../src/data/speciesDetails';
import { ArtworkComparison } from '../../src/features/credits/ArtworkComparison';
import { emptySave, newProfile, validateSave } from '../../src/storage/repository';

const id = 'helicoprion-sp';
describe('Helicoprion addition', () => {
  it('adds a genus-level extinct creature with aliases and separate reference information', () => {
    const f = fish.find(f => f.id === id)!;
    expect(f).toMatchObject({ name: 'ヘリコプリオン', scientificName: 'Helicoprion sp.', rarity: 6, minRank: 5, category: '魚類' });
    expect(creatureInfo(id)?.extinct).toBe(true);
    for (const query of ['へりこぷりおん', 'ﾍﾘｺﾌﾟﾘｵﾝ', 'HELICOPRION', '渦巻きザメ']) expect(matchesCreatureSearch(f, query)).toBe(true);
    expect(speciesDetailsById.get(id)!.sizes[0]).toMatchObject({ cm: 762, kind: 'estimated' });
    expect(speciesDetailsById.get(id)!.mass).toBeNull();
    expect(speciesDetailsById.get(id)!.episode.ja).toContain('復元');
  });
  it.each(['offshore', 'deep'] as const)('can be caught at rank five in %s and saved in the existing schema', spotId => {
    const f = fish.find(f => f.id === id)!;
    expect(candidates(spotId, 4)).not.toContain(f);
    expect(candidates(spotId, 5)).toContain(f);
    const draw = drawCatch({ correct: 10000, incorrect: 0, points: 10000 }, 30, 'JP1', spotId, () => .5, fish.filter(f => f.id !== id).map(f => f.id));
    expect(draw.catch.fishId).toBe(id); expect(draw.catchRank).toBe(5);
    const profile = newProfile('Fossil test', 'fish');
    profile.sessions = [{ id: 'helicoprion-catch', endedAt: '2026-12-13T00:00:00Z', localDate: '2026-12-13', spotId, levelId: 'JP1', durationSeconds: 30, mode: 'normal', correct: 10000, incorrect: 0, maxCombo: 10000, points: 10000, accuracy: 100, cpm: 20000, normalizedScore: 20000, keyStats: {}, ...draw }];
    expect(validateSave({ ...emptySave(), activeProfileId: profile.id, profiles: [profile] })).toBe(true);
  });
  it('labels the reference as a fossil photograph beside the reconstructed pixel art', () => {
    const html = renderToStaticMarkup(h(ArtworkComparison, { fish: fish.find(f => f.id === id)! }));
    expect(html).toContain('化石写真'); expect(html).toContain('復元イラスト');
    expect(html).toContain('214_helicoprion.png'); expect(html).toContain('helicoprion-sp.jpg');
  });
});
