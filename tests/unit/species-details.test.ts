import { describe, it, expect } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fish } from '../../src/features/fishing/catch';
import { speciesDetails, speciesDetailsById, sizeBasisLabels, formatBiologicalLength, formatBiologicalMass, formatBiologicalLengthRange, formatBiologicalMassRange } from '../../src/data/speciesDetails';
import { SpeciesFacts } from '../../src/features/encyclopedia/SpeciesFacts';
import { I18nContext } from '../../src/i18n/context';
import { createI18n } from '../../src/i18n/core';

describe('independent biological reference data', () => {
  it('covers every stable species ID once, with bilingual habitat, tips and traceable HTTPS sources', () => {
    expect(speciesDetails).toHaveLength(214);
    expect(speciesDetailsById.size).toBe(fish.length);
    expect(speciesDetails.map(r => r.fishId)).toEqual(fish.map(f => f.id));
    for (const record of speciesDetails) {
      for (const language of ['ja', 'en'] as const) {
        expect(record.habitat[language].length).toBeGreaterThan(8);
        expect(record.episode[language].length).toBeGreaterThan(15);
      }
      expect(record.sources.length).toBeGreaterThan(0);
      for (const source of record.sources) {
        const url = new URL(source.url);
        expect(url.protocol).toBe('https:');
        expect(url.username + url.password).toBe('');
        expect(source.referenceIds.every(n => Number.isSafeInteger(n) && n > 0)).toBe(true);
      }
      for (const size of record.sizes) {
        expect(Number.isFinite(size.cm) && size.cm > 0).toBe(true);
        expect(sizeBasisLabels[size.basis]).toBeTruthy();
        expect(['maximum', 'reference', 'common', 'estimated']).toContain(size.kind);
        if (size.maxCm != null) expect(Number.isFinite(size.maxCm) && size.maxCm >= size.cm).toBe(true);
      }
      if (record.mass) {
        expect(record.mass.kg != null || record.mass.text?.ja).toBeTruthy();
        if (record.mass.kg != null) expect(Number.isFinite(record.mass.kg) && record.mass.kg > 0).toBe(true);
        if (record.mass.maxKg != null) expect(record.mass.maxKg).toBeGreaterThanOrEqual(record.mass.kg!);
      }
    }
  });
  it('distinguishes sourced regional angling dates, extinct animals and unverified lookalike taxa', () => {
    for(const record of speciesDetails){
      expect(record.season.summary.ja).toBeTruthy();expect(record.season.summary.en).toBeTruthy();expect(record.season.region.en).toBeTruthy();
      for(const s of record.season.sources){expect(new URL(s.url).protocol).toBe('https:');expect(record.sources.some(r=>r.url===s.url)).toBe(true);}
      if(record.season.kind==='angling')expect(record.season.sources.length).toBeGreaterThan(0);
    }
    for(const id of ['otodus-megalodon','dactylioceras-commune','helicoprion-sp'])expect(speciesDetailsById.get(id)!.season.kind).toBe('extinct');
    for(const id of ['tylosurus-crocodilus','suggrundus-meerdervoortii','platycephalus-indicus','epinephelus-areolatus'])expect(speciesDetailsById.get(id)!.season.kind).toBe('unconfirmed');
    expect(speciesDetailsById.get('hexagrammos-otakii')!.season.region.en).toContain('Kanto');
    expect(speciesDetailsById.get('oncorhynchus-tshawytscha')!.season.region.en).toContain('Alaska');
    expect(speciesDetailsById.get('sepioteuthis-lessoniana')!.season.summary.en).toContain('April–June');
    expect(speciesDetails.filter(r=>r.season.kind==='angling')).toHaveLength(94);
  });
  it('leaves unknown or suspect weights empty instead of replacing them with game estimates', () => {
    for (const id of ['hypselodoris-festiva', 'dactylioceras-commune', 'clione-limacina', 'aurelia-aurita', 'helicoprion-sp']) {
      expect(speciesDetailsById.get(id)!.mass).toBeNull();
      expect(fish.find(f => f.id === id)!.weightKg[1]).toBeGreaterThan(0);
    }
    expect(speciesDetailsById.get('haliotis-gigantea')!.sizes[0].basis).toBe('SHL');
    expect(speciesDetailsById.get('dosidicus-gigas')!.sizes[0].basis).toBe('ML');
    expect(speciesDetailsById.get('balaenoptera-physalus')!.mass!.text!.en).toContain('not converted');
  });
  it('uses the Japanese wrasse and sardine sources rather than mixing worldwide taxonomic groupings', () => {
    for (const id of ['sardinops-melanostictus', 'halichoeres-tenuispinis']) {
      const record = speciesDetailsById.get(id)!;
      expect(record.sources.every(s => s.name !== 'FishBase')).toBe(true);
      expect(record.sources[0].name).not.toBe('FishBase');
      if (id === 'halichoeres-tenuispinis') expect(record.mass).toBeNull();
      else expect(record.mass).toMatchObject({ kg: .072, kind: 'reference' });
    }
  });
  it('keeps measurement bases and units readable without zero-valued missing records', () => {
    expect(formatBiologicalLength(50, 'ja')).toBe('50 cm');
    expect(formatBiologicalLength(3350, 'en')).toBe('33.5 m');
    expect(formatBiologicalMass(.045, 'en')).toBe('45 g');
    expect(formatBiologicalMass(36300, 'ja')).toBe('36.3 t');
  });
  it('formats ranges using a consistent unit and preserves sample/estimate distinctions', () => {
    expect(formatBiologicalLengthRange(91.44, 121.92, 'en')).toBe('91.44–121.92 cm');
    expect(formatBiologicalMassRange(680, 1800, 'en')).toBe('680–1,800 kg');
    expect(formatBiologicalMassRange(.4, 2.2, 'ja')).toBe('400–2,200 g');
    expect(speciesDetails.every(r => r.sizes.length > 0)).toBe(true);
    expect(speciesDetailsById.get('otodus-megalodon')!.mass).toMatchObject({kg: 61560, kind: 'estimated'});
    expect(speciesDetailsById.get('pandalus-nipponensis')!.sizes[0]).toMatchObject({cm: 2.6, maxCm: 4.02, basis: 'CL'});
    expect(speciesDetailsById.get('mola-mola')!.mass).toMatchObject({kg: 1300, kind: 'published'});
    expect(speciesDetailsById.get('saxidomus-purpurata')!.mass).toBeNull(); // Empty-shell mass is not live mass.
    expect(speciesDetails.filter(r => r.mass == null).every(r => r.massUnconfirmed?.ja && r.massUnconfirmed?.en)).toBe(true);
  });
  it.each(['ja', 'en'] as const)('renders all species and measurement caveats in %s without mutating game data', language => {
    const before = JSON.stringify(fish), i18n = createI18n(language);
    for (const creature of fish) {
      const html = renderToStaticMarkup(h(I18nContext.Provider, { value: i18n }, h(SpeciesFacts, { fish: creature })));
      expect(html).toContain(`data-fish-id="${creature.id}"`);
      for (const label of ['大きさ', '体重', '釣れる時期', '生息地', '特徴', '豆知識・観察のヒント', '生態情報の出典']) expect(html).toContain(i18n.t(label).replaceAll('&', '&amp;'));
      expect(html).not.toContain('https://'); // Sources stay in the requested popup.
      expect(html).not.toContain('<strong>0 kg</strong>');
      if (language === 'en') expect(html).not.toMatch(/[ぁ-んァ-ヶ一-龥]/);
    }
    expect(JSON.stringify(fish)).toBe(before);
  });
});
