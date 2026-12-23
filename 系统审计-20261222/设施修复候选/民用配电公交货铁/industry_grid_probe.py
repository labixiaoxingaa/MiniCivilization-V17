"""Inspect last-mile industrial power at a real saved checkpoint. No person, tile, balance, workday, output or random state is changed."""
from pathlib import Path
import json,gzip,hashlib,sys,tempfile,threading
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=next(p for p in D.parents if (p/'server.py').exists());sys.path.insert(0,str(ROOT));import server
raw=(D.parent.parent/'高阶工业采购候选'/'审计取样世界.json.gz').read_bytes()
world=json.loads(gzip.decompress(raw))['world']; data=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode('utf8')
pack=D/'frozen_web';manifest=json.loads((pack/'sha256.json').read_text('utf8'));src={name:(pack/name).read_bytes() for name in manifest};assert all(hashlib.sha256(v).hexdigest()==manifest[k] for k,v in src.items())
class Quiet(server.Handler):
 def log_message(self,*args):pass
js="""()=>{let rows=[];const distSafe=(a,b,lim)=>{if(!a||!b)return null;let z=v10ConnectedUtility(a,b,lim);return Number.isFinite(z)?z:null;};for(const t of activeTribes()){const a=t.modern16;if(!a?.sites.wafer)continue;const wb=buildings.find(b=>b.id===a.sites.wafer.id),sites=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id),sources=buildings.filter(b=>v9SiteTown(b)===t.id&&(b.type==='waterwheel'||['wind','solar','reactor','turbine'].includes(b.facility16?.key))),waferRecipes=recipes16.filter(v=>v[0]==='wafer');let row={town:t.id,day,grid:t.grid,wafer:{id:wb?.id,x:wb?.x,y:wb?.y,powerDay:a.sites.wafer.powerDay,last:a.sites.wafer.last,uses:a.sites.wafer.uses},cash:cashFree15(t),water:a.water,industrialPool:a.power,allocated:a.allocated,feederToWafer:(a.feeders||[]).filter(f=>f.key==='wafer'),otherFeeders:(a.feeders||[]).filter(f=>f.key!=='wafer').length,recipe:waferRecipes.map(([k,inp,out,kw,w,,cap])=>({out,kw,w,hasInput:enough16(t,inp),stock:Object.fromEntries(Object.keys(inp).map(k=>[k,amount16(t,k)])),belowCap:Object.keys(out).some(k=>amount16(t,k)<cap)})),station:sites.map(b=>({id:b.id,type:b.type,x:b.x,y:b.y,geometry:dist(b,wb),roadRoute:distSafe(b,wb,22),date:v10UtilitySite(b).day,staff:v10UtilitySite(b).staff,presentNow:!!registry.get(v10UtilitySite(b).staff)&&commuteOnSite(registry.get(v10UtilitySite(b).staff),b),used:v10UtilitySite(b).used,capacity:V10_UTILITIES[b.type].capacity,sourceReach:sources.map(g=>({id:g.id,type:g.facility16?.key||g.type,x:g.x,y:g.y,roadRoute:distSafe(b,g,22)}))})),legalExtension:{enumerated:0,possible:0,examples:[]}};
 const WMAX=22;for(let y=Math.max(0,wb.y-WMAX);y<=Math.min(H-1,wb.y+WMAX);y++)for(let x=Math.max(0,wb.x-WMAX);x<=Math.min(W-1,wb.x+WMAX);x++){let q={type:'substation',x,y};if(!urbanSiteLegal(t,q))continue;row.legalExtension.enumerated++;let p={...q,id:'audit1830:'+t.id+':'+x+':'+y,w:buildingTypes.substation.w,h:buildingTypes.substation.h};let end=distSafe(p,wb,22);if(end===null)continue;let source=sources.find(g=>distSafe(p,g,22)!==null);if(!source)continue;row.legalExtension.possible++;if(row.legalExtension.examples.length<3)row.legalExtension.examples.push({x,y,source:source.id,d1:distSafe(p,source,22),d2:end});}
 rows.push(row);}return rows;}"""
js2="""mode=>{const t=activeTribes().find(t=>t.id===2),a=state16(t),s=a.sites.wafer,wafer=buildings.find(b=>b.id===s.id),station=buildings.find(b=>b.id===223),hold=v10ConnectedUtility;const meter=t.grid.delivered,old=a.power,delta=mode.includes('reserve')?.5:0;t.grid.delivered-=delta;a.power+=delta;
 if(mode.includes('path'))v10ConnectedUtility=function(from,to,limit){return from?.id===station.id&&to?.id===wafer.id&&limit>=22?10.44:hold(from,to,limit);};
 try{districtFeed16(t,[station]);const jobs=tasks16(t,a,hosts16(t)),job=jobs.find(j=>j.kind==='produce'&&recipes16[j.key]?.[2].silicon),fund=job&&shiftFunding162(t,job);return {mode,generated:t.grid.kwh,ordinary:t.grid.delivered,industrial:a.power,total:t.grid.delivered+a.power,originalTotal:meter+old,sourceRoutesValid:[...buildings].filter(b=>b.type==='waterwheel'&&v9SiteTown(b)===2).map(b=>hold(station,b,22)),waferFeeder:a.feeders.some(q=>q.key==='wafer'&&q.live),productionJobOffered:!!job,shiftFunding:fund?{cash:fund.pay,grain:fund.grain,sponsor:fund.firm?.id??null}:null,newSilicon:0};}finally{v10ConnectedUtility=hold;}}"""
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',headless=True);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def hook(r):
  k=urlparse(r.request.url).path.lstrip('/') or 'index.html'
  if k=='qa-world.json':r.fulfill(body=data,content_type='application/json');return
  if k in src:r.fulfill(body=src[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8');return
  r.continue_()
 p.route('**/*',hook);p.goto('http://127.0.0.1:%d/'%http.server_port);p.wait_for_function('!restoring')
 p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await (await fetch('/qa-world.json')).json());running=false;cancelPendingSave();}")
 rows=p.evaluate(js);cases=[]
 for mode in ['base','reserve_only','path_only','reserve_and_path']:
  p.evaluate("async()=>{restoreWorld(await (await fetch('/qa-world.json')).json());running=false;cancelPendingSave();}")
  cases.append(p.evaluate(js2,mode))
 assert [c['productionJobOffered'] for c in cases]==[False,False,False,True],cases
 assert all(abs(c['total']-c['originalTotal'])<1e-9 for c in cases)
 assert not errors,errors;b.close();http.shutdown()
out={'snapshot_sha256':hashlib.sha256(raw).hexdigest(),'frozen_code_manifest_sha256':hashlib.sha256(json.dumps(manifest,sort_keys=True).encode()).hexdigest(),'note':'Read-only site/path enumeration; alternatives below are not built or energized. No world steps.','rows':rows,'controlledDispatchAblation':cases,'ablationNote':'Town 2, one scheduling pass in four disposable restored clones. reserve moves 0.5 kWh from ordinary consumption to industry, does not generate power. path is an explicitly hypothetical link injected only for the one station/wafer pair; it was not built, paid, or physically powered in the saved world. No worker, stock or production is injected.','errors':errors}
(D/'工业末端电力-D1830.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
print([(r['town'],r['industrialPool'],[(s['id'],s['geometry'],s['roadRoute']) for s in r['station']],r['legalExtension']) for r in rows])