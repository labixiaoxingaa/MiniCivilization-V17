# -*- coding: utf-8 -*-
"""Long-run probe of town food accounts, household stores, firms and climate.

Read-only diagnostic: injects no game changes, samples the live state at the
requested days. Usage: python tests/diag_reserve.py [seed] [target] [out] [days,csv]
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


PROBE = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const v=lifeBook(), totals=roots11().totals||{};
  const keep={};for(const [k,n] of Object.entries(totals)){
    if(!isFinite(n))continue;
    if(/crop|eaten|firm|home|store|spoil|forage|food|relief|grant|harvest|farm|trade|lesson|school|meat|pasture|wage|salary|tax|procur/i.test(k))keep[k]=Math.round(n*100)/100;
  }
  const town=t=>{
    const m=livingMembers(t),s=ensureStock(t),adults=m.filter(p=>p.age>=30);
    const money=adults.map(p=>p.money).sort((a,b)=>a-b);
    const homes=[...new Set(m.map(p=>p.home).filter(Boolean))];
    let store=0,seed=0,crop=0,work=0;const houses=[];
    for(const id of homes){
      const h=v.houses[id];if(!h)continue;
      store+=h.store||0;seed+=h.seed||0;crop+=h.crop||0;work+=h.work||0;
      const b=buildings.find(b=>b.id===id);
      const acc=h.land?.accounts?.[0];
      houses.push({id,n:(residentsAtHome182(id)||[]).length,store:r(h.store),seed:h.seed||0,crop:h.crop||0,work:h.work||0,
        farm:b?.type==='farm',cellar:!!h.cellar,value:r(h.land?.value||0),
        last:acc?{year:acc.year,gross:r(acc.gross),keep:r(acc.keep),levy:r(acc.levy),rent:r(acc.rent),purchase:r(acc.purchase),seed:r(acc.seed),spring:acc.spring,summer:acc.summer,crop:acc.crop,stress:r(acc.stress)}:null});
    }
    const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='food').map(f=>({id:f.id,name:f.name,stock:r(f.stock),money:r(f.money),inputs:f.inputs,posts:f.posts,shifts:f.shifts,wage:f.wage,output:r(f.output),sales:r(f.sales),profit:r(f.profit),postsTotal:f.posts}));
    const roles={};for(const p of adults)roles[p.role]=(roles[p.role]||0)+1;
    const jobless=adults.filter(p=>!p.finance?.job&&!p.finance?.owner).length;
    return {id:t.id,name:t.name,pop:m.length,adults:adults.length,kids:m.length-adults.length,roles,jobless,
      moneySum:r(totalOf(adults,p=>p.money)),moneyMed:r(money[Math.floor(money.length/2)]||0),moneyRich:r(money.at(-1)||0),moneyPoor:r(money[0]||0),
      farmB:buildings.filter(b=>b.type==='farm'&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length,
      homes:homes.length,store:r(store),seed,crop,work,firms,stock:{food:r(s.food),money:r(s.money),wood:r(s.wood),metal:r(s.metal)},common:r(t.commons?.grain||0),policy:t.commons?.policy,
      price:t.prices?.food,coverage:r(s.foodSupply28?.coverage,3),reserve:r(s.foodSupply28?.reserveDays,2),project:t.project?{type:t.project.type,done:t.project.done,need:t.project.need,start:t.project.start}:null,
      report:t.report?{day:t.report.day,wages:r(t.report.wages),procurement:r(t.report.procurement),tax:r(t.report.tax)}:null,
      houses:houses.sort((a,b)=>b.store-a.store)};
  };
  const alive=people.filter(p=>p.alive);
  const firmAll={};for(const f of economy.firms){const k=(f.tribe)+':'+f.sector;const row=firmAll[k]??={n:0,stock:0,money:0,shifts:0,output:0,sales:0,profit:0};row.n++;row.stock+=f.stock||0;row.money+=f.money||0;row.shifts+=f.shifts||0;row.output+=f.output||0;row.sales+=f.sales||0;row.profit+=f.profit||0;}
  for(const row of Object.values(firmAll))for(const k of ['stock','money','output','sales','profit'])row[k]=r(row[k]);
  return {day,cal:calendarDay(),season:calendarSeason169(),year:civilYear169(),drought,plague,frost,moist:r(roots11().moist,3),rain:r(roots11().rain,3),
    pop:alive.length,births,deaths,deathCauses:lineagePopulationBook().deathCauses,
    towns:activeTribes().map(town).sort((a,b)=>a.id-b.id),firmAll,
    life:{harvest:r(v.harvest),seed:v.seed,missed:v.missed,relief:r(v.relief),starved:v.starved,orders:v.orders?.length||0},
    priceAvg:r(totalOf(activeTribes(),t=>t.prices?.food||0)/Math.max(1,activeTribes().length),3),totals:keep};
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2027
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 1810
    output = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent / '_reserve_probe.json'
    days = sorted({int(x) for x in sys.argv[4].split(',')}) if len(sys.argv) > 4 else [1440, 1520, 1585, 1620, 1660, 1700, 1727, 1740, 1756, 1780, 1800, 1804, 1810]
    days = [d for d in days if d <= target]
    backup = Path(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] != '.' else None
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        if backup:
            if not (backup / 'index.html').is_file():
                raise ValueError('Expected a source backup containing index.html')
            import shutil
            server.ROOT = Path(tmp) / 'source'
            server.ROOT.mkdir()
            for item in root.iterdir():
                if item.suffix in {'.js', '.css', '.html'} and item.is_file():
                    saved = backup / item.name
                    shutil.copyfile(saved if saved.is_file() else item, server.ROOT / item.name)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(800)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        probes = []
        t0 = time.time()
        for d in days:
            while page.evaluate('day') < d:
                page.evaluate('(limit)=>{for(let n=0;n<25&&people.length&&day<limit;n++)step();cancelPendingSave();}', d)
            cur = page.evaluate('day')
            if cur != d:
                print('stopped early at', cur, 'requested', d, flush=True)
                break
            probes.append(page.evaluate(PROBE))
            output.write_text(json.dumps({'seed': seed, 'probes': probes, 'errors': errors}, ensure_ascii=False, indent=1), encoding='utf-8')
            print('probed', d, 'pop', probes[-1]['pop'], 'elapsed %.0fs' % (time.time() - t0), flush=True)
        browser.close()
        http.shutdown()
    print('done errors', errors, 'wall %.0fs' % (time.time() - t0))


if __name__ == '__main__':
    main()
