import { describe, it, expect } from 'vitest';
import { fish, candidates, drawCatch } from '../../src/features/fishing/catch';
import { artworks } from '../../src/features/credits/assets';
import { emptySave, newProfile, validateSave, LocalRepository } from '../../src/storage/repository';
import baseline from '../../docs/source-assets/expansion-200-baseline.json';
import taxonomy from '../../docs/taxonomy-verification.json';
import descriptions from '../../src/i18n/fish.en.json';
import type { PlaySession } from '../../src/types';
const oldIds = new Set(baseline.fish.map(f => f.id));
const added = fish.slice(0,200).filter(f => !oldIds.has(f.id));
// Intentional, source-documented editorial changes; historic gameplay remains exact.
const reviewedBaseline = <T extends {id:string;ecologyStatus:string;acceptedScientificName?:string;ecologySources:string[];taxonomySource?:string;taxonomyStatus?:string}>(rows:T[]) => rows.map(f => ({...f, ecologyStatus:'reference-reviewed', ...(f.id==='halichoeres-tenuispinis'?{acceptedScientificName:'Hemiulis bleekeri',taxonomySource:'https://www.museum.kagoshima-u.ac.jp/ichthy/INHFJ_2026_069_060.pdf',taxonomyStatus:'primary-reference',ecologySources:[...f.ecologySources,'https://www.museum.kagoshima-u.ac.jp/ichthy/INHFJ_2026_069_060.pdf']}:{})}));
describe('offshore/deep expansion and old saves', () => {
  it('preserves all original species, image credits, taxonomy and descriptions exactly', () => {
    expect(fish.filter(f => oldIds.has(f.id)).map(f=>({...f,spotIds:f.spotIds.filter(id=>id!=="diving")}))).toEqual(reviewedBaseline(baseline.fish));
    expect(artworks.filter(a => oldIds.has(a.fishId))).toEqual(baseline.credits.artworks);
    expect(taxonomy.records.filter(r => oldIds.has(r.id))).toEqual(baseline.taxonomy.records);
    for (const [id, text] of Object.entries(baseline.descriptions)) expect(descriptions[id as keyof typeof descriptions]).toBe(text);
  });
  it('adds 100 distinct taxa and places each only in the requested areas', () => {
    expect(added).toHaveLength(100);
    expect(new Set(fish.map(f => f.acceptedScientificName)).size).toBe(214);
    for (const f of added) {
      expect(f.spotIds.every(spot => spot === 'offshore' || spot === 'deep' || spot === 'diving')).toBe(true);
      expect(f.spotIds.some(spot => candidates(spot, 5).some(c => c.id === f.id))).toBe(true);
      expect(artworks.find(a => a.fishId === f.id)?.mediaType).toBe('photo');
    }
    expect(added.find(f => f.id === 'balaenoptera-musculus')?.category).toBe('哺乳類');
    for (const id of ['salmo-salar', 'thunnus-maccoyii', 'conger-myriaster', 'pandalus-eous', 'mizuhopecten-yessoensis', 'mesocentrotus-nudus']) expect(added.some(f => f.id === id)).toBe(true);
  });
  it('leaves the existing coastal catch pools unchanged', () => {
    for (const spot of ['pier', 'beach', 'rocks'] as const) for (const rank of [1, 2, 3, 4, 5] as const) {
      expect(candidates(spot, rank).filter(f=>oldIds.has(f.id)).map(f=>({...f,spotIds:f.spotIds.filter(id=>id!=="diving")}))).toEqual(reviewedBaseline(baseline.fish.filter(f => f.id !== 'starfish' && f.spotIds.includes(spot) && f.minRank <= rank)));
    }
  });
  it('draws new catches through the existing weighted game path', () => {
    for (const spot of ['offshore', 'deep'] as const) {
      const found = new Set<string>();
      for (let i = 0; i < 2000; i++) found.add(drawCatch({correct:10000, incorrect:0, points:10000},30,'JP1',spot,() => (i + .5) / 2000).catch.fishId);
      for (const f of added.filter(f => f.spotIds.includes(spot))) expect(found.has(f.id), f.id).toBe(true);
    }
  });
  it('round-trips old and new catches without migrating the save schema and rejects unknown fish', async () => {
    const profile = newProfile('Expansion test', 'whale');
    const session = (id: string, fishId: string): PlaySession => ({id,endedAt:'2026-12-06T00:00:00.000Z',localDate:'2026-12-06',spotId:'offshore',levelId:'JP1',durationSeconds:30,mode:'normal',accuracy:100,cpm:2,normalizedScore:2,correct:1,incorrect:0,maxCombo:1,points:1,catchRank:1,catch:{fishId,lengthCm:25,weightKg:.5},keyStats:{a:{correct:1,incorrect:0}}});
    profile.sessions = [session('old', 'trachurus-japonicus'), session('new', 'salmo-salar')];
    const save = {...emptySave(),activeProfileId:profile.id,profiles:[profile]};
    expect(validateSave(save)).toBe(true);
    const map = new Map<string,string>();
    const repo = new LocalRepository({getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v);},removeItem:k=>{map.delete(k);}});
    const saved = await repo.save(save,0);expect(repo.load()).toEqual(saved);expect(saved.schemaVersion).toBe(1);
    const invalid = structuredClone(saved);invalid.profiles[0].sessions[1].catch.fishId = 'unknown-unlicensed-fish';expect(validateSave(invalid)).toBe(false);expect(repo.load()).toEqual(saved);
  });
});
