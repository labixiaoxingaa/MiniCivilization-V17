"""One frozen unmodified checkpoint; compare the next purchasing round with the exact original balances/routes/inventories. No world steps, no intervention in the game."""
from pathlib import Path
import sys, json,threading,tempfile,gzip,hashlib,re
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=D.parents[1];sys.path.insert(0,str(ROOT));import server
class Quiet(server.Handler):
 def log_message(self,*a):pass
p=next((D.parent/'万人自然阶梯').rglob('最近世界.json.gz'))
pinned=D/'审计取样世界.json.gz'
raw=pinned.read_bytes() if pinned.is_file() else p.read_bytes()
if not pinned.exists():pinned.write_bytes(raw)
data=gzip.decompress(raw);world=json.loads(data)['world'];short=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode()
# Preserve script order/individual script scopes but avoid >100 localhost fetches under
# CPU contention. This changes only the disposable HTML delivery, not game source.
html=(ROOT/'index.html').read_text('utf-8-sig')
served={}
def inline(m):
 uri=m.group('src');part=urlsplit(uri);p=(ROOT/unquote(part.path).lstrip('/')).resolve()
 if part.scheme or p.suffix.lower()!='.js' or not p.is_relative_to(ROOT) or not p.is_file():return m.group(0)
 body=p.read_bytes();served[str(p.relative_to(ROOT))]=hashlib.sha256(body).hexdigest()
 return '<script'+m.group('pre')+m.group('post')+'>'+body.decode('utf-8-sig').replace('</script','<\\/script')+chr(10)+'</script>'
html=re.sub(r'''<script(?P<pre>[^>]*?)\s+src=["'](?P<src>[^"']+)["'](?P<post>[^>]*)>\s*</script>''',inline,html,flags=re.I)
code="""()=>{const results=[];for(const t of activeTribes()){const a=t.modern16;if(!a?.sites?.wafer)continue;
 const primary=hosts16(t).find(b=>b.type==='workshop')||hosts16(t).find(b=>b.facility16),existing=buildings.find(b=>b.id===a.sites.wafer.id);
 const stations=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id);
 const gens=buildings.filter(b=>v9SiteTown(b)===t.id&&(b.type==='waterwheel'||b.facility16&&['wind','turbine','reactor','solar'].includes(b.facility16.key)&&plantState16(b)?.last===day));
 const reach=(b,c)=>v10ConnectedUtility(b,c,22);
 const eligible=stations.filter(s=>gens.some(g=>Number.isFinite(reach(s,g))));
 const staffed=eligible.filter(s=>{const o=v10UtilitySite(s),p=registry.get(o.staff);return o.day===day&&p?.alive&&commuteOnSite(p,s);});
 const deposits=new Set(Object.values(a.deposits).filter(d=>d.left>0).map(d=>d.key)),type='plant16_wafer',def=buildingTypes[type];
 const opts=[];let packable=0,withinSearch=0;
 for(let y=Math.max(0,Math.round(primary.y)-16);y<=Math.min(H-def.h,Math.round(primary.y)+16);y++)for(let x=Math.max(0,Math.round(primary.x)-16);x<=Math.min(W-def.w,Math.round(primary.x)+16);x++){
  const vk=tileKey(x,y),c=cells[vk],p={type,x,y,id:'industrial-plot:'+t.id+':'+vk,w:def.w,h:def.h};
  if(!c||c.water||c.building||territory[vk]!==t.id||roads.has(vk)||!urbanSiteLegal(t,p))continue;
  const footprint=urbanLandFootprint(type,p);if(footprint.some(c=>deposits.has(tileKey(c.x,c.y))||railways.has(tileKey(c.x,c.y))))continue;
  packable++;if(!Number.isFinite(urbanRoadWalk(primary,p)))continue;withinSearch++;
  const options=eligible.map(s=>({id:s.id,route:reach(s,p),present:staffed.includes(s)})).filter(k=>Number.isFinite(k.route)).sort((a,b)=>b.present-a.present||a.route-b.route);
  if(options.length)opts.push({x,y,type,road:options[0].route,station:options[0].id,present:options[0].present,distance:dist(p,existing)});
 }
 opts.sort((a,b)=>b.present-a.present||a.distance-b.distance||a.road-b.road);
 const r={town:t.id,original:existing.id,primary:primary.id,stations:stations.map(s=>s.id),gens:gens.map(g=>g.id),sourceConnected:eligible.map(s=>s.id),staffed:staffed.map(s=>s.id),packable,reachableSiteCandidates:withinSearch,fromAnySourceConnectedStation:opts.length,fromStaffedSourceConnectedStation:opts.filter(p=>p.present).length,best:opts[0]||null};
 if(opts.length){
  const k=opts[0],newHost=makeBuilding(type,k.x,k.y);if(!newHost)throw Error('physical footprint rejected');
  routesDirty=true;networkChanged();
  const s=stations.find(s=>s.id===k.station);r.afterPhysicalPlacement={oldRoute:Number.isFinite(reach(s,existing))?reach(s,existing):null,newRoute:Number.isFinite(reach(s,newHost))?reach(s,newHost):null,stillSourceConnected:gens.some(g=>Number.isFinite(reach(s,g)))};
 }
 results.push(r);
}return {day,results}}"""
out={'checkpoint':str(pinned.relative_to(ROOT)),'candidate_sha256':hashlib.sha256((D/'commerce16.js').read_bytes()).hexdigest(),'original_sha256':hashlib.sha256((ROOT/'commerce16.js').read_bytes()).hexdigest(),'world_sha256':hashlib.sha256(raw).hexdigest(),'note':'Read-only natural checkpoint, isolated physical counterfactual placement; no new funded construction and no real world time. No claim of generation or payroll.'}
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 for variant in ('baseline',):
  ctx=b.new_context();page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  if variant=='candidate':page.route('**/commerce16.js',lambda r:r.fulfill(path=str(D/'commerce16.js'),content_type='text/javascript; charset=utf-8'))
  page.route('**/audit-checkpoint.json',lambda r:r.fulfill(body=short,content_type='application/json'))
  page.route('http://127.0.0.1:%d/'%http.server_port,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'))
  print('scripts',len(served),flush=True);out['script_manifest_sha256']=hashlib.sha256(json.dumps(served,sort_keys=True).encode()).hexdigest()
  page.goto('http://127.0.0.1:%d/'%http.server_port,wait_until='domcontentloaded',timeout=180000);page.wait_for_function('!restoring',timeout=180000)
  print('restoring fixed snapshot',flush=True);page.evaluate("async()=>{running=false;valley3D?.enable(false);const x=await (await fetch('/audit-checkpoint.json')).json();restoreWorld(x);running=false;cancelPendingSave();}")
  print('checking plots',flush=True);out[variant]=page.evaluate(code);assert not errors,errors;ctx.close()
 b.close();http.shutdown()
(D/'工业选址反事实-D1830.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
print(json.dumps(out['baseline'],ensure_ascii=False))
