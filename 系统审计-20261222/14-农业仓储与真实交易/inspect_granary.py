from pathlib import Path
import os,sys,json,gzip,tempfile,threading,hashlib
from urllib.parse import urlsplit
D=Path(__file__).resolve().parent;A=D.parent;R=A.parent;sys.path.insert(0,str(R/'tests'))
from diag_evolution import server,Quiet,sync_playwright
from build_candidate_h183 import buildH
def main():
 import argparse
 a=argparse.ArgumentParser();a.add_argument('--cellar',action='store_true');a.add_argument('--controlled',action='store_true');a.add_argument('--only-world',type=int,choices=[1830,3780]);a.add_argument('--days',type=int,default=20,choices=[20,45]);args=a.parse_args()
 sources,m=buildH();A2190=A/'万人自然阶梯/D-s2026-w192-i120'
 cases=[(A/'高阶工业采购候选/审计取样世界.json.gz',1830),(A2190/'最近世界.json.gz',3780)]
 out={'source':m['parent'],'note':'冻结G的玩法，无人工操作；在每个D世界读档分支独立快照。市场条件是保守筛选，不是交易。','worlds':[]}
 g=(A/'冻结G变更文件/index.html').read_bytes();plugin=(D/'cellarBuy217.js').read_bytes();assert b'</script' not in plugin.lower();sources['index.html']=g.replace(b'</body>',b'<script>\n'+plugin+b'\n</script>\n</body>') if args.cellar else g;out['plugin']=hashlib.sha256(plugin).hexdigest() if args.cellar else None
 with tempfile.TemporaryDirectory() as temp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(temp);threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for file,day in cases:
   if args.only_world and day!=args.only_world:continue
   raw=file.read_bytes();snap=json.loads(gzip.decompress(raw))['world'];assert snap['day']==day
   payload=json.dumps(snap,separators=(',',':'),ensure_ascii=False).encode();del snap;ctx=browser.new_context();page=ctx.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
   def route(r):
    k=urlsplit(r.request.url).path.lstrip('/') or 'index.html'
    if k=='qa-source.json':return r.fulfill(body=payload,content_type='application/json')
    if k in sources:return r.fulfill(body=sources[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
    r.continue_()
   page.route('**/*',route);page.goto('http://127.0.0.1:%d/'%http.server_port,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('!restoring',timeout=120000);page.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/qa-source.json')).json());running=false;cancelPendingSave()}")
   ans={'world':file.name,'hash':hashlib.sha256(raw).hexdigest(),'samples':[],'errors':errs};q=(D/'probe.js').read_text('utf8')
   for offset in sorted({0,9,10,19,20,args.days}):
    page.evaluate('d=>{while(day<d&&people.length)step();cancelPendingSave()}',day+offset);r=page.evaluate(q);r['net']=page.evaluate("()=>{const a=lifeBook(),x=economy.cellarWorks217;return {handFood:totalOf(people,p=>p.food||0),firmFood:totalOf(economy.firms.filter(f=>f.sector==='food'),f=>f.stock||0),publicFood:totalOf(activeTribes(),t=>t.commons?.grain||0),privateFarmGrainLast:totalOf(Object.values(a.houses),h=>h.lastHarvest||0),births,deaths,houseYearHarvest:a.harvest,yearMissed:a.missed,woodStillStaged:totalOf(Object.values(a.houses),h=>totalOf(Object.values(h.cellarWorks217?.lots||{}),n=>n)),cashInFirms:totalOf(economy.firms,f=>f.money||0),treasury:totalOf(activeTribes(),t=>t.stock?.money||0),totalPrivateWood:totalOf(people,p=>p.wood||0),timberTrades:x?.rows?.filter(v=>v.kind.includes('预付'))||[],householdWork:x?.rows?.filter(v=>v.kind.includes('完成')||v.kind.includes('存入'))||[]}}");r['selfBuild']=page.evaluate("()=>{const a=economy.cellarWorks217;return a?{walks:a.walks,woodStaged:a.deposited,woodReclaimed:a.withdrawn,woodConsumed:a.consumed,woodPurchased:a.purchased||0,orderCount:a.orders||0,timberReceipts:a.timberTickets||[],paid:a.prepaid||0,work:a.work,built:a.built,receipts:a.rows.filter(x=>x.kind.includes('完成'))}:null}");ans['samples'].append(r);print(day,offset,r['cellars'],r['exposedStored3d'],r['exposedThreeDayAndTimberHere'],r['firmProcurementCandidates'],flush=True)
   if args.controlled:
    assert args.cellar;ans['controlled']=page.evaluate((D/'market_fixture.js').read_text('utf8'))
   assert not errs,errs;ctx.close();out['worlds'].append(ans)
  browser.close();http.shutdown()
 (D/(('45日签收与储粮-'+('采购' if args.cellar else '原版')+'.json') if args.days==45 else '付费木料与自然建窖.json' if args.cellar else '农业库存与市场准入.json')).write_text(json.dumps(out,indent=2,ensure_ascii=False),'utf8')
if __name__=='__main__':main()