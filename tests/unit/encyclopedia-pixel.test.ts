import {describe,it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {encyclopediaPixelSprites,encyclopediaPixelByFishId,encyclopediaPixelSprite,encyclopediaPixelFrames,encyclopediaPixelFrame,pixelArtworkViewBox} from '../../src/data/encyclopediaPixelSprites';
import {fish,drawCatch} from '../../src/features/fishing/catch';
import {newProfile,emptySave,validateSave,migrate} from '../../src/storage/repository';
import {recordSession,collection} from '../../src/features/statistics/aggregate';
import type {PlaySession} from '../../src/types';
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'));
const manifest=read('docs/encyclopedia-pixel/species_manifest.json'),provenance=read('docs/encyclopedia-pixel/provenance.json');
describe('provided encyclopedia pixel art',()=>{
 it('uses all species using preserved sheet cells or independent padded images with transparent space on every side',()=>{
  expect(encyclopediaPixelFrames).toHaveLength(214);expect(provenance.sheets).toHaveLength(10);
  for(const [i,f] of fish.entries()){
   const frame=encyclopediaPixelFrame(f.id),[x,y,w,h]=frame.viewport,[px,py,pw,ph]=pixelArtworkViewBox(frame);
   expect(frame.no).toBe(i+1);if(frame.generated){expect(frame.localPath).toBe(encyclopediaPixelSprite(f.id).localPath);expect(frame.viewport).toEqual([0,0,frame.width,frame.height]);}else expect(frame.localPath).toBe(`assets/encyclopedia2d_pixel/sheets/sheet_${String(Math.floor(i/20)+1).padStart(2,'0')}.png`);
   expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);expect(x+w).toBeLessThanOrEqual(frame.width);expect(y+h).toBeLessThanOrEqual(frame.height);
   if(frame.generated){
    const [cx,cy,cw,ch]=frame.contentBounds!;
    const padding=frame.displayViewport?2:12;
    if(frame.displayViewport){expect(pw).toBe(cw+4);expect(ph).toBe(ch+4);}else expect(pw).toBe(ph);
    expect(pw).toBeLessThanOrEqual(frame.width);expect(ph).toBeLessThanOrEqual(frame.height);
    expect(cx-px).toBeGreaterThanOrEqual(padding);expect(cy-py).toBeGreaterThanOrEqual(padding);
    expect(px+pw-cx-cw).toBeGreaterThanOrEqual(padding);expect(py+ph-cy-ch).toBeGreaterThanOrEqual(padding);
    expect(px).toBeGreaterThanOrEqual(0);expect(py).toBeGreaterThanOrEqual(0);
    expect(px+pw).toBeLessThanOrEqual(frame.width);expect(py+ph).toBeLessThanOrEqual(frame.height);
   }else{expect(px).toBeLessThan(x);expect(py).toBeLessThan(y);expect(px+pw).toBeGreaterThan(x+w);expect(py+ph).toBeGreaterThan(y+h);}
  }
  for(const sheet of provenance.sheets){const bytes=readFileSync('public/'+sheet.path);if(existsSync(sheet.sourcePath))expect(bytes.equals(readFileSync(sheet.sourcePath))).toBe(true);expect(createHash('sha256').update(bytes).digest('hex')).toBe(sheet.sha256);}
  expect(encyclopediaPixelFrame('starfish').viewport[3]).toBeGreaterThan(200);
  expect(()=>encyclopediaPixelFrame('missing')).toThrow();
 });
 it('matches every stable species ID, order and exact manifest filename without merging similar species',()=>{
  expect(encyclopediaPixelSprites).toHaveLength(214);expect(encyclopediaPixelByFishId.size).toBe(fish.length);expect(new Set(encyclopediaPixelSprites.map(s=>s.localPath)).size).toBe(214);
  for(const [i,f] of fish.entries()){const s=encyclopediaPixelSprite(f.id),m=manifest[i];expect(s).toBe(encyclopediaPixelSprites[i]);expect(s.no).toBe(i+1);expect([m.no,m.name_ja,m.name_en,m.category]).toEqual([i+1,f.name,f.englishName,f.category]);expect(s.localPath).toBe(m.file.replace(/^public\//,''));expect(s.localPath).toMatch(/^assets\/encyclopedia2d_pixel\/species\/\d{3}_[a-z0-9_]+\.png$/);}
 });
 it('preserves unchanged supplied PNGs and verifies each generated replacement and records actual dimensions, source and hashes',()=>{
  expect(provenance.files).toHaveLength(214);for(const s of encyclopediaPixelSprites){const bytes=readFileSync('public/'+s.localPath),sourcePath='SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex/public/'+s.localPath,source=s.generated||!existsSync(sourcePath)?bytes:readFileSync(sourcePath),record=provenance.files.find((f:any)=>f.fishId===s.fishId);expect(bytes.equals(source)).toBe(true);expect([...bytes.subarray(0,8)]).toEqual([137,80,78,71,13,10,26,10]);expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([s.width,s.height]);expect(createHash('sha256').update(bytes).digest('hex')).toBe(record.sha256);expect(record.bytes).toBe(bytes.length);}
 });
 it('uses valid transparent-padding viewports and the same source for thumbnails and zoom',()=>{
  for(const s of encyclopediaPixelSprites){const [x,y,w,h]=s.viewport;expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);expect(w).toBeGreaterThan(0);expect(h).toBeGreaterThan(0);expect(x+w).toBeLessThanOrEqual(s.width);expect(y+h).toBeLessThanOrEqual(s.height);expect(encyclopediaPixelSprite(s.fishId)).toBe(s);}
  expect(()=>encyclopediaPixelSprite('unknown-species')).toThrow('Missing bundled encyclopedia illustration');
 });
 it('records the supplied pixels separately from the still-bundled licensed photographs',()=>{
  const notices=read('public/ATTRIBUTIONS.json'),text=readFileSync('public/THIRD_PARTY_NOTICES.txt','utf8');expect(notices.images).toHaveLength(214);expect(notices.encyclopediaPixelAssets).toHaveLength(214);
  for(const s of encyclopediaPixelSprites){const p=notices.encyclopediaPixelAssets.find((p:any)=>p.fishId===s.fishId);expect(p.path).toBe(s.localPath);expect(p.license).toBe('UNLICENSED');if(s.generated){expect(p.source).toContain('built-in image_gen');expect(p.generationPrompt).toBeTruthy();expect(p.creator).toContain('AI-generated');}else{expect(p.source).toContain('SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex');expect(p.creator).toContain('not specified');}expect(text).toContain(p.path);expect(p.source).not.toContain('Wikimedia');}
 });
 it('keeps historic catches, collection counts, rarity and save schema unchanged by image lookup',()=>{
  const p=newProfile('Pixel fixture','fish');const s:PlaySession={id:'historic',endedAt:'2026-12-06T00:00:00Z',localDate:'2026-12-06',spotId:'pier',levelId:'JP1',durationSeconds:30,mode:'normal',correct:10,incorrect:0,points:10,accuracy:100,cpm:20,normalizedScore:20,maxCombo:10,keyStats:{a:{correct:10,incorrect:0}},catchRank:1,catch:{fishId:fish[1].id,lengthCm:25,weightKg:.5}};
  p.sessions=[s];const save={...emptySave(),activeProfileId:p.id,profiles:[p]},before=structuredClone(save),master=structuredClone(fish),caught=collection(p.sessions);const result=drawCatch({points:100,correct:100,incorrect:0},30,'JP1','pier',()=>.37);
  for(const f of fish)encyclopediaPixelSprite(f.id);expect(fish).toEqual(master);expect(save).toEqual(before);expect(collection(p.sessions)).toEqual(caught);expect(validateSave(save)).toBe(true);expect(migrate(migrate(save))).toEqual(save);expect(drawCatch({points:100,correct:100,incorrect:0},30,'JP1','pier',()=>.37)).toEqual(result);expect(recordSession(p,{...s,id:'another'}).sessions).toHaveLength(2);
 });
});
