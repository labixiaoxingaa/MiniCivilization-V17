# -*- coding: utf-8 -*-
"""Sample why drought-struck towns cannot pull grain from surplus towns.

Read-only probe: checks retail routes, public offers, cross-town deals and
emergency plans at selected days.
Usage: python tests/diag_crisis.py [seed] [target] [out] [days,csv] [backup_or_dot]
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


PROBE = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const out={day,cal:calendarDay(),year:civilYear169(),drought,moist:r(roots11().moist,3),towns:[]};
  const active=activeTribes();
  const foodFirms=economy.firms.filter(f=>f.sector==='food'&&f.stock>=1);
  const dealMetrics={eligible:0,stockMatch:0,funded:0,routed:0};
  for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)findResourceDeal182(active[i],active[j],dealMetrics);
  out.dealMetrics=dealMetrics;
  for(const t of active){
    const m=livingMembers(t),s=ensureStock(t),adults=m.filter(p=>p.age>=30);
    const buyer=adults.filter(p=>p.money>0).sort((a,b)=>b.money-a.money)[0];
    const home=buyer&&buildings.find(b=>b.id===buyer.home);
    const housing=buildings.filter(b=>b.type==='house'&&cellTribe(cellAt(b.x,b.y))?.id===t.id);
    const need=totalOf(m,foodNeed);
    const firms=foodFirms.map(f=>{
      let street=null,route=null;
      try{street=(streetFreight(f,t)||[]).length;}catch(e){street='err';}
      try{route=(home?retailRoute(f,home):[]).length;}catch(e){route='err';}
      return {id:f.id,name:f.name,tribe:f.tribe,stock:r(f.stock),money:r(f.money),
        allowed:allowedTrade14(t.id,f.tribe),rel:relationOf(t.id,f.tribe)?.state,
        dist:r(dist(f,{x:t.x,y:t.y}),1),street,route,
        streetOk:street!=='err'&&street>=2,routeOk:route!=='err'&&route>=1};
    });
    const offer=buyer?(()=>{try{const o=retailQuote(buyer,t,'food');return o?{firm:o.f.id,tribe:o.f.tribe,cost:r(o.cost),days:o.days,len:o.path.length}:null;}catch(e){return 'err:'+e.message;}})():null;
    const pub=(()=>{try{const o=publicGrainOffer(t,true);return o?{firm:o.f.id,price:r(o.price),amount:o.amount,pickup:o.pickup}:null;}catch(e){return 'err';}})();
    const floor=fiscalCushion161(t,m), target=publicGrainTarget153(t,m);
    const dailyNeed=totalOf(m,p=>baselineFoodNeed(p));
    const emergency=s.food<dailyNeed*.5, usual=Math.ceil(dailyNeed*(emergency?1:2)-s.food), reserve=usual<1?target:null;
    const exNeed=reserve?reserve.need:usual, exFloor=reserve?reserve.floor:(emergency?1:Math.max(1,fiscalCushion161(t,m)));
    const candInfo=economy.firms.filter(f=>f.sector==='food'&&f.stock>=5&&allowedTrade14(t.id,f.tribe)).map(f=>{
      let st=[];try{st=streetFreight(f,t)||[]}catch(e){}
      const origin=tribes.find(a=>a.id===f.tribe), pickup=origin===t&&f.x===t.x&&f.y===t.y;
      const price=quote(origin,'food')+st.length*.015;
      return {id:f.id,tribe:f.tribe,stock:r(f.stock),pickup,path:st.length,price:r(price),amount:Math.min(exNeed,6,Math.floor(f.stock-4),Math.floor((s.money-exFloor)/price))};
    });
    const ex={daily:r(dailyNeed),emergency,usual,need:exNeed,floor:r(exFloor),money:r(s.money),loads:transport.loads.filter(j=>j.tribe===t.id).map(j=>({res:j.resource,amt:r(j.amount),blocked:!!j.blocked,reason:j.blockReason}))};
    const pg=rescueMarketOffer157(t,m.find(p=>p.hunger>0)||m[0],housing[0]);
    const ep=(()=>{const groups=householdGroups();const id=[...groups.keys()].sort((a,b)=>totalOf(groups.get(b),p=>p.hunger||0)-totalOf(groups.get(a),p=>p.hunger||0))[0];if(id==null)return null;try{const o=emergencyPlan(id,groups);return o?{id,foreign:o.foreign,days:o.days,n:o.n,cost:r(o.cost),seller:o.seller?.name,source:o.source?.id}:null;}catch(e){return 'err:'+e.message;}})();
    out.towns.push({id:t.id,pop:m.length,need:r(need),store:r(totalOf([...new Set(m.map(p=>p.home).filter(Boolean))],id=>lifeBook().houses[id]?.store||0)),
      money:r(s.money),wood:r(s.wood),food:r(s.food),price:r(quote(t,'food')),
      floor:r(floor),target:target?{need:r(target.need),floor:r(target.floor)}:null,
      buyer:buyer?{id:buyer.id,money:r(buyer.money),home:buyer.home}:null,
      retailOffer:offer,publicOffer:pub,explain:ex,candidates:candInfo,rescueMarket:pg?{days:pg.days,n:pg.n,cost:r(pg.cost),firm:pg.firm}:null,emergency:ep,
      firms,houses:housing.length,
      roadFromTown:active.map(o=>({id:o.id,len:o.id===t.id?0:(travelPath(tileKey(t.x,t.y),tileKey(o.x,o.y),1)||[]).length}))});
  }
  return out;
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2027
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 1800
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent / '_crisis_probe.json'
    days = sorted({int(x) for x in sys.argv[4].split(',')}) if len(sys.argv) > 4 else [1700, 1727, 1748, 1760, 1775, 1785, 1792]
    days = [d for d in days if d <= target]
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
        page.wait_for_timeout(800)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        probes = []
        t0 = time.time()
        for d in days:
            while page.evaluate('day') < d:
                page.evaluate('(limit)=>{for(let n=0;n<25&&people.length&&day<limit;n++)step();cancelPendingSave();}', d)
            if page.evaluate('day') != d:
                print('stopped early at', page.evaluate('day'), 'requested', d); break
            probes.append(page.evaluate(PROBE))
            out.write_text(json.dumps({'seed': seed, 'probes': probes, 'errors': errors}, ensure_ascii=False, indent=1), encoding='utf-8')
            print('probed', d, 'pop', page.evaluate('people.filter(p=>p.alive).length'), 'elapsed %.0fs' % (time.time() - t0), flush=True)
        browser.close()
        http.shutdown()
    print('done errors', errors, 'wall %.0fs' % (time.time() - t0))


if __name__ == '__main__':
    main()
