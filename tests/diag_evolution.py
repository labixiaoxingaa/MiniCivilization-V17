# -*- coding: utf-8 -*-
"""经济演化诊断：验证用户提出的六大现实诉求在长跑中是否真实发生。

诉求映射：
  1) 职业随时代/需求诞生新职业   -> professions 是否固定 10 个、role 种类是否随时间增加
  2) 职业创造的利润可见          -> 各企业部门营收/利润、矿工产出 metal 的最终去向
  3) 矿多部落卖给矿少部落        -> barter/publicSale 真实成交次数、metal 在部落间流动
  4) 国库慢慢变多                -> 部落 stock.money 随时间趋势
  5) 物价/工资会变               -> t.prices.food 与 wageFor 随时代变化
  6) 人口越来越多                -> pop/births/deaths 随时间趋势

只读主代码，运行时注入计数器，不改游戏源文件。
用法: python tests/diag_evolution.py [seed] [target_days] [output] [backup_or_dot] [start-end]
最后两个参数用于对照源文件和按聚落逐日追踪粮食。当前源码可用 . 表示。
"""
from pathlib import Path
import sys, threading, tempfile, time, json
import shutil

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
import server
from playwright.sync_api import sync_playwright


class Quiet(server.Handler):
    def log_message(self, *args):
        pass


# 运行时计数：包装贸易/采矿/企业函数，记录真实调用与产出
INJECT = r"""()=>{
  window.__ev={barterAttempt:0,barterOk:0,publicSaleAttempt:0,publicSaleOk:0,
    dealFound:0,dealDone:0,tradeGoodSeen:{},
    tradeDeals:0,mineCalls:0,mineMetal:0,castTools:0,
    firmSectorSeen:{},priceSamples:{},wageSamples:[],errors:[],duplicateMetabolism:0,maxMealsPerDay:0};
  const daily=window.__ev.daily={careNeeded:0,ill:0,localClinic:0,eligible:0,workdays:0,duplicateWork:0,missedMeals:0,residentDays:0};
  const work=window.projectWork,lastWork=new Map();
  const choose=window.rememberChoice;
  daily.careChoices={};
  daily.foodChoices={};
  const register=window.crossKinRegisterBirth24, born=new Set();
  window.crossKinRegisterBirth24=function(child){
    born.add(child.id);
    return register.apply(this,arguments);
  };
  window.birthCohort=()=>{
    const survivors=[...born].map(id=>registry.get(id)).filter(p=>p?.alive);
    const adults=survivors.filter(p=>p.age>=30);
    return {registered:born.size,surviving:survivors.length,adult:adults.length,
            parents:adults.filter(p=>p.children.some(id=>born.has(id))).length};
  };
  const payroll=window.settlePublicPayroll182;
  daily.payroll={paid:0,workers:0,unverified:0,construction:0};
  window.settlePublicPayroll182=function(t,m,s){
    const before=t.construction, cash=s.money, stats=daily.payroll;
    const result=payroll.apply(this,arguments);
    stats.construction+=t.construction-before;
    stats.paid+=cash-s.money;
    for(const p of m)if(p.bill?.day===day&&p.bill.wage>0){
      stats.workers++;
      if(typeof publicWorkReceipt182==='function'&&!(p.publicWork182?.day===day&&p.publicWork182.town===t.id&&p.publicWork182.settled))stats.unverified++;
    }
    return result;
  };
  daily.phases={};
  const farm=daily.farming={plots:0,sown:0,gross:0,seed:0,labor:0,downtime:0,overflow:0};
  const settle=window.farmSettlement;
  window.farmSettlement=function(h){
    const prev=h.land?.accounts?.[0], power=h.land?.farmPowered22;
    const idle=(power?.springDowntime||0)+(power?.summerDowntime||0);
    const result=settle.apply(this,arguments), a=h.land?.accounts?.[0];
    if(a&&a!==prev&&a.day===day){
      farm.plots++;farm.sown+=a.crop;farm.gross+=a.gross;farm.seed+=a.seed;
      farm.labor+=Object.values(a.workers).reduce((v,n)=>v+n,0)+idle;
      farm.downtime+=idle;
      if(a.spring>a.crop||a.summer>a.crop)farm.overflow++;
    }
    return result;
  };
  daily.autumn={deposits:0,grain:0,cellars:0,errors:0};
  const prep=window.autumnStoreChoice182;
  if(prep)window.autumnStoreChoice182=function(p,choices){
    const n=choices.length;
    prep.apply(this,arguments);
    if(choices.length===n)return;
    const action=choices.at(-1),run=action.perform;
    if(action.name==='采集冬粮')return;
    action.perform=()=>{
      const h=lifeBook().houses[p.home],m=residentsAtHome182(p.home);
      const wood=()=>totalOf(m,q=>q.wood);
      const before=wood(),food=p.food,store=h.store,cellar=h.cellar;
      const r=run(),a=daily.autumn;
      if(action.name==='秋粮入仓'){
        const delta=h.store-store;
        if(delta>0){a.deposits++;a.grain+=delta;}
        if(delta<0||Math.abs(p.food+delta-food)>1e-7||delta>0&&!commuteOnSite(p,lineageDwelling(p.home)))a.errors++;
      }else if(!cellar&&h.cellar){
        a.cellars++;
        if(Math.abs(before-wood()-4)>1e-7)a.errors++;
      }
      return r;
    };
  };
  const phase=window.residentPhase182;
  window.residentPhase182=function(turn){
    const p=turn?.p,n=p?.todayActions.length,food=p?.food,need=p&&foodNeed(p);
    const result=phase.apply(this,arguments);
    if(p&&p.todayActions.length>n){
      const a=p.todayActions.at(-1).action;
      const r=daily.phases[a]??={count:0,short:0,twoDays:0};
      r.count++;
      if(food+1e-8<need)r.short++;
      if(food+1e-8>=2*need)r.twoDays++;
    }
    return result;
  };
  daily.mealGaps={};
  // Optional detailed window, selected by CLI. Keep only town-day totals.
  const trace=window.__ev.foodWindow=[];
  const rows=new Map();
  function foodRow(t){
    if(!t||!window.traceRange||day<traceRange[0]||day>traceRange[1])return;
    const key=day+'/'+t.id;
    if(!rows.has(key)){
      const row={day,id:t.id,miss:0,shortfall:0,ordered:0,offers:0,estateTax:0};
      rows.set(key,row);trace.push(row);
    }
    return rows.get(key);
  }
  const purchase=window.orderPublicGrain;
  window.orderPublicGrain=function(t){
    const ok=purchase.apply(this,arguments),r=foodRow(t);
    if(r){r.offers++;if(ok)r.ordered++;}
    return ok;
  };
  const estate=window.transferEstate;
  window.transferEstate=function(p,heir){
    const t=heir&&tribeOf(heir),r=foodRow(t),before=t?.stock?.money||0;
    const result=estate.apply(this,arguments);
    if(r)r.estateTax+=(t.stock?.money||0)-before;
    return result;
  };
  const eat=window.meal28;
  window.meal28=function(p,demand){
    if(p.food+1e-8<demand){
      const t=tribeOf(p),h=lifeBook().houses[p.home];
      const w=foodRow(t);
      if(w){w.miss++;w.shortfall+=demand-p.food;}
      const row=daily.mealGaps[t?.id||0]??={miss:0,repeat:0,child:0,homeStock:0,publicStock:0,travelling:0,actions:{}};
      row.miss++;
      if(p.hunger)row.repeat++;
      if(p.age<30)row.child++;
      if(h?.store>=demand-p.food)row.homeStock++;
      if(t?.stock?.food>=demand-p.food)row.publicStock++;
      if(arguments[2]||p.transit10||lineageInTransit(p))row.travelling++;
      row.actions[p.activity]=(row.actions[p.activity]||0)+1;
    }
    return eat.apply(this,arguments);
  };
  const staff=daily.clinicStaff={offered:0,accepted:0,started:0,waitingDays:0,unfundedDays:0,blocked:0,arrived:0,walking:0,alternatives:{}};
  const duty=window.urbanClinicDuty;
  window.urbanClinicDuty=function(p){
    staff.accepted++;
    const ok=duty.apply(this,arguments);
    if(ok)staff.started++;
    else if(['blocked','arrived','walking'].includes(p.clinicJourney?.status))staff[p.clinicJourney.status]++;
    return ok;
  };
  window.rememberChoice=function(p,chosen,options){
    const row=daily.foodChoices[chosen.name]??={count:0,fed:0,twoDays:0};
    row.count++;
    const need=foodNeed(p);
    if(p.food+1e-8>=need)row.fed++;
    if(p.food+1e-8>=2*need)row.twoDays++;
    if(options.some(c=>c.name==='医馆值班')){
      staff.offered++;
      staff.alternatives[chosen.name]=(staff.alternatives[chosen.name]||0)+1;
    }
    if(options.some(c=>c.name==='疗养')){
      const counts=daily.careChoices;
      counts[chosen.name]=(counts[chosen.name]||0)+1;
    }
    return choose.apply(this,arguments);
  };
  window.projectWork=function(p,t){
    const j=t.project,before=j?.done;
    const result=work.apply(this,arguments);
    if(j&&j.done>before){
      if(lastWork.get(p.id)===day)daily.duplicateWork++;
      lastWork.set(p.id,day);daily.workdays++;
    }
    return result;
  };
  window.sampleCivilDay=()=>{
    if(window.traceRange&&day>=traceRange[0]&&day<=traceRange[1]){
      for(const t of tribes){
        const a=people.filter(p=>p.alive&&p.tribeId===t.id);
        const homes=[...new Set(a.map(p=>p.home))];
        const sellers=economy.firms.filter(f=>f.sector==='food'&&f.tribe===t.id);
        Object.assign(foodRow(t),{pop:a.length,need:totalOf(a,baselineFoodNeed),
          personal:totalOf(a,p=>p.food),pantry:totalOf(homes,id=>lifeBook().houses[id]?.store||0),
          firms:totalOf(sellers,f=>f.stock),bulk:sellers.filter(f=>f.stock>=5).length,
          grain:t.stock?.food||0,common:t.commons?.grain||0,cash:t.stock?.money||0,
          price:t.prices?.food||1.5,season:calendarSeason169(),drought,plague,
          cold:!lifeBook().winter||lifeBook().winter.done?0:lifeBook().winter.extreme?2:1});
      }
    }
    for(const b of buildings)if(b.type==='clinic'){
      const s=economy.urbanServices?.sites?.[b.id];
      if(!s)continue;
      const offer=urbanRoomEmployment(b,s,'intake');
      if(!offer.queue.length)continue;
      staff.waitingDays++;
      if((clinicAuthority(b)?.stock?.money||0)<offer.stipend)staff.unfundedDays++;
    }
    for(const p of people)if(p.alive){
      daily.residentDays++;
      const meal=p.lastMeal28;
      if(meal?.day===day&&meal.eaten+1e-8<meal.required)daily.missedMeals++;
      if(p.ill11>0)daily.ill++;
      if(p.health<85){
        daily.careNeeded++;
        if(clinicSites(p).length)daily.localClinic++;
        if(clinicChoiceAvailable(p))daily.eligible++;
      }
    }
  };
  const age=window.civilAgeResident169;const ageDay=new Map();
  window.civilAgeResident169=function(p){
    if(ageDay.get(p.id)===day)window.__ev.duplicateMetabolism++;
    ageDay.set(p.id,day);return age.apply(this,arguments);
  };
  const wrap=(name,key)=>{const o=window[name];if(typeof o!=='function'){window.__ev['miss_'+name]=1;return;}
    window[name]=function(){window.__ev[key]++;const r=o.apply(this,arguments);return r;};};
  if(typeof window.findResourceDeal182==='function'){
    const o=window.findResourceDeal182;window.findResourceDeal182=function(){const r=o.apply(this,arguments);if(r){window.__ev.dealFound++;window.__ev.tradeGoodSeen[r.key]=(window.__ev.tradeGoodSeen[r.key]||0)+1;}return r;};
  }else window.__ev.miss_findResourceDeal182=1;
  if(typeof window.executeResourceTrade182==='function'){
    const o=window.executeResourceTrade182;window.executeResourceTrade182=function(a,b){
      const before=[a,b].map(t=>({money:t.stock?.money||0,food:t.stock?.food||0,wood:t.stock?.wood||0,metal:t.stock?.metal||0}));
      const r=o.apply(this,arguments);
      if(r){
        window.__ev.dealDone++;
        const i=r.ex===a?0:1,j=1-i;
        const diff=(x,y)=>Math.abs(x-y)>1e-7;
        const after=[a,b].map(t=>t.stock);
        if(diff(before[0].money+before[1].money,after[0].money+after[1].money)||diff(before[i][r.key]-after[i][r.key],r.n)||diff(before[j][r.key],after[j][r.key]))window.__ev.errors.push({day,key:r.key,reason:'dispatch conservation'});
      }
      return r;
    };
  }else window.__ev.miss_executeResourceTrade182=1;
  return true;
}"""

SNAP = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const roleCounts={};for(const p of alive)roleCounts[p.role]=(roleCounts[p.role]||0)+1;
  const roleKinds=Object.keys(roleCounts).length;
  const tribes=activeTribes();
  const treasury=tribes.reduce((a,t)=>a+(t.stock?.money||0),0);
  const metal=tribes.reduce((a,t)=>a+(t.stock?.metal||0),0);
  const metalTools=tribes.reduce((a,t)=>a+(t.stock?.metalTools||0),0);
  const tribalFood=tribes.reduce((a,t)=>a+(t.stock?.food||0),0);
  const prices={};for(const t of tribes){prices.food=(prices.food||0)+(t.prices?.food||0);prices.wood=(prices.wood||0)+(t.prices?.wood||0);prices.tools=(prices.tools||0)+(t.prices?.tools||0);}
  const nt=Math.max(1,tribes.length);for(const k in prices)prices[k]=r(prices[k]/nt);
  // 企业部门与利润
  const sectors={};for(const f of economy.firms){const s=f.sector||'?';sectors[s]=(sectors[s]||0)+1;}
  const firmProfit={};for(const f of economy.firms){firmProfit[f.sector]=(firmProfit[f.sector]||0)+(f.profit||0);}
  // 部落间贸易
  let flows={};try{flows=(tradeBook12().flows)||{};}catch(e){}
  const tradeLedger=tradeBook12().publicTrade182||{};
  const pending={};for(const j of transport.loads.filter(j=>j.publicTrade182))pending[j.resource]=(pending[j.resource]||0)+j.amount;
  const cargoBalance=Object.entries(tradeLedger.sent||{}).every(([k,n])=>Math.abs(n-(tradeLedger.received?.[k]||0)-(pending[k]||0))<1e-6);
  // 工资样本
  const staple=prices.food||1.5;
  const ev=window.__ev||{}, groups=householdGroups();
  const towns=tribes.map(t=>{
    const m=livingMembers(t),metro=t.modern16?.metro17?.month||{},fiscal=fiscalBrief161(t);
    const food=foodSupply28(t,m), residents=m.filter(p=>p.home&&groups.has(p.home));
    return {id:t.id,name:t.name,capital:politicalSovereign25(t),kind:polityStatus24(t,m).kind,
      pop:m.length,housed:residents.length,treasury:t.stock?.money||0,fiscalFloor:fiscal.floor,coverage:food.coverage,
      reserves:food.reserveDays,gdp:metro.gdp||0,water:metro.water||0,power:metro.power||0,
      trips:metro.rides||0,lessons:metro.lessons||0,culturalVisits:metro.guests||0,
      era:era16(t),knowledge:t.knowledge.slice(),frontier:researchTrace19(t,'machinery'),
      careDays:t.careDemand182?.days||0,medicine:researchTrace19(t,'medicine'),
      buildings:Object.fromEntries(['farm','workshop','academy','clinic','school'].map(key=>[key,buildings.filter(b=>b.type===key&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length])),
      construction:t.construction,wood:t.stock?.wood||0,publicFood:t.stock?.food||0,
      project:t.project?{type:t.project.type,wood:t.project.wood,done:t.project.done,need:t.project.need,start:t.project.start}:null,
      decisions:m.reduce((a,p)=>{for(const row of p.todayActions||[])a[row.action]=(a[row.action]||0)+1;return a;},{}),
      receipts:t.fiscal161?.rows?.slice(-30).reduce((n,row)=>n+row.personal+row.corporate,0)||0};
  }).sort((a,b)=>b.pop-a.pop);
  const countries={};for(const t of towns)countries[t.capital??t.id]=(countries[t.capital??t.id]||0)+t.pop;
  const invalidResidents=alive.filter(p=>!Number.isFinite(p.money)||p.money< -1e-7||!Number.isFinite(p.food)||p.food< -1e-7||!Number.isFinite(p.health)).length;
  const invalidStocks=tribes.filter(t=>['money','food','wood','metal'].some(k=>!Number.isFinite(t.stock?.[k]??0)||(t.stock?.[k]??0)< -1e-7)).length;
  return {
    day,pop:alive.length,births,deaths,tech:techDiscoveries,towns,largestCountry:Math.max(0,...Object.values(countries)),
    invalidResidents,invalidStocks,overcrowded:[...groups].filter(([id,m])=>m.length>homeSize(lineageDwelling(id))).length,
    daily:window.__ev.daily,clinic:economy.urbanServices?.totals||{},
    occupations:(economy.trades182||[]).map(row=>({...row,name:tradeName182(row),active:alive.filter(p=>
      p.trade182?.key===row.key&&p.trade182.use===row.use&&p.trade182.until==null&&p.finance?.job===p.trade182.firm).length})),
    agriculture:{...farmIndustrialMetrics22(),...Object.fromEntries(
      ['food','firmfood','crop','eaten','farmMetalImplement','farmImplementWork','farmSimpleAdditional157','spoil12','sownFromStore182','farmWoodOrders182','farmToolOrders157',
       'millRequests182','farmRequests182','farmRequestsPaid182','farmRequestsReceived182','millRequestsPaid182',
       'tradeReturns182','tradeDispatches182','inputPostDays182','inputHires182','inputOpenings182','inputOutput182wood','inputOutput182tools']
      .map(k=>[k,r(economy.origins11?.totals?.[k]||0)]))},
    utilities:Object.fromEntries(['waterDelivered','wasteHandled','sewageHandled','powerDelivered','wages'].map(k=>[k,economy.utilities10?.[k]||0])),
    lessonSeats:economy.education145?.lessonSeats||0,patientsServed:commuteDemandBook().treated||0,
    industry:tribes.map(t=>({id:t.id,flows:t.modern16?.totals||{}})),
    tribes:tribes.length,roleKinds,roleCounts,
    treasury:r(treasury,1),metal:r(metal,1),metalTools:r(metalTools,1),tribalFood:r(tribalFood,1),
    prices,staple,firmCount:economy.firms.length,sectors,firmProfit,
    tradeCount:trades,tradeFlows:flows,tradeLedger,pending,cargoBalance,duplicateMetabolism:ev.duplicateMetabolism,conservationErrors:ev.errors,
    deathCauses:lineagePopulationBook().deathCauses,starved:lineagePopulationBook().deathCauses.hunger||0,
    starvedThisYear:lifeBook().starved,winter:lifeBook().winter||null,drought,plague,
    avgSocial:r(totalOf(alive,p=>p.social)/Math.max(1,alive.length)),housing:housing(),
    cohort:birthCohort(),newcomers:economy.newcomers||0,healthy:alive.filter(p=>p.health>=75).length,
    dealFound:ev.dealFound||0,dealDone:ev.dealDone||0,tradeGoodSeen:ev.tradeGoodSeen||{},
    exports:r(tribes.reduce((a,t)=>a+(t.exports||0),0),1),
    imports:r(tribes.reduce((a,t)=>a+(t.imports||0),0),1),
    miss:{'f':ev.miss_findResourceDeal182||0,'e':ev.miss_executeResourceTrade182||0},
    famReady:(typeof familyReadinessTrace142==='function')?familyReadinessTrace142():null
  };
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 1200
    output = Path(sys.argv[3]) if len(sys.argv)>3 else Path(__file__).resolve().parent / 'diag_evolution_report.json'
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        # Optionally replay a partial source backup with the same instrumentation.
        if len(sys.argv)>4 and sys.argv[4]!='.':
            backup=Path(sys.argv[4])
            if not (backup/'index.html').is_file():
                raise ValueError('Expected a source backup containing index.html')
            server.ROOT=Path(tmp)/'source'
            server.ROOT.mkdir()
            for item in root.iterdir():
                if item.suffix in {'.js','.css','.html'} and item.is_file():
                    saved=backup/item.name
                    shutil.copyfile(saved if saved.is_file() else item,server.ROOT/item.name)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('response', lambda r: errors.append(f'HTTP {r.status}: {r.url}') if r.status >=400 else None)
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(1000)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        page.evaluate(INJECT)
        if len(sys.argv)>5:
            start,end=map(int,sys.argv[5].split('-'))
            if not 3<=start<=end<=target:
                raise ValueError('Expected a trace interval within days 3 through target')
            page.evaluate('range=>{window.traceRange=range}', [start,end])
        snaps = []
        t0 = time.time()
        next_mark = 0
        while page.evaluate('day') < target and page.evaluate('people.length') > 0:
            page.evaluate('(limit)=>{for(let n=0;n<25&&people.length&&day<limit;n++){step();sampleCivilDay();}cancelPendingSave();}', target)
            cur = page.evaluate('day')
            if cur >= next_mark or cur >= target or not page.evaluate('people.length'):
                snaps.append(page.evaluate(SNAP))
                next_mark = cur + 100
                print(f"seed={seed} day={cur} population={snaps[-1]['pop']} largest={snaps[-1]['towns'][0]['pop'] if snaps[-1]['towns'] else 0}",flush=True)
                output.write_text(json.dumps({'seed':seed,'target':target,'snaps':snaps,'errors':errors,'complete':False},ensure_ascii=False,indent=2),encoding='utf-8')
        window_rows=page.evaluate('window.__ev.foodWindow')
        browser.close()
        http.shutdown()
    out = {'seed': seed, 'target': target, 'snaps': snaps, 'errors': errors, 'wall': round(time.time() - t0, 1), 'complete': True}
    if window_rows:
        out['foodWindow']=window_rows
    output.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    last = snaps[-1] if snaps else {}
    print(f"seed={seed} day={last.get('day',0)} wall={out['wall']}s errors={errors}")
    print(f"{'day':>5} {'pop':>4} {'brt':>4} {'det':>4} {'trib':>4} {'tech':>4} {'roleK':>5} {'treas':>7} {'metal':>6} {'tools':>5} {'food':>6} {'pFood':>5} {'firms':>5} {'trades':>6}")
    for s in snaps:
        print(f"{s['day']:>5} {s['pop']:>4} {s['births']:>4} {s['deaths']:>4} {s['tribes']:>4} {s['tech']:>4} {s['roleKinds']:>5} {s['treasury']:>7} {s['metal']:>6} {s['metalTools']:>5} {s['tribalFood']:>6} {s['prices']['food']:>5} {s['firmCount']:>5} {s['tradeCount']:>6}")
    print('\n=== 终态 ===')
    print('roleCounts:', dict(sorted(last.get('roleCounts', {}).items(), key=lambda x: str(x[0]))))
    print('sectors:', last.get('sectors'), 'firmProfit:', last.get('firmProfit'))
    print('prices:', last.get('prices'))
    print('tradeFlows:', json.dumps(last.get('tradeFlows', {}), ensure_ascii=False)[:1200])
    print('famReady:', last.get('famReady'))
    print('deathCauses:',last.get('deathCauses'), 'starved:',last.get('starved'), 'duplicateMetabolism:',last.get('duplicateMetabolism'))
    print('tradeLedger:',last.get('tradeLedger'), 'pending:',last.get('pending'), 'cargoBalance:',last.get('cargoBalance'), 'conservationErrors:',last.get('conservationErrors'))
    assert not last['daily']['duplicateWork'], last['daily']
    assert not errors and not last.get('duplicateMetabolism') and not last.get('conservationErrors') and last.get('cargoBalance'), last
    assert last.get('day')==target and last.get('pop',0)>0 and not last.get('invalidResidents') and not last.get('invalidStocks'), last
    print('\nREPORT_WRITTEN:', output)


if __name__ == '__main__':
    main()
