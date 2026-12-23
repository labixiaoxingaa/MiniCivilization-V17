"""Recheck provenance and conservation. Keep separate worlds separate."""
from pathlib import Path
import json,sys
from bundle import A,D,R,sha,sources,build
def read(f):return json.loads(f.read_text('utf8'))
def record(f,data):f.write_text(json.dumps(data,ensure_ascii=False,indent=2),'utf8')
def versions():
    baseline,manifest=sources()
    before=R.parent.parent/'MiniCivilization-V17.0.0-CloudPreview'/R.name
    root={k:sha((R/k).read_bytes()) for k in baseline}
    g=manifest['G']
    def delta(a,b):return sorted(k for k in a if a[k]!=b.get(k))
    if before.is_dir():
        orig={k:sha((before/k).read_bytes()) if (before/k).is_file() else None for k in root}
        record(D/'comparison.json',dict(files=len(root),parent=manifest['bundle'],old_to_new=delta(orig,root),
            new_to_G=delta(root,g),old_to_G=delta(orig,g),old=orig,new=root,G=g))
    return manifest
def audit():
    m=versions()
    data={}
    for path in sorted(D.glob('*.json')):
        z=read(path)
        if not z.get('rows'):continue
        if not z['complete']:raise ValueError(f'{path} still running')
        s,r=z['rows'][0],z['rows'][-1]
        assert z['parent']==m['bundle'] and r['day']==z['target'] and not z['errors'],path
        for row in z['rows']:
            assert row['population']==s['population']+sum((row[k]-s[k])*sign for k,sign in [('births',1),('deaths',-1),('newcomers',1)]),path
            assert not row['foreignModelRequests'] and not row['diet']['multiple'],path
            assert row['diet']['short']==row['missed'],path
        dev=r['development']
        field=dev['farmExtension']
        phys=r['diet'].get('work',{})
        data[path.stem]=dict(index=z['index'],world=z['world'],seed=z['seed'],start=s['day'],end=r['day'],
            startRng=s['rng'],rng=r['rng'],base=s['population'],pop=r['population'],births=r['births']-s['births'],
            deaths=r['deaths']-s['deaths'],inflow=r['newcomers']-s['newcomers'],missed=r['missed'],loss=r['diet']['loss'],
            per10000=10000*r['missed']/max(1,r['residentDays']),residentDays=r['residentDays'],children=r['diet']['by'].get('child',0)+r['diet']['by'].get('infant',0),
            sovereign=dev['largestSovereign'],built=dev['largestBuilt'],metro=dev['largestProvenMetro'],
            treasury=r['realCash'],housed=sum(t['housed'] for t in r['towns']),
            foodOutput=phys.get('output'),foodStock=r['industry'].get('food',{}).get('stock'),
            family=r['grain']['householdGrain'],pantry=r['grain']['pantryGrain'],harvest=r['grain']['seasonalGrain'],
            educationChange=r['educationSeats']-s['educationSeats'],powerChange=r['power']-s['power'],
            freightChange=(r['freight'].get('cart') or 0)-(s['freight'].get('cart') or 0),
            trains=r['freight'].get('trainTrips'),field=field)
    for k,v in data.items():
        g=data['G'+str(v['start'])] if v['start'] else data['G27']
        assert all(v[x]==g[x] for x in ('seed','start','startRng','world','base')),k
        assert g['index']==m['G']['index.html']
    record(D/'audit.json',data)
    for k,v in data.items():
        print(k,*[round(v[x],2) for x in ('end','pop','births','deaths','inflow','missed','loss','per10000','sovereign','built','housed','treasury','educationChange','powerChange','freightChange')])
if __name__=='__main__':audit()
