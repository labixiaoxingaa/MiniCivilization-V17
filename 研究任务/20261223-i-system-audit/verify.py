"""Read-only audit of existing assets. No player/observation roots, no resume, no original test main."""
import copy, json, sys, re
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
APP=ROOT/'Evolution'
E=APP/'evidence'
A=ROOT/'系统审计-20261222'
sys.path.insert(0,str(APP/'tests'))
import baseline as b
import accept, natural
from backend.verify import verify

def obj(p):
    return json.loads(p.read_text('utf-8-sig'))

# The second user instruction authorized an in-place integration. Replay the first
# audit against the original release assets, serving the backed up files only in RAM.
BACKUP=ROOT/'_backup/20261223-1507-i-freight/Evolution'
def original(k):
    path=BACKUP/'web'/k
    return path if path.is_file() else APP/'web'/k

def original_entry():
    import importlib.util
    global verify
    spec=importlib.util.spec_from_file_location('original_verifier',BACKUP/'backend/verify.py')
    mod=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    verify=mod.verify
    accept.verify=verify
    old=b.open_page
    def page(browser,url,*args,**kwargs):
        # Only the I calls below use this wrapper.
        def serve(p):
            for k in ('kernelI.js','accountsI.js'):
                p.route(url+k,lambda route,k=k:route.fulfill(body=original(k).read_bytes(),content_type='application/javascript'))
        class Isolated:
            def new_page(self,**opts):
                p=browser.new_page(**opts)
                serve(p)
                return p
        return old(Isolated(),url,*args,html=original('index.html').read_text('utf8'),**kwargs)
    return page

def fingerprints():
    src={}
    for profile in 'GH':
        bundle, files=b.sources(profile)
        src[profile]={k:b.digest(v) for k,v in files.items()}
        assert bundle==obj(E/(profile+'-map.json'))['bundle']
    src['I']={k:b.digest(original(k).read_bytes()) for k in obj(E/'release.json')['hashes']}
    assert src['I']==obj(E/'release.json')['hashes']
    pkg=obj(E/'package.json')
    assert b.digest((ROOT/pkg['file']).read_bytes())==pkg['sha256']
    out={}
    for v,s in src.items():
        m=obj(E/(v+'-map.json'))
        assert s==m['sourceHashes'],v
        out[v]=dict(manifest=len(obj(A/f'候选{v}指纹.json')[v]) if v!='I' else len(s),
                    files=len(s),bundle=m['bundle'],traceFiles=len(obj(E/(v+'-trace.json'))['calls']))
    for name,v in [('G_to_H','H'),('G_to_I','I')]:
        out[name]=dict(added=sorted(set(src[v])-set(src['G'])),removed=sorted(set(src['G'])-set(src[v])),
                       changed=sorted(k for k in src['G'].keys()&src[v].keys() if src['G'][k]!=src[v][k]))
    out['archive']=pkg['sha256']
    out['root_to_G']=sorted(k for k,h in src['G'].items() if not (ROOT/k).exists() or b.digest((ROOT/k).read_bytes())!=h)
    return out

OBSERVE=r"""target=>{
 const abs=Math.abs, stats=()=>({net:0,abs:0,n:0,peak:0});
 const all={first:day+1,rows:0,mealDays:0,personDays:0,shortMeals:0,missing:0,required:0,eaten:0,
   other:stats(),grainUnclassified:stats(),postCash:stats(),postFood:stats(),preCash:stats(),preFood:stats(),adjacent:0};
 function add(k,x,t){
   if(!Number.isFinite(x))throw Error(k); const s=all[k]; s.net+=x;s.abs+=abs(x);
   if(abs(x)>1e-7){s.n++;s.first??={day,town:t.id,x};if(abs(x)>s.peak){s.peak=abs(x);s.max={day,town:t.id,x}}}
 }
 while(day<target&&people.length){
  step();
  for(const t of tribes){
   const rows=t.fiscal161?.rows,r=rows?.at(-1);if(r?.day!==day)continue;
   all.rows++;
   for(const k of ['other','grainUnclassified'])add(k,r[k],t);
   add('postCash',(t.stock?.money||0)-r.closing,t);add('postFood',(t.stock?.food||0)-r.grainClosing,t);
   const prev=rows.at(-2);if(prev?.day===day-1){
     all.adjacent++;add('preCash',r.opening-prev.closing,t);add('preFood',r.grainOpening-prev.grainClosing,t);
   }
  }
  all.personDays+=people.length;
  for(const p of people){
   const m=p.lastMeal28;if(m?.day!==day)continue;all.mealDays++;all.required+=m.required;all.eaten+=m.eaten;
   const missing=Math.max(0,m.required-m.eaten);
   all.missing+=missing;if(missing>1e-8)all.shortMeals++;
  }
 }
 cancelPendingSave();all.end=day;return all;
}"""

def validator(p):
    data=p.evaluate("""()=>({protocol:'miniciv.ledger.v1',profile:'I',archiveId,day,calendar:civilYearDays169(),
     randomState:random.state(),randomCalls:random.calls(),ledger:WorldI.state(),catalog:LedgerI.catalog(),
     materials:economy.exports16?.active||[],loads:transport.loads.filter(j=>j.ordersI)
     .map(j=>({id:j.id,town:j.tribe,amount:j.amount,refs:j.ordersI}))})""")
    result={'original':verify(data)}
    for name in ['wrongTotal','wrongReceiver','wrongSettledPrice']:
        d=copy.deepcopy(data)
        w=d['ledger']
        if name=='wrongTotal':w['sums']['grainReceived']+=1
        else:
            e=next(x for x in reversed(w['events']) if x['type']=='grain.delivered' and x['flows'])
            if name=='wrongReceiver':
                f=next(x for x in e['flows'] if x[0]==e['goods'])
                result['example']={'ref':e['ref'],'id':e['id'],'old':f.copy(),'town':e.get('town')}
                f[2]='town:99999999'
            else:
                e=next(x for x in reversed(w['events']) if x['type']=='grain.settled')
                e['price']=e.get('price',0)+1
        try:verify(d)
        except ValueError as ex:result[name]={'rejected':True,'reason':str(ex)}
        else:result[name]={'rejected':False}
    return result

def run():
    out={'before':fingerprints(),'natural':[],'controls':{}}
    ref=obj(E/'release.json')['profiles']
    original_page=original_entry()
    with b.browser_world() as (browser,url):
        for idx,(seed,num,size) in enumerate([(2026,80,96),(2027,80,96),(2031,120,144)]):
            p=original_page(browser,url,0,seed,num,size)
            r=dict(seed=seed,initial=num,size=size,start=p.evaluate('()=>day'),windows=[],samples=[])
            for target in range(60,361,60):
                r['windows'].append(p.evaluate(OBSERVE,target))
                last=p.evaluate(natural.STEP,target)
                r['samples'].append({k:v for k,v in last.items() if k not in ('audit','saveBytes')})
                print('I',seed,last['day'],last['pop'],last['audit']['errors'],file=sys.stderr,flush=True)
                if not last['pop']:break
            r.update(final=last,comparison={v:r['samples']==ref[v][idx]['samples'] for v in ['G','I']},validator=validator(p),pageErrors=p.errors)
            out['natural'].append(r)
            p.context.close()
        for test in [accept.continuation,accept.replay,accept.boundaries]:
            p=original_page(browser,url,60)
            from contextlib import redirect_stdout
            with redirect_stdout(sys.stderr):out['controls'][test.__name__]=test(p)
            assert not p.errors,p.errors
            p.context.close()
    for v in 'GH':
        with b.browser_world(v) as (browser,url):
            p=b.open_page(browser,url,60)
            if v=='H':
                out['controls']['Hrail']=p.evaluate(next(A.rglob('联合H货运门槛.js')).read_text('utf-8-sig'))
            out['controls'][v]=b.materials_probe(p)
            assert not p.errors,p.errors
            p.context.close()
    out['after']=fingerprints()
    assert out['before']==out['after']
    return out

if __name__=='__main__':
    if '--hash' in sys.argv:print(json.dumps(fingerprints(),ensure_ascii=False,indent=2))
    else:
        text=json.dumps(run(),ensure_ascii=False,indent=2,allow_nan=False)
        if '--record' in sys.argv:
            with (HERE/'results.json').open('x',encoding='utf8') as f:f.write(text+'\n')
        else:print(text)
