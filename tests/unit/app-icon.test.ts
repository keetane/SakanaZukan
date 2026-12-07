import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import icon from '../../src/data/appIcon.json';
describe('provided fishing icon provenance',()=>{
  it('preserves the supplied source and keeps its rights separate from CC0 originals',()=>{
    const source=readFileSync('docs/source-assets/fishing-icon-supplied.png');
    expect(createHash('sha256').update(source).digest('hex')).toBe(icon.sourceSha256);
    const manifest=JSON.parse(readFileSync('public/ATTRIBUTIONS.json','utf8'));
    expect(manifest.userProvidedAssets.map((a:{path:string})=>a.path)).toEqual(icon.files);
    for(const file of manifest.userProvidedAssets){expect(file.license).toBe('UNLICENSED');expect(file.sourceSha256).toBe(icon.sourceSha256);expect(file.sha256).toBe(createHash('sha256').update(readFileSync('public/'+file.path)).digest('hex'));expect(manifest.originalAssets.some((a:{path:string})=>a.path===file.path)).toBe(false);}
  });
  it('uses bounded PNG sizes for the tab, touch icon and app branding, plus a real ICNS',()=>{
    for(const [file,size] of [['fishing-favicon.png',64],['fishing-touch.png',180],['fishing.png',512]] as const){const png=readFileSync('public/assets/icons/'+file);expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');expect(png.readUInt32BE(16)).toBe(size);expect(png.readUInt32BE(20)).toBe(size);}
    expect(readFileSync('public/assets/icons/Fishing.icns').subarray(0,4).toString()).toBe('icns');
  });
});
