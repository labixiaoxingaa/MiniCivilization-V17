"""Controlled tests for farm labor, physical materials and workshop receipts."""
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

      const home=lineageDwelling(low.home), h=lifeBook().houses[low.home];
      const onsite={x:home.x,y:home.y,home:h.id,food:5,energy:1,age:40};
      Object.assign(low,onsite,{wood:0,tools:1});
      Object.assign(high,onsite,{wood:2,tools:2});
      for(const p of residentsAtHome182(h.id))if(p!==low&&p!==high)p.tools=p.wood=0;
      high.age=15;
      check(!farmKit182(low,h,home,3,2,true),'child contributed');
      high.age=40;high.transit10={};
      check(!farmKit182(low,h,home,3,2,true),'passenger contributed');
      high.transit10=null;
      check(!farmKit182(low,h,home,4,2,true)&&low.tools===1&&high.wood===2,'partial spend');
      check(farmKit182(low,h,home,3,2)&&high.tools===2,'preview spent');
      check(farmKit182(low,h,home,3,2,true)&&!high.wood&&!high.tools&&!low.tools,'pooled inputs');
      Object.assign(h,{crop:5,work:4,spring:0});
      farmTerms(h).implement={uses:4,metal:true};
      check(!farmImplement(low,h)&&h.land.implement.uses===4,'last unit wear');
      h.work=3;
      check(farmImplement(low,h)===1&&h.land.implement.uses===3,'overproduction');
      t.knowledge.push('craft');
      h.work=0;h.land.implement={uses:2,metal:false};s.metalTools=1;
      check(farmImplement(low,h)===1&&s.metalTools===1&&h.land.implement.uses===1,'upgrade disabled existing tool');
      h.land.implement=null;
      // Provide a local shop quote while using the actual checkout and payment.
      const seller={name:'fixture',stock:10,money:0,sales:0};
      window.retailQuote=(p,t,key)=>({f:seller,cost:2,path:[tileKey(home.x,home.y)],days:0});
      low.money=0;h.store=100;low.hunger=0;
      const offers=()=>{const a=[];farmBuyTools157(low,t,h,a);return a;};
      check(!offers().length,'order without funds');
      low.money=100;
      const action=offers()[0];check(action,'missing wood order');
      action.perform();
      check(low.wood===1&&low.money===98&&seller.stock===9&&seller.money===2,'timber payment');
      check(farmImplement(low,h)===2&&s.metalTools===0&&!low.wood,'metal assembly');
      t.knowledge.push('machinery','power','automation','farming');
      const place=findBuildSite(t,'workshop'), shop=makeBuilding('workshop',place.x,place.y);
      check(!recordCivilWorkshopBatch11(t,low,shop,1),'remote receipt');
      Object.assign(low,{x:shop.x,y:shop.y});
      check(!recordCivilWorkshopBatch11(t,low,shop,0),'empty receipt');
      check(recordCivilWorkshopBatch11(t,low,shop,1),'missing receipt');
      day++;for(const f of economy.firms)f.output=0;
      check(farmIndustrialGate22(t),'lost workshop proof');
      // Isolate installation from the power grid with a local feeder fixture.
      Object.assign(low,{x:home.x,y:home.y,role:2,hunger:0,food:3,energy:1,tools:1,wood:0});
      Object.assign(high,{tools:2,wood:2});
      h.work=0;h.land.workers={};
      t.farmPowerSpare22={day,kwh:0,stations:[home.id]};
      check(!farmOperate22(low,h)&&high.tools===2,'unfunded install');
      t.farmPowerSpare22.kwh=FARM_POWER_COST22;
      high.tools=1;
      farmOrder15(low,h);
      check(low.tools===2&&low.money===96&&seller.stock===8,'pooled parts shortfall');
      check(farmOperate22(low,h)?.mode==='install'&&!high.tools&&!low.tools&&!high.wood&&!h.work,'assembly');
      check(!farmOperate22(low,h),'unpowered operation');
      day++;check(close(farmCharge22(h,t,1.1),1.1),'charge');
      workField(low,h);
      check(h.work===3&&h.land.workers[low.id]===1&&!h.land.farmRig22.charge,'actual powered shift');
      farmCharge22(h,t,1.1);
      check(!farmOperate22(low,h),'double power shift');
      h.land.farmRig22.uses=0;high.tools=.5;high.wood=1;day++;
      check(farmOperate22(low,h)?.mode==='service'&&!high.tools&&!high.wood&&h.work===3,'maintenance');
      shop.type='house';
      check(!farmIndustrialGate22(t),'lost workshop still qualified');
      return 'farm equipment, labor and workshop checks passed';
    }"""))
    browser.close()
    http.shutdown()
    assert not errors, errors
