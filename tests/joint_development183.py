from pathlib import Path
import tempfile,threading,gzip,re,ast,json,sys,argparse,time,hashlib
from urllib.parse import urlsplit
from urllib.parse import unquote
from build_candidate_g183 import ROOT,AUD,QA,CIV,FARM,GOV,IND,build,sha
from joint_candidate_e183 import js,src
from diag_evolution import server,Quiet,sync_playwright
def literal(p,name):return js(p,name)
def edu():
 return next(n.args[0].value for n in ast.walk(ast.parse(src(ROOT/'tests/education_feedback.py'))) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=='evaluate' and n.args and isinstance(n.args[0],ast.Constant) and str(n.args[0].value).startswith('baseline=>'))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--only',default='');ap.add_argument('--profile',choices=['G','H'],default='G');a=ap.parse_args()
 if a.profile=='H':
  from build_candidate_h183 import buildH
  bs,rec=buildH()
 else:bs,rec=build()
 bundle=sha(json.dumps(rec[a.profile],sort_keys=True).encode())
 html=bs['index.html'].decode('utf-8-sig');anchor='<script>\n'+src(CIV/'infraCivic211.js');assert html.count(anchor)==1
 html=html.replace(anchor,'<script>\nwindow.origSite211=v10UtilityProjectSite;window.originalDemands211=railDemands210;window.originalObserve211=v10TransitObserve;\n'+anchor[len('<script>\n'):])
 def inline(m):
  k=unquote(urlsplit(m.group(2)).path).lstrip('/');assert k in bs,k;return '<script'+m.group(1)+'>'+bs[k].decode('utf-8-sig').replace('</script','<\\/script')+'\n</script>'
 html,n=re.subn(r'<script([^<>]*?)\s+src="([^"]+)"\s*>\s*</script>',inline,html);assert n==105,n
 blob=(IND/'审计取样世界.json.gz').read_bytes();world=json.loads(gzip.decompress(blob))['world'];data=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode('utf8');t=ROOT/'tests';cor=AUD/'设施修复候选';power=CIV/'有偿电网工段';metro=AUD/'09-都市空间隔离候选'
 files=[('acuteFood',0,literal(t/'food_access183.py','FIXTURE'),False),('education',2,edu(),False),('publicPipeline',90,literal(t/'accept_grain_pipeline210.py','FIX'),None),('corporateDispatch',2,literal(cor/'交割验收.py','CHECK'),None),('passengerRail',70,src(AUD/'06-客运铁路隔离候选/fixture.js'),None),('paidMunicipalClock',0,literal(CIV/'test_infra211.py','fixture'),None),('voluntaryService',70,src(AUD/'07-治理接入隔离候选/fixture.js'),True),('industrialMaterials',60,src(IND/'jointG_receipt214.js'),'candidate'),('paidMaterialToWiredSite','D1830',src(IND/'jointG_plant214.js'),None),('constitution',70,src(GOV/'fixture.js'),None),('fieldCrop',70,src(FARM/'fixture.js'),None),('industrialSiting','D1830',src(IND/'scaleSiteFixture.js'),'candidate'),('paidIndustrialShifts','D1830',src(IND/'scaleShiftFixture.js'),'candidate')]
 if 'field_grid215.js' in html or 'function fieldWireOffer215' in html:
  for mode in ('naturalBallot','refund','build'):files.append(('paidGrid:'+mode,'D1830',literal(power/'verify_grid215.py','js'),mode))
 if b'const urbanOldShift213=' in bs['metropolis17.js'] and (metro/'results.json').is_file():files.append(('urbanDistrict',14,src(metro/'fixture.js'),None))
 if a.profile=='H':files.append(('railPhysicalReceipts',70,src(CIV/'货铁现金与真实货场/联合H货运门槛.js'),None))
 if a.only:files=[f for f in files if f[0] in a.only.split(',')]
 out={'bundle':bundle,'sourceCount':len(bs),'staticScripts':n,'controlled':True,'results':{},'errors':[],'world1830':hashlib.sha256(blob).hexdigest()}
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for name,days,test,arg in files:
   ctx=b.new_context();p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   try:
    origin='http://127.0.0.1:'+str(http.server_port)+'/';p.route(origin,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));p.route('**/fixed-world.json',lambda r:r.fulfill(body=data,content_type='application/json'))
    p.goto(origin,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000)
    if days=='D1830':p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/fixed-world.json')).json());running=false;cancelPendingSave()}")
    else:p.evaluate("([n,size])=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('initial').value=80;$('worldSize').value=size;init();running=false;while(day<n)step();cancelPendingSave()}",[days,144 if name=='urbanDistrict' else 96])
    res=p.evaluate(test,arg) if arg is not None else p.evaluate(test)
    if name=='corporateDispatch':assert res['noRoute']['source']==8
    if name=='constitution':
     p.evaluate('async()=>{running=false;saveWorld(true);await saveQueue;}');p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!!economy?.charterUnion212?.unions?.f1',timeout=120000)
     assert p.evaluate("r=>{const u=charterBook212().unions[r.union];return u.paid===r.paid&&charterBook212().receipts[0].person===r.receipt.person}",res)
    assert not errs,errs;out['results'][name]={'ok':True,'case':res,'setup':days}
   except Exception as e:out['errors'].append({'fixture':name,'error':str(e),'page':errs});out['results'][name]={'ok':False}
   finally:ctx.close()
   print(name,out['results'][name]['ok'],out['errors'][-1]['error'][:400] if not out['results'][name]['ok'] else '',flush=True)
  b.close();http.shutdown()
 if out['errors']:raise SystemExit(1)
 if not a.only:(QA/(a.profile+'_联合验收.json')).write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
 print('PASS',bundle,len(files))
if __name__=='__main__':main()

