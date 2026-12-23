"""Controlled tests for funded demand through enterprise response, paid delivery and assembly."""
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

      const m=livingMembers(t);
      t.knowledge.push('craft','woodcraft','farming');t.shell12=true;
      economy.firms=[];lifeBook().orders=[];t.inputRequests182=[];
      for(const p of m){
        p.wood=0;p.tools=0;p.role=0;p.loan=null;
        finance(p).job=finance(p).owner=null;
      }
      Object.assign(low,{food:5,energy:1,age:40,money:100,health:100,hunger:0,x:home.x,y:home.y});
      Object.assign(high,{money:300,age:40,health:100});
      Object.assign(h,{store:100,crop:8,work:0,spring:0});farmTerms(h).implement=null;
      s.metalTools=1;
      const offers=()=>{const a=[];farmBuyTools157(low,t,h,a);return a;};
      check(!offers().length&&!offers().length&&unmetInputs182(t,'wood')===1,'duplicate or missing request');
      day+=6;reviewInputs182(t);
      check(!unmetInputs182(t,'wood'),'expired request');
      offers();low.money=0;reviewInputs182(t);check(!unmetInputs182(t,'wood'),'unfunded request');
      low.money=100;offers();reviewInputs182(t);
      check(unmetInputs182(t,'wood')===1&&low.money===100,'quote spent money');
      const loc=findBuildSite(t,'wood');
      if(loc)makeBuilding('wood',loc.x,loc.y);
      foundFirm(t,m,'wood');
      const f=economy.firms.find(f=>f.sector==='wood');
      check(f&&f.money>0&&!f.stock,'owned timber business');
      for(const p of m)if(!finance(p).owner&&p!==low)Object.assign(p,{x:f.x,y:f.y,energy:1,health:100});
      worker.role=1;worker.health=100;worker.age=40;worker.ambition=.2;
      t.restart=day+1;recruit(t,m);
      const staff=companyJobs(f);
      check(f.inputGap182===1&&staff.includes(worker)&&staff.every(p=>p.tribeId!==t.id||p.role===1),'paid vacancy'+JSON.stringify([f.inputGap182,f.posts,staff.map(p=>[p.id,p.role,p.tribeId]),t.inputRequests182]));
      $('pane-market').classList.add('active');showEconomy('companies');
      check($('economics').textContent.includes('开工前本地求购缺口'),'missing market display');
      const employee=worker;
      Object.assign(employee,{x:f.x,y:f.y});
      const cell=cellAt(f.x,f.y);cell.wood=8;
      const wages=employee.money;
      shift(employee,f);
      check(f.stock>=1&&cell.wood<8&&employee.money>wages,'actual output and wages');
      const cash=f.money,stock=f.stock,budget=low.money;
      const action=offers()[0];check(action,'missing retail quote');
      action.perform();
      check(f.stock===stock-1&&close(f.money-cash,budget-low.money)&&f.money>cash,'cash and inventory');
      check(!unmetInputs182(t,'wood')&&!offers().length,'duplicate after payment');
      for(let i=0;i<15&&!low.wood;i++){day++;receiveRetail();}
      check(low.wood===1&&economy.origins11.totals.farmRequestsReceived182===1,'physical arrival');
      check(farmImplement(low,h)===2&&!s.metalTools&&!low.wood,'assembled with real inputs');
      const mill={id:999999,sector:'tools',tribe:t.id,inputs:0,money:100,wage:2,x:f.x,y:f.y};
      economy.firms.push(mill);f.stock=0;
      check(!v9OrderFactoryWood(mill,t)&&unmetInputs182(t,'wood')===2,'upstream request');
      f.stock=2;
      check(v9OrderFactoryWood(mill,t)&&mill.inputs===2&&!f.stock&&!unmetInputs182(t,'wood'),'upstream sale');
      // A use case not present in the game registry must form a specialization
      // with the existing skill, actual production and no new role number.
      economy.firms.pop();t.tradeDemand182=[];
      const roleCount=professions.length, use='船坞试单';
      employee.practice11={wood:6};delete employee.apprentice182;
      observeDemand182(t,'wood',use,f);observeDemand182(t,'wood',use,f);
      check(!tradeMarkets182(t,'wood').length,'same-day repeated inquiry');
      day++;observeDemand182(t,'wood',use,f);
      f.money=50;f.shifts=0;cell.wood=10;
      shift(employee,f);
      check(!employee.trade182&&employee.apprentice182.use===use,'first paid shift');
      day++;f.shifts=0;
      const pay=employee.money,initial=f.stock;
      shift(employee,f);
      const job=employee.trade182;
      check(job?.shifts===1&&close(job.wages,employee.money-pay)&&close(job.output,f.stock-initial),'earned specialization');
      check(professions.length===roleCount&&employee.role===1&&occupationName182(employee).includes(use),'numbered role mutation');
      showEconomy('companies');
      check($('economics').textContent.includes(use)&&personalAccount(employee).includes(use),'missing specialty display');
      const copy=JSON.parse(JSON.stringify(employee.trade182));
      check(tradeName182(copy)===occupationName182(employee),'serialized name');
      day+=61;reviewTrade182(employee,f);
      check(job.until===day&&occupationName182(employee)===roles[1]&&employee.tradeSkills182.length,'retirement and skills');
      return 'input market, real delivery, assembly, upstream, dynamic occupation and expiry checks passed';
    }"""))
    browser.close()
    http.shutdown()
    assert not errors, errors
