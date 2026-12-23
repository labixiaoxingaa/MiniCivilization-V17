"""Regression entry for current I. Writes only a new local report on explicit --record."""
import sys,json
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import verify as pre
from baseline import *
from natural import STEP
import accept,regression
from backend.verify import verify
def run():
    ref=json.loads((here/'results.json').read_text('utf8'))
    out={'hashes':{p.name:digest(p.read_bytes()) for p in (APP/'web').iterdir() if p.is_file()},
         'sources':{k:sources(k)[0] for k in 'GH'},'natural':[],'fixtures':{}}
    with browser_world() as (br,url):
        for i,seed in enumerate((2026,2027)):
            p=open_page(br,url,60,seed)
            sample=p.evaluate(STEP,60)
            val=pre.validator(p)
            ok=all(sample[k]==v for k,v in ref['natural'][i]['samples'][0].items())
            out['natural'].append(dict(seed=seed,sameAsI=ok,validator=val,final=sample))
            assert ok and not sample['audit']['errors']
            assert all(val[k]['rejected'] for k in ('wrongTotal','wrongReceiver','wrongSettledPrice'))
            print(seed,ok,'invalid exports rejected',file=sys.stderr,flush=True)
            if i==0:
                out['rail']=p.evaluate(next(AUD.rglob('联合H货运门槛.js')).read_text('utf8'))
                out['ui']=accept.ui(p)
                out['replay']=accept.replay(p)
            else:
                from contextlib import redirect_stdout
                with redirect_stdout(sys.stderr):out['save']=accept.continuation(p)
                out['boundaries']=accept.boundaries(p)
            assert not p.errors,p.errors
            p.context.close()
        for name,days,js,arg in regression.fixtures():
            if name not in ('publicPipeline','corporateDispatch','passengerRail','paidGrid:build','paidGrid:refund','paidIndustrialShifts'):continue
            p=open_page(br,url,0 if days==1830 else days)
            if days==1830:regression.restore_industry(p)
            data=p.evaluate(js,arg) if arg is not None else p.evaluate(js)
            if name=='corporateDispatch':assert data['noRoute']['source']==8
            w=p.evaluate("()=>WorldI.state().errors")
            assert not w and not p.errors,(w,p.errors)
            out['fixtures'][name]={'result':data,'errors':w}
            print(name,'passed',file=sys.stderr,flush=True)
            p.context.close()
    return out
if __name__=='__main__':
    s=json.dumps(run(),ensure_ascii=False,indent=2)
    if '--record' in sys.argv:
        with (here/'merged-results.json').open('x',encoding='utf8') as f:f.write(s+'\n')
    else:print(s)
