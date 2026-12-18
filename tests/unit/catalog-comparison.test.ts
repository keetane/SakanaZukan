import {createElement as h} from 'react';
import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {I18nContext} from '../../src/i18n/context';
import {createI18n} from '../../src/i18n/core';
import {IllustrationPreview} from '../../src/features/encyclopedia/IllustrationPreview';
import {creatureInfo} from '../../src/features/encyclopedia/creatureInfo';
import {ArtworkZoomDialog} from '../../src/features/credits/ArtworkDialogs';
import {fish,fishById} from '../../src/features/fishing/catch';
import {artworkByFishId} from '../../src/features/credits/assets';
import type {Language} from '../../src/types';
const escaped=(value:string)=>renderToStaticMarkup(h('span',null,value)).slice(6,-7);
describe('read-only species catalog and comparison',()=>{
 it.each(['ja','en'] as Language[])('shows all actual names and rarities without card credits in %s',language=>{
  const i18n=createI18n(language),before=JSON.stringify(fish);
  const html=renderToStaticMarkup(h(I18nContext.Provider,{value:i18n},h(IllustrationPreview)));
  expect(html.match(/<article /g)).toHaveLength(214);expect(html.match(/class="rarity(?: [^"]*)?"/g)).toHaveLength(214);
  for(const f of fish){expect(html).toContain(`aria-label="${escaped(i18n.fishName(f))}"`);expect(html).toContain(escaped(i18n.t(creatureInfo(f.id)?.danger?'危険生物・レアリティ {v0} / 6':'レアリティ {v0} / 6',{v0:f.rarity})));}
  expect(html).not.toMatch(/<details|artwork-credit|画像素材|Image asset/);expect(JSON.stringify(fish)).toBe(before);
 });
 it('pairs the correct pixel species with its own photograph, retaining separate source controls',()=>{
  const f=fishById.get('pagrus-major')!;
  const html=renderToStaticMarkup(h(ArtworkZoomDialog,{fish:f,pixel:true,compare:true,onClose:()=>{}}));
  expect(html).toContain('data-artwork-kind="pixel"');expect(html).toContain('data-artwork-kind="reference"');expect(html).toContain('ドット絵の出典');expect(html).toContain('写真の出典');expect(html).toContain(artworkByFishId.get(f.id)!.localPath);expect(html.match(/role="img"/g)).toHaveLength(2);expect(html).toContain('pagrus-major');
 });
 it.each(['suggrundus-meerdervoortii','trichiurus-japonicus'])('labels the existing illustration honestly when a photograph is absent for %s',id=>{
  const html=renderToStaticMarkup(h(ArtworkZoomDialog,{fish:fishById.get(id)!,pixel:true,compare:true,onClose:()=>{}}));
  expect(html).toContain('<h3>資料図版</h3>');expect(html).not.toContain('<h3>写真</h3>');expect(html).toContain('写真は未収録');
 });
 it('keeps existing single-image collection enlargement unchanged',()=>{
  const html=renderToStaticMarkup(h(ArtworkZoomDialog,{fish:fish[0],pixel:true,onClose:()=>{}}));
  expect(html.match(/role="img"/g)).toHaveLength(1);expect(html).not.toContain('data-artwork-kind="reference"');
 });
});
