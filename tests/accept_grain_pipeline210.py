# -*- coding:utf-8 -*-
"""Independent public grain pipeline acceptance. Test only local rules, isolated server/browser/temporary storage.
Usage: python -B -X utf8 tests/accept_grain_pipeline210.py 2026 600
Snapshots all entry code once; substitutes only publicGrainOffer for the baseline.
"""
from pathlib import Path
import sys,json,threading,tempfile
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*_):pass
def offer(s):
    start=s.index('function publicGrainOffer(');end=s.index('function orderPublicGrain(',start)
    return s[start:end]
FIX=r"""()=>{
 const ok=(v,k)=>{if(!v)throw Error(k)},near=(a,b)=>Math.abs(a-b)<1e-7;
 const t=activeTribes().sort((a,b)=>livingMembers(b).length-livingMembers(a).length)[0],m=livingMembers(t),s=ensureStock(t);
 const full=Math.ceil(totalOf(m,baselineFoodNeed));ok(full>6,'town with sufficient real demand');
 s.money=100;s.food=0;const f={id:999991,tribe:t.id,sector:'food',x:t.x,y:t.y,name:'controlled local handoff',stock:30,money:4,sales:0};
 economy.firms=[f];transport.loads=[];
 const load={id:'pending-probe',tribe:t.id,resource:'food',amount:full,blocked:true};
 transport.loads=[load];ok(!publicGrainOffer(t,true),'fully covered including delayed quantities');ok(s.food===0,'pending is not stock');
 load.amount=full-1.6;const gap=publicGrainOffer(t,true);ok(gap&&gap.amount===1,'one whole unit of uncovered need');
 ok(!publicGrainOffer(t,false),'manual duplicate protection');
 const noCost=s.money,noFood=s.food,price=gap.price,sm=f.money,units=f.stock;
 ok(orderPublicGrain(t,true),'real purchase succeeds');ok(near(s.money,noCost-price)&&near(f.money,sm+price),'cash conserved');
 ok(s.food===noFood+1&&f.stock===units-1&&load.amount===full-1.6,'only new same-depot handoff enters stock, prior shipment untouched');ok(!publicGrainOffer(t,true),'repeated orders cannot exceed whole-unit gap');
 s.food=0;load.amount=full;load.serviceSite=4;ok(publicGrainOffer(t,true)?.amount===6,'a designated service shipment is not the public depot');delete load.serviceSite;
 load.tribe=t.id+999;ok(publicGrainOffer(t,true)?.amount===6,'other town does not cover this town');load.tribe=t.id;
 load.amount=1;s.money=1;ok(!publicGrainOffer(t,true),'emergency cash floor');s.money=100;f.stock=4;ok(!publicGrainOffer(t,true),'private food retail floor');
 return {target:full,partialInTransit:full-1.6,bought:1,price,oldShipmentReceived:0,nominalDemandNotCredited:true};
}"""
HOOK=r"""()=>{window.q210={requests:0,accepted:0,acceptedWithInTransit:0,cost:0,receipts:0,publicGrainDirect:0,below:0,townDays:0,treasurySum:0};
 const orig=orderPublicGrain;orderPublicGrain=function(t,auto=false){const had=transport.loads.some(j=>j.tribe===t.id&&j.resource==='food'&&!j.fleetEmpty&&!j.lot12&&j.serviceSite==null&&j.factoryFirm==null),s=ensureStock(t),before=s.money,ret=orig.apply(this,arguments);if(auto){q210.requests++;if(ret){q210.accepted++;q210.acceptedWithInTransit+=Number(had);q210.cost+=before-s.money;}}return ret;};
}"""
ADV=r"""n=>{while(day<n&&people.length){step();for(const t of activeTribes()){const r=t.fiscal161?.rows?.at(-1);if(r?.day!==day)continue;const g=r.grainFlows||{};q210.receipts+=g['粮商订单实际收货']||0;q210.publicGrainDirect+=g['本地粮商同址交割']||0;q210.below+=Number(t.stock.money+1e-8<fiscalCushion161(t,livingMembers(t)));q210.townDays++;q210.treasurySum+=t.stock.money;}cancelPendingSave();}}"""
def run(seed,days):
    scripts={p.name:p.read_bytes() for p in ROOT.glob('*.js')};html=(ROOT/'index.html').read_bytes()
    now=scripts['valleyLife.js'].decode('utf-8-sig');old=(ROOT/'_backup-before-causal-audit-20261222/valleyLife.js.before-grain-pipeline210').read_text(encoding='utf-8-sig')
    old_js=now.replace(offer(now),offer(old),1).encode('utf8')
    with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
        server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
        b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        for variant in ['old','pipeline']:
            ctx=b.new_context(viewport={'width':1280,'height':720});pg=ctx.new_page();err=[]
            pg.on('pageerror',lambda e:err.append(str(e)))
            def route(r):
                p=urlparse(r.request.url).path.lstrip('/')
                if p in ('','index.html'):r.fulfill(body=html,content_type='text/html; charset=utf-8')
                elif p in scripts:r.fulfill(body=old_js if p=='valleyLife.js' and variant=='old' else scripts[p],content_type='application/javascript; charset=utf-8')
                else:r.continue_()
            pg.route('**/*',route);pg.goto('http://127.0.0.1:%d/'%http.server_port);pg.wait_for_timeout(800)
            pg.evaluate("running=false;valley3D?.enable(false);cancelPendingSave()")
            pg.evaluate("s=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}",seed)
            pg.evaluate(HOOK)
            for mark in sorted(set(x for x in (100,360,600,days) if x<=days)):
                while pg.evaluate('day')<mark and pg.evaluate('people.length'):pg.evaluate(ADV,min(mark,pg.evaluate('day')+24))
                row=pg.evaluate("()=>({day,pop:people.length,births,deaths,migration:economy.newcomers||0,q:Object.fromEntries(Object.entries(q210).map(([k,n])=>[k,+n.toFixed(3)])),cash:activeTribes().map(t=>+t.stock.money.toFixed(2))})")
                print(json.dumps(dict(seed=seed,variant=variant,**row)),flush=True)
            if variant=='pipeline':print('FIXTURE',json.dumps(pg.evaluate(FIX)),flush=True)
            assert not err,err;ctx.close()
        b.close();http.shutdown()
if __name__=='__main__':run(int(sys.argv[1]) if len(sys.argv)>1 else 2026,int(sys.argv[2]) if len(sys.argv)>2 else 600)
