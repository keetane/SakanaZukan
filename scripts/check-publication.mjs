// Fail closed if dist gains uncredited assets or private working material.
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const root='dist',manifest=JSON.parse(readFileSync(join(root,'ATTRIBUTIONS.json'),'utf8'));
const walk=dir=>readdirSync(dir).flatMap(name=>{const p=join(dir,name);return statSync(p).isDirectory()?walk(p):[p.replace(/^dist\//,'')];});
const files=walk(root),assets=[...manifest.images,...manifest.environment,...manifest.originalAssets,...(manifest.userProvidedAssets??[]),...(manifest.providedPixelAssets??[]),...(manifest.encyclopediaPixelAssets??[]),...(manifest.encyclopediaPixelSheets??[])];
const supplied=['assets/icons/fishing.png','assets/icons/fishing-favicon.png','assets/icons/fishing-touch.png','assets/icons/Fishing.icns'];
if(JSON.stringify(manifest.userProvidedAssets?.map(a=>a.path))!==JSON.stringify(supplied)||manifest.userProvidedAssets.some(a=>a.license!=='UNLICENSED'||!a.source||!a.sourceSha256||!a.rights))throw Error('Provided icon rights missing or unexpectedly relicensed');
const expected=new Set(assets.map(f=>f.path));
for(const file of files){
 if(/(^|\/)(\.env[^/]*|tests?|docs|node_modules|references)(\/|$)|\.map$|fishing-po[bv]|typing_fishing.*spec/i.test(file))throw Error('Private material in dist: '+file);
 if(!['index.html','ATTRIBUTIONS.json','GAME_RIGHTS.txt','THIRD_PARTY_NOTICES.txt'].includes(file)&&!/^assets\/[^/]+\.(js|css)$/.test(file)&&!expected.has(file))throw Error('Uncredited public file: '+file);
}
for(const asset of assets){if(!files.includes(asset.path))throw Error('Missing licensed asset: '+asset.path);const hash=createHash('sha256').update(readFileSync(join(root,asset.path))).digest('hex');if(hash!==asset.sha256)throw Error('Attribution hash mismatch: '+asset.path);}
if(manifest.gameLicense!=='UNLICENSED'||!readFileSync(join(root,'GAME_RIGHTS.txt'),'utf8').includes('All rights reserved'))throw Error('Game rights notice missing');
console.log('Publication check passed: '+assets.length+' credited asset files; private references/tests/env/source maps excluded. No deployment performed.');
