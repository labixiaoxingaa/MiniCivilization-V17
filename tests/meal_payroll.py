"""Controlled transaction tests. Use diag_evolution for natural outcomes."""
import tempfile
import threading
from pathlib import Path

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
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      $('seed').value=2026;$('initial').value=80;$('worldSize').value=96;init();running=false;
      step();step();cancelPendingSave();
      const p=people.find(q=>q.age>=30&&tribeOf(q)&&lineageDwelling(q.home)&&lifeBook().houses[q.home]);
      const t=tribeOf(p),s=ensureStock(t),home=lineageDwelling(p.home),h=lifeBook().houses[p.home];
      day++;
      Object.assign(p,{x:home.x,y:home.y,energy:1,food:0,todayActions:[],nutrition28:0});
      const need=foodNeed(p);
      h.store=need;
      act(p,config(),null,false,'day');
      check(p.activity==='回家领粮'&&Math.abs(p.food-need)<1e-8&&h.store===0,'pickup conservation');
      p.food=2*need;
      check(!civilAvailability(p).includes('乞讨'),'two days in hand');
      p.food=0;h.store=1;p.transit10={};
      check(!pantryChoice28(p,true)&&h.store===1,'in transit');
      delete p.transit10;
      h.store=0;
      const shop={id:99998,name:'test',sector:'food',tribe:t.id,x:p.x,y:p.y,stock:2,sales:0,money:0};
      const price=quote(t,'food');
      economy.firms.push(shop);
      p.money=0;
      check(!onsiteFoodOffer28(p,t),'unaffordable shop');
      p.money=price;
      const orders=lifeBook().orders.length;
      act(p,config(),null,false,'day');
      check(p.activity==='现场购粮'&&shop.stock===1&&p.food===1,'onsite receipt');
      check(p.money===0&&shop.money===price&&shop.sales===price,'onsite payment');
      check(lifeBook().orders.length===orders,'duplicate shipment');
      p.food=0;p.money=price*3;
      if(!t.knowledge.includes('trade'))t.knowledge.push('trade');
      check(!exchange(p,[],'food',5)&&lifeBook().orders.length===orders&&p.money===price*3,
            'urgent exchange must not settle for a shipment');
      p.bill={day,wage:0};p.todayActions=[{action:'建设城镇'},{action:'工作'}];
      finance(p).paid=0;s.money=10000;t.report={day,wages:0};
      const before=s.money+p.money,construction=t.construction;
      const settle=()=>settlePublicPayroll182(t,[p],s);
      settle();
      check(!p.bill.wage,'intent alone paid');
      recordPublicWork182(p,t,'建设城镇');
      check(!publicWorkReceipt182(p,{id:-1}),'wrong town');
      settle();
      const paid=p.bill.wage;
      check(paid>0&&Math.abs(before-s.money-p.money)<1e-8,'cash conservation');
      recordPublicWork182(p,t,'采矿');settle();
      check(t.report.wages===paid&&t.construction===construction,'duplicate wage or construction');
      day++;p.bill={day,wage:0};finance(p).paid=0;settle();
      check(!p.bill.wage,'stale receipt');
      return 'meal and payroll checks passed';
    }"""))
    browser.close()
    http.shutdown()
    assert not errors, errors
