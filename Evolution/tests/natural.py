"""Paired, unattended wild starts. No controlled inventories or revived player worlds."""
from baseline import *
import argparse, time

STEP="""target=>{
 while(day<target&&people.length)step();
 cancelPendingSave();
 const w=economy.evolutionI;
 const sum=xs=>+xs.reduce((a,b)=>a+b,0).toFixed(7);
 return {day,pop:people.length,births,deaths,incoming:economy.newcomers||0,trades,rng:random.state(),
  food:sum(tribes.map(t=>t.stock?.food||0)),cash:sum(tribes.map(t=>t.stock?.money||0)),
  firms:economy.firms.length,techDiscoveries,saveBytes:new Blob([JSON.stringify(worldSnapshot())]).size,
  audit:w?{seed:w.seed,events:w.serial,errors:w.errors,issues:w.issues,counts:w.counts,sums:w.sums,checks:w.checks,
  last:w.latest,high:w.high,streaks:w.scale,months:w.months.length,years:w.years.length,randomCalls:random.calls(),
  inTransit:Object.keys(w.pending).length,pendingEscrow:sum((economy.exports16?.active||[]).map(o=>o.money)),stream:w.streams}:null};
}"""

def scenario(profile,p,days,seed,pop,size):
    start=time.monotonic()
    samples=[]
    for i in range(0,days,60):
        out=p.evaluate(STEP,min(i+60,days))
        assert not p.errors,p.errors
        samples.append({k:v for k,v in out.items() if k not in ('audit','saveBytes')})
        print(profile,seed,out['day'],out['pop'],(out['audit'] or {}).get('errors'),flush=True)
        if not out['pop']:break
    return dict(profile=profile,seed=seed,initial=pop,map=size,days=days,
        seconds=round(time.monotonic()-start,2),samples=samples,final=out)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--days',type=int,default=360)
    ap.add_argument('--cases',default='2026:80:96,2027:80:96,2031:120:144')
    ap.add_argument('--out',default='paired')
    ap.add_argument('--reference',type=Path)
    args=ap.parse_args()
    configs=[tuple(map(int,v.split(':'))) for v in args.cases.split(',')]
    result={'mode':'同种子自然开局，60 日同日观察，未修改资源或政策','profiles':{}}
    if args.reference:
        old=json.loads(args.reference.read_text('utf8'))
        result['profiles']['G']=old['profiles']['G']
        assert [(x['seed'],x['initial'],x['map']) for x in old['profiles']['G']]==configs
        assert all(x['days']==args.days for x in old['profiles']['G'])
    result['hashes']={p.name:digest(p.read_bytes()) for p in (APP/'web').iterdir() if p.is_file()}
    result['G']=sources('G')[0]
    for profile in (['I'] if args.reference else ['I','G']):
        with browser_world(profile) as (b,url):
            records=[]
            for seed,pop,size in configs:
                p=open_page(b,url,0,seed,pop,size)
                records.append(scenario(profile,p,args.days,seed,pop,size))
                p.context.close()
            result['profiles'][profile]=records
    result['sameSamples']=[a['samples']==b['samples'] for a,b in zip(*result['profiles'].values())]
    print(result['sameSamples'])
    (APP/'evidence'/(args.out+'.json')).write_text(json.dumps(result,indent=2,ensure_ascii=False),'utf8')
    assert not any(x['final']['audit']['errors'] for x in result['profiles']['I'])
    assert all(result['sameSamples'])
if __name__=='__main__':main()
