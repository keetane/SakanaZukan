import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import {I18nContext} from '../../src/i18n/context';
import {createI18n} from '../../src/i18n/core';
import {Encyclopedia} from '../../src/features/encyclopedia/Encyclopedia';
import {newProfile} from '../../src/storage/repository';
import {fish} from '../../src/features/fishing/catch';
import type {Language,PlaySession} from '../../src/types';
describe('complete collection with discovery-gated artwork',()=>{
 it.each(['ja','en'] as Language[])('lists all species without revealing uncaught artwork in %s',language=>{
  const profile=newProfile('Collection fixture','fish'),before=JSON.stringify(profile);
  const html=renderToStaticMarkup(h(I18nContext.Provider,{value:createI18n(language)},h(Encyclopedia,{profile})));
  expect(html.match(/class="fish-card /g)).toHaveLength(fish.length);
  expect(html.match(/data-testid="locked-fish-image"/g)).toHaveLength(fish.length);
  expect(html).not.toContain('data-testid="pixel-fish-artwork"');
  expect(html.match(/disabled=""/g)).toHaveLength(fish.length);
  expect(JSON.stringify(profile)).toBe(before);
 });
 it('opens only recorded artwork while retaining all other slots and the original save',()=>{
  const profile=newProfile('One catch','fish');
  const session:PlaySession={id:'fixture',endedAt:'2026-12-14T00:00:00Z',localDate:'2026-12-14',spotId:'pier',levelId:'JP1',durationSeconds:30,mode:'normal',correct:1,incorrect:0,points:1,accuracy:100,cpm:2,normalizedScore:2,maxCombo:1,keyStats:{a:{correct:1,incorrect:0}},catchRank:1,catch:{fishId:'starfish',lengthCm:25,weightKg:.5}};
  profile.sessions=[session];const before=JSON.stringify(profile);
  const html=renderToStaticMarkup(h(I18nContext.Provider,{value:createI18n('ja')},h(Encyclopedia,{profile})));
  expect(html.match(/class="fish-card /g)).toHaveLength(fish.length);
  expect(html.match(/data-testid="locked-fish-image"/g)).toHaveLength(fish.length-1);
  expect(html.match(/data-testid="pixel-fish-artwork"/g)).toHaveLength(1);
  expect(html).toContain('data-fish-id="starfish"');
  expect(html).not.toContain('data-fish-id="otodus-megalodon"');
  expect(JSON.stringify(profile)).toBe(before);
 });
});
