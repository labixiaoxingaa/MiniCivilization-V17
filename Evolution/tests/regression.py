"""Reuse the 17 controlled G scenarios, each in an isolated Edge context under the I server."""
from baseline import *
import gzip, argparse
sys.path.insert(0,str(ROOT/'tests'))
from joint_development183 import edu, literal, src, CIV, IND, GOV, FARM

def fixtures():
    t=ROOT/'tests'
    yield 'acuteFood',0,literal(t/'food_access183.py','FIXTURE'),False
    yield 'education',2,edu(),False
    yield 'publicPipeline',90,literal(t/'accept_grain_pipeline210.py','FIX'),None
    yield 'corporateDispatch',2,literal(AUD/'设施修复候选/交割验收.py','CHECK'),None
    yield 'passengerRail',70,src(AUD/'06-客运铁路隔离候选/fixture.js'),None
    yield 'paidMunicipalClock',0,literal(CIV/'test_infra211.py','fixture'),None
    yield 'voluntaryService',70,src(AUD/'07-治理接入隔离候选/fixture.js'),True
    yield 'industrialMaterials',60,src(IND/'jointG_receipt214.js'),'candidate'
    yield 'paidMaterialToWiredSite',1830,src(IND/'jointG_plant214.js'),None
    yield 'constitution',70,src(GOV/'fixture.js'),None
    yield 'fieldCrop',70,src(FARM/'fixture.js'),None
    yield 'industrialSiting',1830,src(IND/'scaleSiteFixture.js'),'candidate'
    yield 'paidIndustrialShifts',1830,src(IND/'scaleShiftFixture.js'),'candidate'
    for mode in ('naturalBallot','refund','build'):
        yield 'paidGrid:'+mode,1830,literal(CIV/'有偿电网工段/verify_grid215.py','js'),mode
    yield 'urbanDistrict',14,src(AUD/'09-都市空间隔离候选/fixture.js'),None

def restore_industry(p):
    data=json.loads(gzip.decompress((IND/'审计取样世界.json.gz').read_bytes()))['world']
    p.route('**/fixed-world.json',lambda r:r.fulfill(json=data))
    p.evaluate("""async()=>{running=false;restoreWorld(await(await fetch('/fixed-world.json')).json());
     running=false;cancelPendingSave();}""")

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--only',default='')
    args=ap.parse_args()
    html=src(APP/'web/index.html')
    anchor='<script>\n'+src(CIV/'infraCivic211.js')
    assert html.count(anchor)==1
    html=html.replace(anchor,'<script>\nwindow.origSite211=v10UtilityProjectSite;window.originalDemands211=railDemands210;window.originalObserve211=v10TransitObserve;\n'+anchor[len('<script>\n'):])
    result={'profile':'I','controlled':True,'fixtureSet':'G','cases':{},'errors':{}}
    with browser_world() as (b,url):
        for name,days,js,arg in fixtures():
            if args.only and name not in args.only.split(','): continue
            p=None
            try:
                p=open_page(b,url,0 if days==1830 else days,size=144 if name=='urbanDistrict' else 96,
                    html=html if name=='paidMunicipalClock' else None)
                if days==1830:restore_industry(p)
                data=p.evaluate(js,arg) if arg is not None else p.evaluate(js)
                if name=='corporateDispatch':assert data['noRoute']['source']==8
                if name=='constitution':
                    # The original fixture moves the clock directly to exercise active policy deadlines.
                    # Synchronize the artificial time before testing the original IndexedDB persistence.
                    p.evaluate("async()=>{WorldI.state().date=day;running=false;if(!saveWorld(true))throw Error('no save');await saveQueue}")
                    p.reload(wait_until='domcontentloaded',timeout=90000)
                    p.wait_for_function("!restoring && !!economy?.charterUnion212?.unions?.f1",timeout=30000)
                    assert p.evaluate("r=>{const u=charterBook212().unions[r.union];return u.paid===r.paid&&charterBook212().receipts[0].person===r.receipt.person}",data)
                audit=p.evaluate("()=>{const w=WorldI.state();return {errors:w.errors,issues:w.issues,counts:w.counts,sums:w.sums}}")
                assert not p.errors,p.errors
                assert audit['errors']==0,audit['issues']
                if name=='paidIndustrialShifts':
                    assert audit['counts']['industry.produce']==2 and audit['sums']['output.server']==4 and audit['sums']['energy']==2.4,audit
                result['cases'][name]={'day':days,'result':data,'audit':audit}
                print('PASS',name,flush=True)
            except Exception as exc:
                result['errors'][name]=str(exc)[:700]
                print('FAIL',name,str(exc)[:350],flush=True)
            finally:
                if p: p.context.close()
    if not args.only:
        (APP/'evidence/regression.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')
    assert result['cases'] and not result['errors'],result['errors']

if __name__=='__main__':main()
