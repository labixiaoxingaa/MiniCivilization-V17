# -*- coding: utf-8 -*-
"""真实 Web 入口财政验收。python -B -X utf8 tests/accept_water_fiscal210.py [seed] [days]
固定进程内的一份入口/脚本快照，A/B仅替换两份已备份财政文件。输出到终端，不改玩家存档。正式版只增加台账，收费对象与金额保持原规则。
"""
from pathlib import Path
import sys, threading, tempfile, json, time
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*args): pass
FIXTURE=r"""()=>{
 const ok=(v,s)=>{if(!v)throw Error(s)},close=(x,y)=>Math.abs(x-y)<1e-8;
 const t=activeTribes()[0];t.urban=2;if(!t.knowledge.includes('trade'))t.knowledge.push('trade');
 day++;fiscalOpen161();
 const make=(id,extra,over={})=>{const p={...livingMembers(t)[0],id,age:40,home:-900-id,lineageFamily:null,partner:null,x:t.x,y:t.y,tribeId:t.id,loan:null,hunger:0,food:2.9,alive:true,money:20,finance:{deposit:60,book:[],paid:0,earned:0},...over};p.money=Math.max(2.5,baselineFoodNeed(p)*quote(t,'food'))+extra;return p};
 const h=()=>({water:10});const stock=ensureStock(t),cash0=stock.money,dep=economy.bank.money;
 const a=make(990001,10,{food:3}),am=a.money,h1=h();
 ok(close(settleDeliveredWater210(t,h1,[a]),.6),'original tariff and eligibility');ok(close(am-a.money,.6),'resident cash actual');ok(!settleDeliveredWater210(t,h1,[a]),'not charged twice');
 const b=make(990002,5,{food:2.9}),bm=b.money;
 ok(close(settleDeliveredWater210(t,h(),[b]),0)&&b.money===bm,'no expanded levy, including a solvent low-pocket-grain resident');
 for(const [i,over] of [{hunger:1},{food:0},{loan:{left:1}},{age:15}].entries()){
  const resident=make(990003+i,8,over),house=h();ok(!settleDeliveredWater210(t,house,[resident])&&house.water===10,'waived; water stays');ok(!resident.loan||over.loan,'no new loan');
 }
 const poor=make(990009,-1.5);ok(!settleDeliveredWater210(t,h(),[poor]),'protected floor');
 const before={...t.fiscal161.open.meteredWater210};ok(!settleDeliveredWater210(t,{water:0},[a]),'no service/no charge');
 t.urban=1;ok(!settleDeliveredWater210(t,h(),[a]),'pre-urban service remains free');t.urban=2;
 ok(close(before.nominal,4.2)&&close(before.paid,.6)&&before.homes===7,'metered reconciliation');
 ok(close(stock.money-cash0,.6)&&close(t.fiscal161.open.flows['居民供水实收'],.6),'treasury plus resident conservation');ok(economy.bank.money===dep&&a.finance.deposit===60&&b.finance.deposit===60,'no bank transfer');
 fiscalClose161();const row=t.fiscal161.rows.at(-1);ok(close(row.meteredWater210.paid,.6)&&close(row.other,0),'no double counted receipts');ok(fiscalPanel161(t).includes('按表供水'),'visible ledger');
 return {nominal:before.nominal,paid:before.paid,waived:before.nominal-before.paid,homes:before.homes,other:row.other};
}"""
ADVANCE=r"""limit=>{while(people.length&&day<limit){step();
 for(const t of tribes){const row=t.fiscal161?.rows.at(-1);if(row?.day!==day)continue;const f=row.flows||{};track.fees+=f['居民供水实收']||0;track.services-=f['市政值班']||0;const w=row.meteredWater210||{};track.nominal+=w.nominal||0;track.waived+=(w.nominal||0)-(w.paid||0);track.metered+=w.homes||0;
 track.below+=Number(t.stock.money+1e-8<fiscalCushion161(t,livingMembers(t)));track.townDays++;track.treasurySum+=t.stock.money;}cancelPendingSave();}}"""
SNAP=r"""()=>({day,people:people.length,births,deaths,incoming:economy.newcomers||0,treasury:activeTribes().map(t=>+(t.stock.money).toFixed(2)),water:v10UtilityBook().waterDelivered,
 waste:v10UtilityBook().wasteHandled||0,sewage:v10UtilityBook().sewageHandled||0,
 track:Object.fromEntries(Object.entries(track).map(([k,v])=>[k,+v.toFixed(3)]))})"""
def run(seed=2026,days=360):
    backup=ROOT/'_backup-before-causal-audit-20261222'
    js={f.name:f.read_bytes() for f in ROOT.glob('*.js')}
    html=(ROOT/'index.html').read_bytes();old={n:(backup/n).read_bytes() for n in ['fiscal161.js','urbanUtilities10.js']}
    with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
        server.OBSERVATION_ROOT=Path(tmp)
        threading.Thread(target=http.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        for variant in ['baseline','repaired']:
            context=browser.new_context(viewport={'width':1280,'height':720});page=context.new_page();errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            def route(r):
                path=urlparse(r.request.url).path.lstrip('/')
                if path in ('','index.html'): r.fulfill(body=html,content_type='text/html; charset=utf-8')
                elif path in js:r.fulfill(body=old.get(path,js[path]) if variant=='baseline' else js[path],content_type='application/javascript; charset=utf-8')
                else:r.continue_()
            page.route('**/*',route);page.goto('http://127.0.0.1:%d/' % http.server_port);page.wait_for_timeout(1000)
            def reset():
                page.evaluate("running=false;valley3D?.enable(false);cancelPendingSave();")
                page.evaluate("s=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave();window.track={fees:0,services:0,nominal:0,waived:0,metered:0,below:0,townDays:0,treasurySum:0}}",seed)
            reset()
            if variant=='repaired':
                # Fixture follows natural simulation to avoid modifying the experiment's starting state.
                assert page.evaluate("typeof settleDeliveredWater210")== "function"
            for target in sorted(set(n for n in (30,120,360,600,days) if n<=days)):
                while page.evaluate('day')<target and page.evaluate('people.length'):
                    page.evaluate(ADVANCE,min(target,page.evaluate('day')+25))
                print(json.dumps({'seed':seed,'variant':variant,**page.evaluate(SNAP)},ensure_ascii=False),flush=True)
            if variant=='repaired':
                reset();print('FIXTURE',json.dumps(page.evaluate(FIXTURE),ensure_ascii=False),flush=True)
            assert not errors,errors
            context.close()
        browser.close();http.shutdown()
if __name__=='__main__':run(*(int(x) for x in sys.argv[1:]))
