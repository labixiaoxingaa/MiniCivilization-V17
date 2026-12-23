# -*- coding: utf-8 -*-
"""生产力体检探针：累计粮食来源（采集/渔猎/田收/企业）、播种与单产、农业科技、品种选育、机械化与地力。

读取 economy 账本，包装农机判断和订单函数计数，不改变决策。
用法: python tests/diag_prod.py [seed] [target] [output] [days_csv]
"""
from pathlib import Path
import sys, threading, tempfile, time, json

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
import server
from playwright.sync_api import sync_playwright


class Quiet(server.Handler):
    def log_message(self, *args):
        pass


TRACE = r"""()=>{
  // Count the first unmet condition at each actual field decision.
  const counts=window.farmChecks={};
  const hit=key=>counts[key]=(counts[key]||0)+1;
  const check=window.farmIndustrialStatus22, order=window.farmOrder15;
  window.farmIndustrialStatus22=function(h,p,site){
    const result=check.apply(this,arguments),t=tribeOf(p);
    hit('checks');
    if(result)hit(result);
    else if(!site||p.home!==h.id||!t)hit('site');
    else if(!['farming','machinery','power','automation'].every(k=>t.knowledge.includes(k)))hit('knowledge');
    else if(!farmIndustrialGate22(t))hit('workshop');
    else if(p.hunger||p.food<2*foodNeed(p)||p.energy<.4||!p.alive)hit('personal');
    else if(farmVacancy(h)<2)hit('vacancy');
    else if(h.land?.farmRig22)hit('existing');
    else if(!(p.role===2||p.skill>=3||(p.practice11?.field||0)>=4))hit('skill');
    else if(h.crop<5||calendarDay()>calendarEnd169(48))hit('cropOrDate');
    else if(!farmKit182(p,h,site,3,2)){
      hit('materials');
      const stock=farmProviders182(p,h,site,3,2);
      const tools=totalOf(stock,q=>q.tools)>=3,wood=totalOf(stock,q=>q.wood)>=2;
      hit(tools?'woodOnly':wood?'toolsOnly':'bothMissing');
    }
    else if(!(t.farmPowerSpare22?.kwh>=FARM_POWER_COST22&&t.farmPowerSpare22.day>=day-1))hit('sparePower');
    else hit('distribution');
    return result;
  };
  window.farmOrder15=function(p,h){
    const before=p.money;
    const result=order.apply(this,arguments);
    hit('orderChecks');
    if(p.money<before)hit('ordersPaid');
    return result;
  };
}"""

SNAP = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const totals={...economy.origins11?.totals||{}};
  const pick={};
  for(const [k,v] of Object.entries(totals)){
    if(/^(food|firmfood|sownFromStore182|farmImplement|farmMetalImplement|farmSimpleAdditional157|crop$|crop:|cropHarvest|cropKept|cropSeed|sown12|eaten|fish176|game|homeStore|spoil12|study12|cropLab|soil|farmRig|farmTool|fertil|irrig|greenhouse|researchRice)/.test(k))pick[k]=r(v,2);
  }
  if(pick.crop===undefined)pick.crop=r(totals.crop||0,2);
  const V=economy.valley||{},H=V.houses||{};
  const farms={houses:0,planted:0,work:0,spring:0,summer:0,store:0,seed:0,withMig:0,accounts:0};
  const seeds={},mix={};
  for(const h of Object.values(H)){
    if(!h)continue;farms.houses++;
    farms.planted+=h.crop||0;farms.work+=h.work||0;farms.spring+=h.spring||0;farms.store+=h.store||0;farms.seed+=h.seed||0;
    if(h.crop>0)farms.withMig++;
    for(const [k,n] of Object.entries(farmSeedStock(h)))seeds[k]=(seeds[k]||0)+n;
    for(const [k,n] of Object.entries(h.land?.cropMix||{}))mix[k]=(mix[k]||0)+n;
    if(h.land?.accounts?.length)farms.accounts++;
    farms.accountsCount=(farms.accountsCount||0)+(h.land?.accounts?.length||0);
  }
  let soilSum=0,soilN=0;
  for(const p of Object.values(economy.ecology?.plots||{})){soilSum+=p.soil/Math.max(.01,p.capacity);soilN++;}
  const T=activeTribes();
  const towns=T.map(t=>{
    const s=ensureStock(t);
    return {name:t.name,pop:livingMembers(t).length,era:tribeEra(t),tech:t.knowledge.length,
      receipt:t.civilWorkshopBatch11||null,gate:farmIndustrialGate22(t),
      sparePower:t.farmPowerSpare22||null,
      agri:['automation','farming','irrigation','silos','rotation','greenhouse','biology','machinery','power','rail'].filter(k=>t.knowledge.includes(k)),
      buildings:{farm:buildings.filter(b=>b.type==='farm'&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length,workshop:buildings.filter(b=>b.type==='workshop'&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length,academy:buildings.filter(b=>b.type==='academy'&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length},
      publicFood:r(s.food,1),commons:r(t.commons?.grain||0,1),treasury:r(s.money,1),price:r(quote(t,'food')),
      research:cropResearchSummary20().programs.find(x=>x.town===t.name)||null,
      firms:economy.firms.filter(f=>f.tribe===t.id).map(f=>({sector:f.sector,stock:r(f.stock,1),output:r(f.output,1),money:r(f.money,1),profit:r(f.profit,1)}))};
  });
  const firmFood=r(totalOf(economy.firms,f=>f.sector==='food'?f.stock||0:0),1);
  return {day,pop:alive.length,births,deaths,newcomers:economy.newcomers||0,
    needPerDay:r(totalOf(alive,p=>foodNeed(p)),1),
    totals:pick,farmChecks:window.farmChecks,
    farms:{...farms,planted:r(farms.planted,1),work:r(farms.work,1),store:r(farms.store,1),seed:r(farms.seed,1)},
    seeds,mix,soilRatio:soilN?r(soilSum/soilN,3):null,soilPlots:soilN,
    stock:{personalFood:r(totalOf(alive,p=>p.food),1),houseStore:r(farms.store,1),publicFood:r(totalOf(T,t=>ensureStock(t).food),1),commonsGrain:r(totalOf(T,t=>t.commons?.grain||0),1),firmFood,personalMoney:r(totalOf(alive,p=>p.money),1)},
    industrial:typeof farmIndustrialMetrics22==='function'?farmIndustrialMetrics22():null,
    soil:typeof farmSoilSummary21==='function'?farmSoilSummary21():null,
    cropResearch:cropResearchSummary20(),
    foodOut:r(totalOf(economy.firms,f=>f.sector==='food'?f.output||0:0),1),
    towns};
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 2300
    output = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent / '_prod_probe.json'
    days = sorted(set(int(x) for x in sys.argv[4].split(','))) if len(sys.argv) > 4 else [300, 600, 900, 1200, 1500, 1800, 2100, 2300]
    days = [d for d in days if d <= target]
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('response', lambda r: errors.append(f'HTTP {r.status}: {r.url}') if r.status >= 400 else None)
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(1000)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        page.evaluate(TRACE)
        snaps = []
        t0 = time.time()
        day = lambda: page.evaluate('day')
        if not days or days[-1] != target:
            days.append(target)
        for nxt in days:
            while day() < min(nxt, target) and day() < target and page.evaluate('people.length'):
                page.evaluate('(limit)=>{for(let n=0;n<20&&people.length&&day<limit;n++)step();cancelPendingSave();}',
                              min(nxt, day() + 20))
            if day() >= nxt or day() >= target or not page.evaluate('people.length'):
                snap = page.evaluate(SNAP)
                snaps.append(snap)
                print(f"seed={seed} day={snap['day']} pop={snap['pop']} need/d={snap['needPerDay']} crop={snap['totals'].get('crop')} food={snap['totals'].get('food')}", flush=True)
        browser.close()
        http.shutdown()
    out = {'seed': seed, 'target': target, 'snaps': snaps, 'errors': errors, 'wall': round(time.time() - t0, 1), 'complete': bool(snaps and snaps[-1]['day']==target and not errors)}
    output.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    assert out['complete'], errors
    print('WALL', out['wall'], 'errors', errors, 'written', output)


if __name__ == '__main__':
    main()
