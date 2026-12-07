"""Read-only WoRMS verification of public scientific names (never user/save data).
Run manually with network permission. Does not alter the game master.
"""
import json, urllib.request, urllib.parse, time
from pathlib import Path
root=Path(__file__).resolve().parent.parent
fish=json.loads((root/'src/data/fish.json').read_text())
results=[]
for offset in range(0,len(fish),20):
    batch=fish[offset:offset+20]
    query=urllib.parse.urlencode([('scientificnames[]',f['scientificName']) for f in batch]+[('marine_only','true')])
    request=urllib.request.Request('https://www.marinespecies.org/rest/AphiaRecordsByNames?'+query,headers={'User-Agent':'TypingFishing-development-taxonomy-review/0.1'})
    try:
        with urllib.request.urlopen(request,timeout=40) as response: records=json.load(response)
        for f,matches in zip(batch,records):
            match=next((r for r in (matches or []) if r.get('scientificname','').lower()==f['scientificName'].lower()),None)
            results.append({'id':f['id'],'scientificName':f['scientificName'],'status':match.get('status') if match else 'not-found','acceptedName':match.get('valid_name') if match else None,'aphiaId':match.get('AphiaID') if match else None,'marine':match.get('isMarine') if match else None,'source':match.get('url') if match else None})
        print(f'Checked {min(offset+20,len(fish))}/{len(fish)}',flush=True)
    except Exception as error:
        print(type(error).__name__,str(error),flush=True)
        results.extend({'id':f['id'],'scientificName':f['scientificName'],'status':'unverified'} for f in batch)
    time.sleep(.3)
(root/'docs/taxonomy-verification.json').write_text(json.dumps({'source':'WoRMS REST API','note':'Taxonomy existence only. Japanese names, illustration, ecology, habitat and game sizes require separate review.','records':results},ensure_ascii=False,indent=2)+'\n')
