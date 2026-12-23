from pathlib import Path
import sys,json,gzip,hashlib,tempfile,threading
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=next(p for p in D.parents if (p/'server.py').is_file());sys.path.insert(0,str(ROOT));import server
pack=D.parent/'frozen_web';manifest=json.loads((pack/'sha256.json').read_text('utf8'));src={k:(pack/k).read_bytes() for k in manifest};assert all(hashlib.sha256(v).hexdigest()==manifest[k] for k,v in src.items())
base=next((ROOT/'系统审计-20261222'/'万人自然阶梯').glob('D-s2026-w192-i120'))
class Quiet(server.Handler):
 def log_message(self,*args):pass
js="()=>{const rows=[];for(const t of activeTribes()){const rec=railRecent210(t),g={};for(const r of rec){const k=r.from+'>'+r.to+':'+r.path.join(',');(g[k]??=[]).push(r);}\nconst site=(k,at)=>{const c=cells[k],b=buildings.find(b=>b.id===c?.building),firm=economy.firms.find(f=>f.tribe===t.id&&tileKey(f.x,f.y)===k&&registry.get(f.owner)?.alive);return {k,at,xy:[c.x,c.y],townCenter:tileKey(t.x,t.y)===k,owner:cellTribe(c)?.id,claim:claims[k],b:b?{id:b.id,type:b.type,owner:v9SiteTown(b),footprint:railFootprint210(t,b)}:null,firm:firm&&{id:firm.id,sector:firm.sector},hasAccess:freightTerminalChoices(k).some(e=>e.key===at),accessDist:Math.max(Math.abs(c.x-cells[at].x),Math.abs(c.y-cells[at].y)),validSite:railCargoSite210(t,k,at),realStation:railStation210(t,at),land:railRoad210(t,at,true)};};\nconst groups=Object.values(g).map(data=>{const r=data.at(-1),path=r.path,from=site(r.from,path[0]),to=site(r.to,path.at(-1)),n=path.filter(k=>!railways.has(k)).length,platforms=[from,to].filter(s=>!s.realStation).length,ws=livingMembers(t).filter(p=>railWorker210(p,t)&&dist(p,cells[path[0]])<=20&&transportLocalReachable(p,cells[path[0]],20));return {n:data.length,dates:new Set(data.map(a=>a.day)).size,volume:totalOf(data,r=>r.n),from,to,path,legal:railPath210(t,path),gap:n,inScope:n<=RAIL_SCOPE210.maxGap,wholeCost:.8*(n+2*platforms),affordable:railAffordable210(t,n+2*platforms),availableWorkers:ws.length,latest:r.day};}).sort((a,b)=>b.volume-a.volume);const funnel={recent:rec.length,allGroups:groups.length};let f=groups;for(const [key,pred] of [['multiDayReceipts',x=>x.dates>=2&&x.volume>=6],['pathLegal',x=>x.legal],['shortMissingTrack',x=>x.inScope],['localRoadEnds',x=>x.from.land&&x.to.land],['bothCargoSites',x=>x.from.validSite&&x.to.validSite&&x.from.b&&x.to.b&&x.from.b.id!==x.to.b.id],['cashAndMaterialsForEverything',x=>x.affordable],['availableOnsiteOrReachableWorker',x=>x.availableWorkers>0]]){f=f.filter(pred);funnel[key]=f.length;}\nrows.push({id:t.id,tech:t.knowledge.includes('rail'),cash:t.stock.money,free:cashFree15(t),metal:t.stock.metal,wood:t.stock.wood,finishedRail:railways.size,funnel,groups:groups.filter(g=>g.dates>=2&&g.volume>=6).slice(0,8),currentRail:t.railStatus210,recentBeforeFilters:rec.slice(-2)});}return {day,pop:people.length,rail:railways.size,freight:civilFreightSummary(),rows};}"
out={'definitions':'无修改的已完成运输证据→至少两天且6单位→合法路径→最多12个缺格→两端可施工→两端已建可登场货主→全部钱材一次备齐→有可赴工职工；有交通或技术不是有铁路。','runs':[]}
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',headless=True)
 for file in [next(base.rglob('*1830*.gz')),next(base.rglob('*2190*.gz')),base/'最近世界.json.gz']:
  raw=file.read_bytes();blob=gzip.decompress(raw);w=json.loads(blob)['world'];payload=json.dumps(w,separators=(',',':'),ensure_ascii=False).encode();del blob,w
  ctx=b.new_context();p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def hook(r):
   k=urlparse(r.request.url).path.lstrip('/') or 'index.html'
   if k=='qa-world.json':r.fulfill(body=payload,content_type='application/json');return
   if k in src:r.fulfill(body=src[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8');return
   r.continue_()
  p.route('**/*',hook);p.goto('http://127.0.0.1:%d/'%http.server_port);p.wait_for_function('!restoring')
  p.add_script_tag(content=(D.parent/'infraCivic211.js').read_text('utf8'))
  p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await (await fetch('/qa-world.json')).json());running=false;cancelPendingSave();}")
  result=p.evaluate(js);result['source']=str(file.relative_to(ROOT));result['sha256']=hashlib.sha256(raw).hexdigest();out['runs'].append(result);print(result['day'],[(r['id'],r['funnel']) for r in result['rows']],flush=True);assert not errors,errors;ctx.close()
 b.close();http.shutdown()
(D/'自然铁路首断点.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
