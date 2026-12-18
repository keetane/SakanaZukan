// Deterministic local notices. No network access or user save data.
import './collect-software-licenses.mjs';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const credits=read('src/data/assetCredits.json'),environment=read('docs/3d-asset-provenance.json');
const species=read('src/data/fish.json');
const sources=new Map(credits.sources.map(s=>[s.id,s]));
const allowed=/^(CC-BY(-SA)?-(2\.0|2\.5|3\.0|4\.0)|CC0-1\.0|PD-old|PD-USGov-(NOAA|FDA)|Kyoto-RMDA-Reuse)$/;
const images=credits.artworks.map(a=>{
 const s=sources.get(a.sourceId);if(!s)throw Error('Unknown source: '+a.id);
 const license=a.licenseId??s.licenseId;
 if(!allowed.test(license))throw Error('Unreviewed license: '+a.id);
 const entry={id:a.id,path:a.localPath,title:a.workTitle??s.title,creator:a.creator??s.creators,source:a.recordUrl??s.recordUrl,license,licenseUrl:a.licenseUrl??s.termsUrl,attribution:a.attributionNotice??'',institution:a.holdingInstitutionEn??s.holdingInstitutionEn,changes:a.processingNoteEn??'Provider image bytes unchanged; displayed with an SVG viewport/clip and scaling. Original source modifications, where present, remain described on the source page.',shareAlike:license.startsWith('CC-BY-SA-'),sha256:a.sha256};
 for(const key of ['title','creator'])if(typeof entry[key]!=='string'||!entry[key].trim())throw Error('Incomplete attribution: '+a.id);
 for(const key of ['source','licenseUrl'])if(new URL(entry[key]).protocol!=='https:')throw Error('Unsafe attribution URL: '+a.id);
 if(createHash('sha256').update(readFileSync('public/'+entry.path)).digest('hex')!==entry.sha256)throw Error('Changed image: '+entry.path);
 return entry;
});
if(images.length!==species.length||new Set(images.map(a=>a.path)).size!==species.length||new Set(credits.artworks.map(a=>a.fishId)).size!==species.length||species.some(f=>!credits.artworks.some(a=>a.fishId===f.id)))throw Error('Each species requires its own credited image');
const software=read('src/data/softwareLicenses.json');
const informationSources=read('src/data/informationSources.json');
const originalPaths=['assets/icons/whale.svg','assets/icons/whale.png','assets/icons/Whale.icns','assets/fish/fish-placeholder.svg','assets/fish/starfish-placeholder.svg',...['waves','wind','cast','splash','reel','miss','combo','landing','start'].map(n=>'assets/audio/'+n+'.wav')];
const original=originalPaths.map(path=>({path,creator:'Original project artwork / synthesized audio',license:'CC0-1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',sha256:createHash('sha256').update(readFileSync('public/'+path)).digest('hex')}));
const appIcon=read('src/data/appIcon.json');
const suppliedPaths=['assets/icons/fishing.png','assets/icons/fishing-favicon.png','assets/icons/fishing-touch.png','assets/icons/Fishing.icns'];
if(appIcon.license!=='UNLICENSED'||JSON.stringify(appIcon.files)!==JSON.stringify(suppliedPaths)||createHash('sha256').update(readFileSync('docs/source-assets/fishing-icon-pixel.png')).digest('hex')!==appIcon.sourceSha256)throw Error('Provided icon source or rights changed; review the icon record');
const provided=appIcon.files.map(path=>({path,title:appIcon.title,creator:appIcon.creator,source:appIcon.source,license:appIcon.license,rights:appIcon.rights,sourceSha256:appIcon.sourceSha256,changes:'Nearest-neighbour resizing from the generated pixel-art master; transparency retained.',sha256:createHash('sha256').update(readFileSync('public/'+path)).digest('hex')}));
const env=[...environment.files,...environment.model.files].map(f=>({path:f.local.replace(/^public\//,''),license:'CC0-1.0',sha256:f.sha256}));
const pixelSource=read('docs/pixel2d/provenance.json');
if(pixelSource.license!=='UNLICENSED'||!pixelSource.rights||!pixelSource.source)throw Error('Provided pixel provenance missing');
const pixel=pixelSource.files.map(f=>{
 if(!/^assets\/pixel2d\/(?:diving\/)?[a-z]+\/[a-z0-9_]+\.png$/.test(f.path))throw Error('Invalid pixel asset path');
 if(createHash('sha256').update(readFileSync('public/'+f.path)).digest('hex')!==f.sha256)throw Error('Pixel source changed: '+f.path);
 return {...f,source:f.source??pixelSource.source,creator:f.creator??pixelSource.creator,license:pixelSource.license,rights:pixelSource.rights,changes:f.changes??pixelSource.changes};
});
const encyclopediaSource=read('docs/encyclopedia-pixel/provenance.json');
if(encyclopediaSource.license!=='UNLICENSED'||!encyclopediaSource.source||!encyclopediaSource.rights)throw Error('Encyclopedia pixel source missing');
const runtimePixels=read('src/data/encyclopediaPixelSprites.json');
if(runtimePixels.length!==species.length||encyclopediaSource.files.length!==species.length||new Set(encyclopediaSource.files.map(f=>f.fishId)).size!==species.length||new Set(encyclopediaSource.files.map(f=>f.localPath)).size!==species.length)throw Error('Each species requires one pixel image');
const encyclopedia=encyclopediaSource.files.map((f,i)=>{
 for(const key of ['fishId','no','localPath','width','height','viewport'])if(JSON.stringify(runtimePixels[i][key])!==JSON.stringify(f[key]))throw Error('Runtime encyclopedia mapping differs from provenance');
 if(f.fishId!==species[i].id||f.nameJa!==species[i].name||f.nameEn!==species[i].englishName||f.category!==species[i].category||f.no!==i+1)throw Error('Encyclopedia species mapping changed');
 if(!/^assets\/encyclopedia2d_pixel\/species\/[0-9]{3}_[a-z0-9_]+\.png$/.test(f.localPath))throw Error('Invalid encyclopedia pixel path');
 const bytes=readFileSync('public/'+f.localPath);
 if(bytes.length<24||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.readUInt32BE(16)!==f.width||bytes.readUInt32BE(20)!==f.height)throw Error('Encyclopedia PNG dimensions differ from provenance');
 if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('Encyclopedia pixel bytes changed');
 return {...f,path:f.localPath,source:f.source??encyclopediaSource.source,creator:f.creator??encyclopediaSource.creator,license:encyclopediaSource.license,rights:encyclopediaSource.rights,changes:f.changes??encyclopediaSource.changes};
});
const encyclopediaSheets=(encyclopediaSource.sheets??[]).map(s=>{
 if(!/^assets\/encyclopedia2d_pixel\/sheets\/sheet_(0[1-9]|10)\.png$/.test(s.path))throw Error('Invalid encyclopedia sheet path');
 const bytes=readFileSync('public/'+s.path);
 if(createHash('sha256').update(bytes).digest('hex')!==s.sha256||bytes.length!==s.bytes||bytes.readUInt32BE(16)!==s.width||bytes.readUInt32BE(20)!==s.height)throw Error('Encyclopedia sheet bytes changed');
 return {...s,source:encyclopediaSource.source,creator:encyclopediaSource.creator,license:encyclopediaSource.license,rights:encyclopediaSource.rights,changes:encyclopediaSource.changes};
});
if(encyclopediaSheets.length!==10||new Set(encyclopediaSheets.map(s=>s.path)).size!==10)throw Error('Ten source sheets required');
const displayFrames=read('src/data/encyclopediaPixelFrames.json');
if(displayFrames.length!==species.length)throw Error('Every species requires a display frame');
for(const [i,f] of displayFrames.entries()){
 const sheet=encyclopediaSheets.find(s=>s.path===f.localPath),individual=runtimePixels[i],asset=f.generated?individual:sheet,[x,y,w,h]=f.viewport??[];
 if(f.generated&&(f.localPath!==individual.localPath||f.width!==individual.width||f.height!==individual.height||JSON.stringify(f.viewport)!==JSON.stringify([0,0,f.width,f.height])||f.clipPolygon))throw Error("Invalid standalone display frame");
 if(f.fishId!==species[i].id||f.no!==i+1||!asset||f.width!==asset.width||f.height!==asset.height||f.viewport.length!==4||![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<=0||h<=0||x+w>f.width||y+h>f.height||(!f.generated&&f.localPath!==`assets/encyclopedia2d_pixel/sheets/sheet_${String(Math.floor(i/20)+1).padStart(2,'0')}.png`))throw Error('Invalid encyclopedia display frame');
 if(f.clipPolygon){
  const points=f.clipPolygon.split(' ').map(p=>p.split(',').map(Number));
  if(points.length<3||points.length>512||points.some(p=>p.length!==2||!p.every(Number.isInteger)||p[0]<0||p[1]<0||p[0]>f.width||p[1]>f.height))throw Error('Invalid encyclopedia display polygon');
 }
}
// Local source paths belong in private provenance, not in the published credits.
const publicMetadata=value=>typeof value==='string'?value.replace(/\/Users\/[^\s"']+/g,'[local source file]').replace(/\/private\/[^\s"']+/g,'[local source file]'):Array.isArray(value)?value.map(publicMetadata):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,publicMetadata(v)])):value;
const manifest={gameLicense:'UNLICENSED',gameRights:'No reuse license granted for the game itself. All rights reserved in copyrightable portions. Third-party and previously CC0 materials excluded.',images,environment:env,originalAssets:original,userProvidedAssets:provided,informationSources,software,providedPixelAssets:pixel,encyclopediaPixelAssets:encyclopedia,encyclopediaPixelSheets:encyclopediaSheets};
writeFileSync('public/ATTRIBUTIONS.json',JSON.stringify(publicMetadata(manifest),null,2)+'\n');
const rows=['Typing Fishing — THIRD-PARTY NOTICES / 素材・ソフトウェアの権利表示','',
 'Game itself: no reuse license granted / ゲーム本体はライセンスなし。All rights reserved in copyrightable portions.',
 'This restriction does not apply to the separately licensed materials below. Statutory exceptions remain unaffected.',
 'No additional restrictions or DRM are imposed on CC materials. Display crops of BY-SA images retain their exact image license.',
 'Creators and institutions do not endorse this game. Source copyright/permission records are evidence, not a warranty of ownership.',
 '', `IMAGE ATTRIBUTIONS / 画像別の出典（${images.length}件）`,''];
for(const a of images)rows.push(a.path,a.title,'Creator: '+a.creator,'Collection: '+a.institution,'Source: '+a.source,'License: '+a.license+' — '+a.licenseUrl,...(a.attribution?['Required attribution: '+a.attribution]:[]),'Changes: '+a.changes,...(a.shareAlike?['Any copyright in our display crop is offered under the same '+a.license+' terms.']:[]),'SHA-256: '+a.sha256,'');
rows.push('ENVIRONMENT / 3D環境素材','Rock Face — Greg Zaal (photography), Dario Barresi (processing)','https://polyhaven.com/a/rock_face','Rock Face 01 — Dario Barresi','https://polyhaven.com/a/rock_face_01','CC0-1.0 — https://creativecommons.org/publicdomain/zero/1.0/','https://polyhaven.com/license','Original files unchanged; runtime placement, scaling, wetness, material and lighting adjustments.',...env.map(f=>f.path+' — '+f.sha256),'',
 'PREVIOUSLY CC0 ORIGINAL ASSETS / 既存の独自CC0素材','CC0-1.0 — https://creativecommons.org/publicdomain/zero/1.0/',...original.map(f=>f.path+' — '+f.sha256),'',
 '');
rows.push('APP ICON / アプリアイコン',appIcon.title,appIcon.source,appIcon.creator,appIcon.rights,'UNLICENSED; not CC0. No separate reuse license granted by the project.',...provided.map(f=>f.path+' — '+f.sha256),'Source SHA-256: '+appIcon.sourceSha256,'');
rows.push('PROVIDED 2D PIXEL ART / 利用者提供のドット絵',pixelSource.source,pixelSource.creator,pixelSource.rights,pixelSource.changes,...pixel.flatMap(f=>[f.path+' — '+f.sha256,'Source: '+f.source,'Creator: '+f.creator]),'');
rows.push('ENCYCLOPEDIA PIXEL ART / 図鑑のドット絵',encyclopediaSource.source,encyclopediaSource.creator,encyclopediaSource.rights,encyclopediaSource.changes,...encyclopedia.flatMap(f=>[f.path+' — '+f.sha256,'Source: '+f.source,'Creator: '+f.creator,'Changes: '+f.changes]),...encyclopediaSheets.map(f=>f.path+' — '+f.sha256),'');
rows.push('INFORMATION SOURCES / 学名照合データ','');
for(const s of informationSources)rows.push(s.citation,s.terms,s.termsUrl,s.scope,'');
rows.push('SOFTWARE / ソフトウェア（著作権表示と全文）','');
for(const s of software)rows.push(s.name+' '+s.version+' — '+s.license,s.text,'');
writeFileSync('public/THIRD_PARTY_NOTICES.txt',rows.join('\n')+'\n');
writeFileSync('public/GAME_RIGHTS.txt',readFileSync('LICENSE.md','utf8'));
const registered=new Set([...images,...env,...original,...provided,...pixel,...encyclopedia,...encyclopediaSheets].map(f=>f.path));
for(const f of ['ATTRIBUTIONS.json','THIRD_PARTY_NOTICES.txt','GAME_RIGHTS.txt'])registered.add(f);
const publicFiles=dir=>readdirSync(dir).flatMap(name=>{const p=dir+'/'+name;return statSync(p).isDirectory()?publicFiles(p):[p.slice('public/'.length)];});
for(const file of publicFiles('public'))if(!registered.has(file))throw Error('Unregistered public material: '+file);
console.log('Generated notices: '+images.length+' images, '+env.length+' environment files, '+original.length+' CC0 original assets, '+provided.length+' user-provided icon files, '+software.length+' software notices, '+pixel.length+' provided scene PNGs, '+encyclopedia.length+' individual encyclopedia PNGs, '+encyclopediaSheets.length+' source sheets.');
