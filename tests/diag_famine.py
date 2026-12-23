# -*- coding: utf-8 -*-
"""旱灾死亡诊断：逐人死亡明细 + 每 N 天各镇粮食/财政明细。
用法: python tests/diag_famine.py [seed] [target] [out] [start-step end] 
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


INJECT = r"""()=>{
  window.__fm={deaths:[],days:[]};
  const death=window.lineagePopulationDeath;
  window.lineagePopulationDeath=function(p,cause){
    try{
      const t=tribeOf(p)||{};
      const h=lifeBook().houses[p.home];
      const q=p.home!=null?registry.get(h?.owner):null;
      if(window.__fm.deaths.length<400)window.__fm.deaths.push({day,id:p.id,name:p.name,age:p.age,home:p.home,
        cause,hunger:p.hunger,food:p.food,money:p.money,houseStore:h?.store??null,houseN:p.home!=null?members(p).length:null,
        tribe:t.id??null,townPop:t.id?livingMembers(t).length:null,townFood:t.stock?.food??null,townMoney:t.stock?.money??null,
        price:t.id?(t.prices?.food??null):null,role:p.role,health:p.health,skill:p.skill});
    }catch(e){}
    return death.apply(this,arguments);
  };
}"""

SNAP = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const out={day,drought,plague,pop:people.filter(p=>p.alive).length,
    deaths:lineagePopulationBook().deathCauses,towns:[]};
  for(const t of activeTribes()){
    const m=livingMembers(t),s=ensureStock(t),f=fiscalCushion161(t,m);
    const need=totalOf(m,baselineFoodNeed);
    const homes=[...new Set(m.map(p=>p.home).filter(x=>x!=null))];
    const store=totalOf(homes,id=>lifeBook().houses[id]?.store||0);
    const firms=totalOf(economy.firms.filter(x=>x.tribe===t.id&&x.sector==='food'),x=>x.stock);
    const kids=m.filter(p=>p.age<30).length;
    out.towns.push({id:t.id,name:t.name,pop:m.length,kids,need:r(need),price:r(quote(t,'food')),
      treasury:r(s.money),floor:r(f),publicFood:r(s.food),commons:r(t.commons?.grain||0),
      personalFood:r(totalOf(m,p=>p.food)),store:r(store),firmFood:r(firms),
      personalMoney:r(totalOf(m,p=>p.money)),moneyMed:r([...m].map(p=>p.money).sort((a,b)=>a-b)[Math.floor(m.length/2)]||0),
      reserveDays:r(foodSupply28(t,m).reserveDays),coverage:r(foodSupply28(t,m).coverage),
      budget:t.budget,grainBudget:budgets[t.budget??1]?.grain,
      hungry:m.filter(p=>p.food<foodNeed(p)).length,hunger2:m.filter(p=>p.hunger>=2).length,
      foodLt2:m.filter(p=>p.food<2).length,
      bld:Object.fromEntries(['farm','workshop','academy','clinic','school','house'].map(k=>[k,buildings.filter(b=>b.type===k&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length]))});
  }
  return out;
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2028
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 1850
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent / '_famine_probe.json'
    start = int(sys.argv[4]) if len(sys.argv) > 4 else 1550
    step = int(sys.argv[5]) if len(sys.argv) > 5 else 5
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(1000)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        page.evaluate(INJECT)
        t0 = time.time()
        days = []
        d = start
        while d < target:
            days.append(d)
            d += step
        days.append(target)
        day = lambda: page.evaluate('day')
        for nxt in days:
            while day() < nxt and page.evaluate('people.length'):
                page.evaluate('(limit)=>{for(let n=0;n<20&&people.length&&day<limit;n++)step();cancelPendingSave();}', nxt)
            if day() >= nxt or not page.evaluate('people.length'):
                s = page.evaluate(SNAP)
                fm = page.evaluate('({deaths:window.__fm.deaths})')
                s['deathLog'] = list(fm['deaths'])
                outd = {'seed': seed, 'target': target, 'snaps': [], 'errors': errors}
                if out.exists():
                    old = json.loads(out.read_text(encoding='utf-8'))
                    old['snaps'] = [x for x in old['snaps'] if x['day'] < s['day']]
                    old['snaps'].append(s)
                    outd = old
                else:
                    outd['snaps'] = [s]
                outd['errors'] = errors
                out.write_text(json.dumps(outd, ensure_ascii=False, indent=1), encoding='utf-8')
                print('d%d pop%d deaths%s' % (s['day'], s['pop'], s['deaths']), flush=True)
        browser.close()
        http.shutdown()
    print('DONE errors', errors, 'wall %.0fs' % (time.time() - t0))


if __name__ == '__main__':
    main()
