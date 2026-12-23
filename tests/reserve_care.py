"""Controlled tests for in-kind transfers and actual clinic journeys."""
from pathlib import Path
import tempfile
import threading

from diag_evolution import Quiet, server, sync_playwright


with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1', 0), Quiet) as http, sync_playwright() as pw:
    server.OBSERVATION_ROOT = Path(tmp)
    threading.Thread(target=http.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:%d/' % http.server_port)
    page.wait_for_function('!restoring')
    print(page.evaluate("""()=>{
      const check=(ok,label)=>{if(!ok)throw Error(label)};
      const close=(a,b)=>Math.abs(a-b)<1e-7;
      $('seed').value=2026;$('initial').value=80;$('worldSize').value=96;
      init();running=false;for(let i=0;i<20;i++)step();cancelPendingSave();
      const [t,other]=activeTribes().sort((a,b)=>livingMembers(b).length-livingMembers(a).length);
      const s=ensureStock(t);
      const [low,high,worker]=livingMembers(t).filter(p=>p.age>=30&&!p.transit10&&!lineageInTransit(p));
      const dayNeed=totalOf(livingMembers(t),baselineFoodNeed);
      day=200;drought=1;t.knowledge.push('silos');
      for(const p of people)Object.assign(p,{food:1,money:0,hunger:0,nutrition28:0});
      for(const h of Object.values(lifeBook().houses))h.store=0;
      for(const q of activeTribes())Object.assign(ensureStock(q),{money:0,food:0});
      s.food=dayNeed*2;
      fiscalOpen161();tribeEconomy();
      check(close(s.food,dayNeed*2)&&!t.report.grain,'automatic release without need');
      day++;s.food=.95;
      Object.assign(low,{food:0,hunger:1,nutrition28:.6});
      Object.assign(high,{food:.1,hunger:3,nutrition28:2.5});
      fiscalOpen161();tribeEconomy();
      check(close(high.food,.8)&&close(low.food,.25)&&close(s.food,0),'debt priority or partial ration');
      check(close(t.report.grain,.95)&&close(high.bill.grain+low.bill.grain,.95),'ration ledger');
      check(high.hunger===3&&high.nutrition28===2.5,'ration cannot change a past meal');
      day++;
      const mixed=livingMembers(other).find(q=>q.age>=30);
      mixed.home=low.home;
      const h=lifeBook().houses[low.home],group=residentsAtHome182(low.home);
      h.store=100;
      const expected=collectibleHouseholdGrainTax166(h,group,1.15);
      fiscalOpen161();tribeEconomy();
      check(expected>0&&close(h.store,100-expected),'mixed household charged twice');
      const home=lineageDwelling(low.home);
      Object.assign(low,{x:home.x,y:home.y,age:40,hunger:0,nutrition28:0,food:6,wood:4,role:0,energy:1});
      const prepare=()=>{const actions=[];autumnStoreChoice182(low,actions);return actions[0]};
      h.store=0;h.cellar=false;
      const deposit=prepare();
      check(deposit?.name==='秋粮入仓','autumn choice');
      deposit.perform();
      check(close(h.store+low.food,6)&&close(low.food,2*baselineFoodNeed(low)),'carry reserve');
      h.store=4*totalOf(group,baselineFoodNeed);
      const wood=()=>totalOf(group,p=>p.wood);
      const stock=wood(),build=prepare();
      check(build?.name==='修建地窖','cellar choice');
      build.perform();
      check(h.cellar&&close(stock-wood(),4)&&!buildCellar182(h,group),'cellar material or duplicate');
      h.store=group.length*30;
      check(!prepare(),'full store');
      h.store=0;const current=day;day=300;
      check(!prepare(),'out of season');day=current;
      const place=findBuildSite(t,'clinic'),site=makeBuilding('clinic',place.x,place.y);
      const room=urbanServiceClinic(site),point=urbanClinicPoint(site,'intake');
      Object.assign(low,point,{health:52,food:4,hunger:0});
      Object.assign(worker,point,{health:100,energy:1,role:7,hunger:0,food:2});
      s.money=10;
      check(urbanClinicVisit(low),'patient registration');
      urbanWaitLabel(worker,site,'walking','staff','intake');
      const offer=()=>{const rows=[];urbanClinicChoices(worker,rows);return rows.find(r=>r.resumeClinic)};
      check(offer()&&!room.staff.intake,'resumption without prepayment');
      worker.food=.1;check(!offer(),'food interruption');
      worker.food=2;s.money=0;check(!offer(),'budget interruption');
      s.money=10;low.health=100;check(!offer(),'empty queue interruption');
      low.health=52;day+=2;check(!offer(),'stale journey');
      return 'reserve, relief, mixed household, storage and clinic checks passed';
    }"""))
    browser.close()
    http.shutdown()
    assert not errors, errors
