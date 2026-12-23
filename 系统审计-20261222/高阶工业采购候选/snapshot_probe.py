"""One frozen unmodified checkpoint; compare the next purchasing round with the exact original balances/routes/inventories. No world steps, no intervention in the game."""
from pathlib import Path
import sys, json,threading,tempfile,gzip,hashlib
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=D.parents[1];sys.path.insert(0,str(ROOT));import server
class Quiet(server.Handler):
 def log_message(self,*a):pass
p=next((D.parent/'万人自然阶梯').rglob('最近世界.json.gz'))
pinned=D/'审计取样世界.json.gz'
raw=pinned.read_bytes() if pinned.is_file() else p.read_bytes()
if not pinned.exists():pinned.write_bytes(raw)
data=gzip.decompress(raw);world=json.loads(data)['world'];short=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode()
code="""()=>{const frozenDay=day,rows=[];for(const t of activeTribes()){
 const a=t.modern16;if(!a)continue;
 day=frozenDay;const before=shipments16().serial;const dayCash=cashFree15(t);const si=recipes16.findIndex(z=>z[2].silicon);const pay=shiftFunding162(t,{kind:'produce',key:si});const wageSource=pay?{cash:pay.pay,grain:pay.grain,firm:pay.firm?.id??null}:null;
 // Offer on its next legitimate slot using the frozen balance, neighbours and quantities.
 day=frozenDay;while((day+t.id)%6)day++;
 const req=Object.fromEntries(Object.keys(lines16.wafer[2]).map(k=>[k,amount16(t,k)]));
 const r={town:t.id,freeCashAtSnapshot:dayCash,waferPayrollAtSnapshot:wageSource,spend:cashFree15(t),physical:ensureStock(t).money,chipTech:t.knowledge.includes('chip16'),wafer:a.sites?.wafer?.id??null,reason:a.estates?.reasons?.wafer,stocks:req,waferState:a.sites?.wafer??null,industryPool:a.power,cooling:a.water,feeders:a.feeders?.filter(k=>k.key==='wafer')||[],feederCount:a.feeders?.length??0,generated:t.grid?.kwh,ordinaryDelivered:t.grid?.delivered,materials:Object.fromEntries(['sand','carbon','rare','silicon','chip','server'].map(k=>[k,amount16(t,k)])),cumulative:Object.fromEntries(['silicon','chip','server','queries','robotWork','rigSales'].map(k=>[k,a.totals?.[k]||0])),
 suppliers:activeTribes().filter(z=>z.id!==t.id).map(z=>({id:z.id,steel:amount16(z,'steel'),wire:amount16(z,'wire'),part:amount16(z,'part')})),inbound:shipments16().active.some(x=>x.to===t.id),missing:a.missing};
 if(t.knowledge.includes('materials16'))offers16(t,activeTribes());r.newOrder=before<shipments16().serial?shipments16().active.at(-1):null;
 if(r.newOrder)r.newOrder={n:r.newOrder.n,price:r.newOrder.price,from:r.newOrder.from,to:r.newOrder.to,goods:r.newOrder.goods,purpose:r.newOrder.purpose1716??null};
 rows.push(r);
 }return {frozenDay,rows}}"""
out={'checkpoint':str(pinned.relative_to(ROOT)),'candidate_sha256':hashlib.sha256((D/'commerce16.js').read_bytes()).hexdigest(),'original_sha256':hashlib.sha256((ROOT/'commerce16.js').read_bytes()).hexdigest(),'world_sha256':hashlib.sha256(raw).hexdigest(),'note':'One purchasing cycle, constant stocks and fiscal balances except transactions in the cycle; no world steps, no injection; not a natural before/after trajectory.'}
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 for variant in ('baseline','candidate'):
  ctx=b.new_context();page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  if variant=='candidate':page.route('**/commerce16.js',lambda r:r.fulfill(path=str(D/'commerce16.js'),content_type='text/javascript; charset=utf-8'))
  page.route('**/audit-checkpoint.json',lambda r:r.fulfill(body=short,content_type='application/json'))
  page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_function('!restoring')
  page.evaluate("async()=>{running=false;valley3D?.enable(false);const x=await (await fetch('/audit-checkpoint.json')).json();restoreWorld(x);running=false;cancelPendingSave();}")
  out[variant]=page.evaluate(code);assert not errors,errors;ctx.close()
 b.close();http.shutdown()
(D/'快照采购对照.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
print(json.dumps({k:[(r['town'],round(r['spend'],2),r['newOrder']) for r in out[k]['rows']] for k in ('baseline','candidate')},ensure_ascii=False),out['baseline']['frozenDay'])
