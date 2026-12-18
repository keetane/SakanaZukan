import { describe, it, expect } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fish, candidates, drawCatch, catchRank } from '../../src/features/fishing/catch';
import { creatureInfo, matchesCreatureSearch } from '../../src/features/encyclopedia/creatureInfo';
import { RarityBadge } from '../../src/features/encyclopedia/RarityBadge';
import { ArtworkComparison } from '../../src/features/credits/ArtworkComparison';
import { emptySave, newProfile, validateSave } from '../../src/storage/repository';
import { encyclopediaPixelFrame } from '../../src/data/encyclopediaPixelSprites';
describe('214-species collection expansion', () => {
 it('adds eleven stable IDs, retaining exactly five rarity-six creatures and rank-five performance', () => {
  expect(fish).toHaveLength(214);
  expect(fish.filter(f=>f.rarity===6).map(f=>f.id).sort()).toEqual(['architeuthis-dux','dactylioceras-commune','helicoprion-sp','latimeria-chalumnae','otodus-megalodon']);
  expect(catchRank('JP1',100000)).toBe(5);
  for(const f of fish.slice(200)) {
   expect(f.taxonomyStatus).toBe('primary-reference');expect(f.taxonomySource).toMatch(/^https:\/\//);
   expect(creatureInfo(f.id)?.episode.en).toBeTruthy();
   expect(f.spotIds.some(s=>candidates(s,5).includes(f))).toBe(true);
   const frame=encyclopediaPixelFrame(f.id);expect(frame.generated).toBe(true);expect(frame.viewport).toEqual([0,0,frame.width,frame.height]);
  }
 });
 it('finds Japanese scripts, case-insensitive scientific names and literal search characters',()=>{
  const mola=fish.find(f=>f.id==='mola-mola')!;
  for(const query of ['まんぼう','ﾏﾝﾎﾞｳ','ＭＯＬＡ',' mola  mola '])expect(matchesCreatureSearch(mola,query)).toBe(true);
  expect(matchesCreatureSearch(mola,'[.*')).toBe(false);
 });
 it('shows six red stars and skulls without negative repeats or misleading extinct photographs',()=>{
  const ancient=fish.find(f=>f.id==='otodus-megalodon')!,octopus=fish.find(f=>f.id==='hapalochlaena-lunulata')!;
  const red=renderToStaticMarkup(h(RarityBadge,{fish:ancient})),danger=renderToStaticMarkup(h(RarityBadge,{fish:octopus}));
  expect(red).toContain('rarity-six');expect(red).toContain('★★★★★★');expect(red).not.toContain('☠');
  expect(danger).toContain('☠☠☠☠☠');expect(danger).not.toContain('★');
  const comparison=renderToStaticMarkup(h(ArtworkComparison,{fish:ancient}));expect(comparison).toContain('化石写真');expect(comparison).toContain('復元イラスト');expect(comparison).not.toContain('表示倍率');
 });
 it('draws rarity-six through the normal weighted path and accepts the result in existing save schema',()=>{
  const target=fish.find(f=>f.id==='otodus-megalodon')!;
  const result=drawCatch({correct:10000,incorrect:0,points:10000},30,'JP1','offshore',()=>.5,fish.filter(f=>f.id!==target.id).map(f=>f.id));
  expect(result.catch.fishId).toBe(target.id);expect(result.catchRank).toBe(5);
  const p=newProfile('Expansion test','fish');p.sessions=[{id:'new-catch',endedAt:'2026-12-13T00:00:00Z',localDate:'2026-12-13',spotId:'offshore',levelId:'JP1',durationSeconds:30,mode:'normal',correct:10000,incorrect:0,maxCombo:10000,points:10000,accuracy:100,cpm:20000,normalizedScore:20000,keyStats:{},...result}];
  expect(validateSave({...emptySave(),activeProfileId:p.id,profiles:[p]})).toBe(true);
 });
});
