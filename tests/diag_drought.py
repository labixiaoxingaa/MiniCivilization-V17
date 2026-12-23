# -*- coding: utf-8 -*-
"""Daily drought-crisis probe (read-only): per-town food stocks, cash, firms,
foraging outcomes, purchases and deaths during a chosen window.

Usage: python tests/diag_drought.py [seed] [target] [out] [start,end] [backup_or_dot]
"""
from pathlib import Path
import sys, threading, tempfile, time, json, shutil

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
import server
from playwright.sync_api import sync_playwright


class Quiet(server.Handler):
    def log_message(self, *args):
        pass


INJECT = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const D=window.__dr={rows:[],prev:null,today:null,start:0,end:-1};
  window.__drStart=(a,b)=>{D.start=a;D.end=b;D.rows=[];D.prev=null;D.today=null;};
  function slot(tid){
    const row=D.today;if(!row)return null;
    let s=row.towns[tid];if(!s)s=row.towns[tid]={miss:0,missAmt:0,missActions:{}};
    return s;
  }
  const eat=window.meal28;
  window.meal28=function(p,demand,travelling){
    if(D.today&&p.food+1e-8<demand){
      const row=slot(p.tribeId);if(row){row.miss++;row.missAmt+=demand-p.food;row.missActions[p.activity||'?']=(row.missActions[p.activity||'?']||0)+1;}
    }
    return eat.apply(this,arguments);
  };
  const frg=window.forage;
  window.forage=function(p,resource,arrived){
    const a0=p[resource];
    const out=frg.apply(this,arguments);
    if(D.today&&resource==='food'&&p.tribeId!=null){
      const row=slot(p.tribeId);if(row){row.fTry=(row.fTry||0)+1;const g=p[resource]-a0;if(g>1e-6){row.fOk=(row.fOk||0)+1;row.fGain=(row.fGain||0)+g;}}
    }
    return out;
  };
  const sh=window.shift;
  window.shift=function(p,f){
    const s0=f?f.stock:0,sh0=f?f.shifts:0;
    const out=sh.apply(this,arguments);
    if(D.today&&f){
      const row=slot(f.tribe);if(row){row.firmShift=(row.firmShift||0)+(f.shifts-sh0);row.firmOut=(row.firmOut||0)+Math.max(0,f.stock-s0);}
    }
    return out;
  };
  const rc=window.retailCheckout;
  window.retailCheckout=function(p,key,count,limit,offer){
    const out=rc.apply(this,arguments);
    if(out&&D.today&&key==='food'){
      const row=slot(p.tribeId);if(row){row.retailOrders=(row.retailOrders||0)+1;row.retailN=(row.retailN||0)+Math.max(1,Math.min(count,Math.floor(offer?.f?.stock||0)));if(offer?.f)row.retailFrom=offer.f.tribe;}
    }
    return out;
  };
  const bm=window.buyMeal;
  window.buyMeal=function(id,m){
    const out=bm.apply(this,arguments);
    if(out&&D.today){const p=m?.find(q=>q.mealDay===day);const tid=p?.tribeId??m?.[0]?.tribeId;const row=tid!=null?slot(tid):null;if(row)row.buyMeal=(row.buyMeal||0)+1;}
    return out;
  };
  const em=window.emergencyShip;
  window.emergencyShip=function(id,known){
    const out=em.apply(this,arguments);
    if(out&&D.today){const p=people.find(q=>q.home===id&&q.alive);const row=p?slot(p.tribeId):null;if(row)row.rescueOrders=(row.rescueOrders||0)+1;}
    return out;
  };
  const rms=window.rescueMarketShip157;
  window.rescueMarketShip157=function(id,o,fc){
    const out=rms.apply(this,arguments);
    if(out&&D.today){const p=people.find(q=>q.home===id&&q.alive);const row=p?slot(p.tribeId):null;if(row)row.marketOrders=(row.marketOrders||0)+1;}
    return out;
  };
  const og=window.orderPublicGrain;
  window.orderPublicGrain=function(t,automatic){
    const out=og.apply(this,arguments);
    if(D.today&&t){const row=slot(t.id);if(row){row.pubTry=(row.pubTry||0)+1;if(out)row.pubOk=(row.pubOk||0)+1;}}
    return out;
  };
  D.after=function(){
    const row=D.today;D.today=null;
    if(!row||day<D.start||day>D.end)return;
    row.day=day;row.cal=calendarDay();row.year=civilYear169();row.moist=r(roots11().moist,3);row.drought=drought;row.plague=plague;row.frost=frost;row.deaths=[];
    const now=new Set();
    const living=people.filter(p=>p.alive);
    for(const p of living)now.add(p.id);
    if(D.prev){
      for(const id of D.prev){if(now.has(id))continue;const p=registry.get(id);if(!p)continue;
        const h=lifeBook().houses[p.home];
        row.deaths.push({id:p.id,age:r(p.age,1),role:p.role,home:p.home,tribe:p.tribeId,hunger:p.hunger,nutr:r(p.nutrition28,2),health:r(p.health,1),food:r(p.food,2),money:r(p.money,2),store:r(h?.store,2),last:p.last,activity:p.activity,cause:starved28(p)?'starve':'other'});
      }
    }
    D.prev=now;
    for(const t of activeTribes()){
      const m=livingMembers(t),s=ensureStock(t),adults=m.filter(p=>p.age>=30);
      const money=adults.map(p=>p.money).sort((a,b)=>a-b);
      const homes=[...new Set(m.map(p=>p.home).filter(Boolean))];
      let store=0,seed=0;for(const id of homes){const h=lifeBook().houses[id];if(!h)continue;store+=h.store||0;seed+=h.seed||0;}
      const firms=economy.firms.filter(f=>f.tribe===t.id);
      const base=row.towns[t.id]??{miss:0,missAmt:0,missActions:{}};
      row.towns[t.id]=Object.assign(base,{pop:m.length,homes:homes.length,store:r(store),seed:r(seed,1),
        moneySum:r(totalOf(adults,p=>p.money)),moneyMed:r(money[Math.floor(money.length/2)]||0),moneyRich:r(money.at(-1)||0),
        rich2:adults.filter(p=>p.money>=quote(t,'food')*2).length,
        pers:r(totalOf(m,p=>p.food)),hunger:m.filter(p=>p.hunger>0).length,lowFood:m.filter(p=>p.food<foodNeed(p)).length,
        treasury:r(s.money),publicFood:r(s.food),common:r(commons(t)?.grain||0),price:r(quote(t,'food')),
        firmStock:r(totalOf(firms,f=>f.stock)),firmMoney:r(totalOf(firms,f=>f.money)),firmShifts:firms.reduce((n,f)=>n+(f.shifts||0),0),
        firmStaff:firms.reduce((n,f)=>n+companyJobs(f).length,0),firmPosts:firms.reduce((n,f)=>n+(f.posts||0),0),
        roles:adults.reduce((o,p)=>{o[p.role]=(o[p.role]||0)+1;return o;},{}),
        cov:r(t.foodSupply28?.coverage),res:r(t.foodSupply28?.reserveDays,1),project:t.project?.type||null,deaths:0});
    }
    for(const d of row.deaths){const tr=row.towns[d.tribe];if(tr)tr.deaths=(tr.deaths||0)+1;}
    for(const tr of Object.values(row.towns)){if(!tr.missActions||!Object.keys(tr.missActions).length)delete tr.missActions;}
    D.rows.push(row);
  };
  const st=window.step;
  window.step=function(){D.today={towns:{}};const out=st.apply(this,arguments);D.after();return out;};
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2027
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 1815
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent / '_drought_probe.json'
    start, end = (map(int, sys.argv[4].split(',')) if len(sys.argv) > 4 else (1660, target))
    backup = Path(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] != '.' else None
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        if backup:
            if not (backup / 'index.html').is_file():
                raise ValueError('Expected a source backup containing index.html')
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
        page.wait_for_timeout(900)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        page.evaluate(INJECT)
        page.evaluate('([a,b])=>window.__drStart(a,b)', [start, end])
        t0 = time.time()
        last_report = 0
        while page.evaluate('day') < target and page.evaluate('people.length') > 0:
            page.evaluate('(limit)=>{for(let n=0;n<15&&people.length&&day<limit;n++)step();cancelPendingSave();}', target)
            cur = page.evaluate('day')
            if cur - last_report >= 150 or cur >= target:
                last_report = cur
                out.write_text(json.dumps({'seed': seed, 'start': start, 'end': end, 'rows': page.evaluate('window.__dr.rows'), 'errors': errors}, ensure_ascii=False), encoding='utf-8')
                print('day', cur, 'rows', len(page.evaluate('window.__dr.rows')), 'elapsed %.0fs' % (time.time() - t0), flush=True)
        rows = page.evaluate('window.__dr.rows')
        browser.close()
        http.shutdown()
    out.write_text(json.dumps({'seed': seed, 'start': start, 'end': end, 'rows': rows, 'errors': errors}, ensure_ascii=False), encoding='utf-8')
    print('done rows', len(rows), 'errors', errors, 'wall %.0fs' % (time.time() - t0))


if __name__ == '__main__':
    main()
