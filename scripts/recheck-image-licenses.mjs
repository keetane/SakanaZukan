// Explicit, manual network check only. Never run by build; public identifiers only.
import fs from 'node:fs';
const credits=JSON.parse(fs.readFileSync('src/data/assetCredits.json','utf8'));
const date=new Date().toISOString();const results=[];
async function get(url){const response=await fetch(url,{headers:{'User-Agent':'TypingFishingLicenseReview/1.0 (local public-media rights verification)'},signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('HTTP '+response.status);return response.json();}
const commons=credits.artworks.filter(a=>a.sourceId==='commons-licensed-photos'||a.sourceId==='commons-pd-old');
for(let i=0;i<commons.length;i+=12){const batch=commons.slice(i,i+12),titles=batch.map(a=>decodeURIComponent(new URL(a.recordUrl).pathname.split('/wiki/')[1]).replaceAll('_',' '));
 const url=new URL('https://commons.wikimedia.org/w/api.php');url.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',prop:'imageinfo',iiprop:'extmetadata|url|sha1',titles:titles.join('|')}).toString();
 try{const data=await get(url);for(const a of batch){const title=decodeURIComponent(new URL(a.recordUrl).pathname.split('/wiki/')[1]).replaceAll('_',' '),page=data.query?.pages?.find(p=>p.title===title),info=page?.imageinfo?.[0],m=info?.extmetadata??{};results.push({fishId:a.fishId,url:a.recordUrl,selectedLicense:a.licenseId,fetchedAt:date,pageId:page?.pageid,metadata:Object.fromEntries(['Artist','Credit','LicenseShortName','LicenseUrl','UsageTerms','Copyrighted','AttributionRequired','Attribution','Restrictions'].filter(k=>m[k]).map(k=>[k,m[k].value])),status:info?'retrieved':'missing'});}}
 catch(e){for(const a of batch)results.push({fishId:a.fishId,url:a.recordUrl,status:'unavailable',reason:String(e)});}
 console.log('Commons',Math.min(i+12,commons.length),'/',commons.length);
}
for(const [id,photo,fishId] of [[124600663,211208586,'cheilopogon-agoo'],[196278591,345517403,'pseudopleuronectes-herzensteini']]){
 try{const d=await get('https://api.inaturalist.org/v1/observations/'+id),p=d.results?.[0]?.photos?.find(p=>p.id===photo);results.push({fishId,url:'https://www.inaturalist.org/photos/'+photo,selectedLicense:'CC-BY-4.0',fetchedAt:date,licenseCode:p?.license_code,attribution:p?.attribution,status:p?'retrieved':'missing'});}catch(e){results.push({fishId,status:'unavailable',reason:String(e)});}
}
const prior=fs.existsSync('docs/source-assets/publication-license-recheck.json')?JSON.parse(fs.readFileSync('docs/source-assets/publication-license-recheck.json','utf8')):{};
fs.writeFileSync('docs/source-assets/publication-license-recheck.json',JSON.stringify({additionalEvidence:prior.additionalEvidence??[],checkedAt:date,scope:'Only public file titles and observation IDs sent; stores rights/attribution fields only. Original evidence retained separately. A metadata recheck is not an ownership guarantee.',records:results},null,2)+'\n');
console.log('Summary',JSON.stringify(results.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{})));
for(const r of results){if(r.metadata&&r.selectedLicense.startsWith('CC-BY')&&r.metadata.LicenseUrl&&r.metadata.LicenseUrl.replace('http:','https:').replace(/\/$/,'')!==credits.artworks.find(a=>a.fishId===r.fishId).licenseUrl.replace(/\/$/,''))console.log('REVIEW',r.fishId,r.selectedLicense,r.metadata.LicenseShortName,r.metadata.LicenseUrl);}
