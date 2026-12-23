"""Frozen, real E entry point: launch each controlled subsystem fixture in a fresh browser context.
No grants in natural runs; controlled cases here deliberately configure known boundary inputs."""
from pathlib import Path
import ast,json,sys,tempfile,threading,hashlib
from diag_evolution import server,Quiet,sync_playwright
ROOT=Path(__file__).resolve().parents[1];A=ROOT/'系统审计-20261222';QA=A/'独立验收';T=ROOT/'tests';P=A/'06-客运铁路隔离候选';F=A/'设施修复候选';CIV=F/'民用配电公交货铁'
def src(p):return p.read_text(encoding='utf8')
def js(p,key):
 tree=ast.parse(src(p))
 return next(n.value.value for n in tree.body if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id==key)
def main():
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--profile',choices=['E','F'],default='E');profile=ap.parse_args().profile
 out={'profile':profile,'results':{},'errors':[]};m=json.loads(src(A/('候选'+profile+'指纹.json')))[profile];o=A/('冻结'+profile+'变更文件');bundle={}
 for k,h in m.items():
  f=o/k if (o/k).is_file() else ROOT/k;data=f.read_bytes();assert hashlib.sha256(data).hexdigest()==h,k;bundle[k]=data
 edu=next(n.args[0].value for n in ast.walk(ast.parse(src(T/'education_feedback.py'))) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=='evaluate' and n.args and isinstance(n.args[0],ast.Constant) and str(n.args[0].value).startswith('baseline=>'))
 fixtures=[('acuteFood',0,js(T/'food_access183.py','FIXTURE'),False),('education',2,edu,False),('publicPipeline',90,js(T/'accept_grain_pipeline210.py','FIX'),None),('corporateDispatch',2,js(F/'交割验收.py','CHECK'),None),('passengerRail',70,src(P/'fixture.js'),None),('civicGridBusFreight',0,js(CIV/'test_infra211.py','fixture'),None)]
 if profile=='F':fixtures += [('voluntaryService',70,src(A/'07-治理接入隔离候选'/'fixture.js'),True),('industrialMaterials',60,src(A/'高阶工业采购候选'/'fixture.js'),'candidate')]
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for name,days,test,arg in fixtures:
   ctx=b.new_context();p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   def route(r):
    k=r.request.url.split('?')[0].rsplit('/',1)[-1] or 'index.html'
    if k not in bundle:return r.continue_()
    dat=bundle[k]
    if name=='civicGridBusFreight' and k=='index.html':
     sequence=('<script>\n'+src(CIV/'infraCivic211.js')).encode('utf8');assert dat.count(sequence)==1
     dat=dat.replace(sequence,b'<script>\nwindow.origSite211=v10UtilityProjectSite;window.originalDemands211=railDemands210;window.originalObserve211=v10TransitObserve;\n'+sequence[len(b'<script>\n'):])
    return r.fulfill(body=dat,content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
   try:
    p.route('**/*',route);p.goto('http://127.0.0.1:%s/'%http.server_port);p.wait_for_function('!restoring');p.evaluate("d=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();while(day<d)step();cancelPendingSave();}",days)
    ans=p.evaluate(test,arg) if arg is not None else p.evaluate(test)
    if name=='corporateDispatch':assert ans['variant']!='original' if 'variant' in ans else ans['noRoute']['source']==8
    if name=='passengerRail':
     saved=p.evaluate('async()=>{running=false;saveWorld(true);await saveQueue;return day}');p.reload();p.wait_for_function('!restoring && day>0')
     check=p.evaluate("r=>{running=false;const t=tribes.find(t=>t.id===r.town),l=v10TransitBook().lines[r.line];return {day,ids:r.stops.map(k=>railStation210(t,k,true)),completed:l?.completed,fares:l?.fares}}",ans)
     assert check['day']==saved and len(set(check['ids']))==2 and all(check['ids']) and check['completed']==1,check;ans['reload']=check
    assert not errs,errs;out['results'][name]={'ok':True,'liveResult':ans}
   except Exception as ex:out['errors'].append({'fixture':name,'error':str(ex),'pageErrors':errs});out['results'][name]={'ok':False}
   finally:ctx.close()
   print(name,out['results'][name]['ok'],flush=True)
  b.close();http.shutdown()
 (QA/('E_六系统联合回归.json' if profile=='E' else 'F_八系统联合回归.json')).write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 if out['errors']:print(json.dumps(out['errors'],ensure_ascii=False),flush=True);raise SystemExit(1)
if __name__=='__main__':main()

