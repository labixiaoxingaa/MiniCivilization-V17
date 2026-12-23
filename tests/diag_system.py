# -*- coding: utf-8 -*-
"""系统体检探针：在若干天数采样人口再生产、财政收支、公库/公仓、企业、科技与生产结构。

只读主代码，运行时包装计数函数；输出 JSON 供根因核对。
用法: python tests/diag_system.py [seed] [target] [output] [days_csv]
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
  window.__sys={orderTry:0,orderOk:0,offerNonEmpty:0,taxEvents:0};
  const offer=window.publicGrainOffer;
  if(typeof offer==='function')window.publicGrainOffer=function(){
    const r=offer.apply(this,arguments);if(r)window.__sys.offerNonEmpty++;return r;
  };
  const order=window.orderPublicGrain;
  if(typeof order==='function')window.orderPublicGrain=function(){
    window.__sys.orderTry++;const r=order.apply(this,arguments);if(r)window.__sys.orderOk++;return r;
  };
  return true;
}"""

SNAP = r"""(days)=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const q=(arr,frac)=>{if(!arr.length)return 0;const a=[...arr].sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.max(0,Math.floor((a.length-1)*frac)))];};
  const money=alive.map(p=>p.money||0),food=alive.map(p=>p.food||0);
  const groups=householdGroups();
  const stores=[...groups.keys()].map(id=>lifeBook().houses[id]?.store||0);
  const houses=[...groups.keys()].map(id=>({id,n:groups.get(id).length,store:lifeBook().houses[id]?.store||0}));
  // 户仓余粮：按户成员 3 天口粮保留线
  let houseSurplus=0;
  for(const id of groups.keys()){
    const g=groups.get(id),h=lifeBook().houses[id];if(!h)continue;
    const keep=totalOf(g,p=>baselineFoodNeed(p))*3;
    houseSurplus+=Math.max(0,(h.store||0)-keep);
  }
  // 按现行门槛可征税人数与可征额
  let grainTaxEligible=0,grainTaxDue=0,cashTaxEligible=0,cashTaxDue=0;
  for(const t of activeTribes())for(const p of livingMembers(t)){
    const gd=collectibleGrainTax166(p,1);if(gd>0){grainTaxEligible++;grainTaxDue+=gd;}
    const cd=taxableCash161(p,1,t);if(cd>0){cashTaxEligible++;cashTaxDue+=cd;}
  }
  const couples=[];const reasons={};
  for(const p of alive){const qq=registry.get(p.partner);if(!qq?.alive||qq.partner!==p.id||p.id>qq.id)continue;
    const st=birthStatus17(p,qq);reasons[st]=(reasons[st]||0)+1;
    const bond=Object.values(economy.crossHousehold24?.bonds||{}).find(j=>j.partners.includes(p.id));
    const b=o=>{const h=lineageDwelling(o.home);try{return h?lineageVacancy(h,0,0,null,false,null):null;}catch(e){return null;}};
    couples.push({id:p.id+'/'+qq.id,age:[p.age,qq.age],tribe:[p.tribeId,qq.tribeId],home:[p.home,qq.home],
      status:st,vacancy:[b(p),b(qq)],bond:bond?{state:bond.state,home:bond.home,hold:bond.hold,retry:bond.retry,members:bond.members?.length||0}:null});
  }
  const towns=activeTribes().map(t=>{
    const m=livingMembers(t),f=fiscalBrief161(t),s=ensureStock(t);
    return {id:t.id,name:t.name,pop:m.length,treasury:r(s.money),floor:r(fiscalCushion161(t,m)),publicFood:r(s.food),
      commons:r(t.commons?.grain||0),store:r(totalOf([...new Set(m.map(p=>p.home))],id=>lifeBook().houses[id]?.store||0)),
      personalFood:r(totalOf(m,p=>p.food)),personalMoney:r(totalOf(m,p=>p.money)),
      budget:t.budget,price:r(quote(t,'food')),coverage:r(foodSupply28(t,m).coverage),reserveDays:r(foodSupply28(t,m).reserveDays),
      brief:{days:f.days,opening:r(f.opening),closing:r(f.closing),personal:r(f.personal),corporate:r(f.corporate),aid:r(f.aid),
        material:r(f.material),wages:r(f.wages),grainTax:r(f.grainTax),grainSent:r(f.grainSent),grainStock:r(f.grainStock),
        schoolGrain:r(f.schoolGrain),other:r(f.other),grainUnclassified:r(f.grainUnclassified),grainFlows:f.grainFlows,flows:f.flows},
      buildings:Object.fromEntries(['farm','workshop','academy','clinic','school','house'].map(k=>[k,buildings.filter(b=>b.type===k&&cellTribe(cellAt(b.x,b.y))?.id===t.id).length])),
      techCount:t.knowledge.length,
      flows:t.modern16?.totals||{},
      firms:economy.firms.filter(f=>f.tribe===t.id).map(f=>({sector:f.sector,stock:r(f.stock),money:r(f.money),wage:r(f.wage),posts:f.posts,staff:f.staff?.length??f.staff??null,profit:r(f.profit)}))};
  });
  return {day,pop:alive.length,births,deaths,newcomers:economy.newcomers||0,
    ages:{child:alive.filter(p=>p.age<30).length,adult:alive.filter(p=>p.age>=30&&p.age<36).length,mature:alive.filter(p=>p.age>=36&&p.age<=100).length,elder:alive.filter(p=>p.age>100).length},
    money:{sum:r(totalOf(money,x=>x),1),median:r(q(money,.5)),p75:r(q(money,.75)),p90:r(q(money,.9)),max:r(Math.max(0,...money)),gt8:money.filter(x=>x>8).length,gt3:money.filter(x=>x>3).length},
    food:{sum:r(totalOf(food,x=>x),1),median:r(q(food,.5)),p75:r(q(food,.75)),p90:r(q(food,.9)),gt4:food.filter(x=>x>4).length,lt2:food.filter(x=>x<2).length},
    pantry:{sum:r(totalOf(stores,x=>x),1),median:r(q(stores,.5)),p90:r(q(stores,.9)),max:r(Math.max(0,...stores)),houseSurplus:r(houseSurplus,1)},
    taxPotential:{grainTaxEligible,grainTaxDue:r(grainTaxDue),cashTaxEligible,cashTaxDue:r(cashTaxDue)},
    birthBook:lineagePopulationBook().birthDecisions,famReady:familyReadinessTrace142(),coupleReasons:reasons,
    couples:couples.filter(c=>c.status==='separate').slice(0,40),
    sys:window.__sys,
    towns};
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 2300
    output = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent / '_systems_probe.json'
    days = sorted(set(int(x) for x in sys.argv[4].split(','))) if len(sys.argv) > 4 else [100, 300, 600, 900, 1200, 1500, 1800, 2100, 2300]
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
        page.evaluate(INJECT)
        snaps = []
        t0 = time.time()
        day = lambda: page.evaluate('day')
        if days and days[-1] != target:
            days.append(target)
        for nxt in days:
            while day() < min(nxt, target) and day() < target and page.evaluate('people.length'):
                page.evaluate('(limit)=>{for(let n=0;n<20&&people.length&&day<limit;n++)step();cancelPendingSave();}',
                              min(nxt, day() + 20))
            if day() >= nxt or day() >= target or not page.evaluate('people.length'):
                snap = page.evaluate(SNAP, [days])
                snaps.append(snap)
                print(f"seed={seed} day={snap['day']} pop={snap['pop']} treasury={sum(t['treasury'] for t in snap['towns']):.1f}", flush=True)
        browser.close()
        http.shutdown()
    out = {'seed': seed, 'target': target, 'snaps': snaps, 'errors': errors, 'wall': round(time.time() - t0, 1), 'complete': True}
    output.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    print('WALL', out['wall'], 'errors', errors, 'written', output)


if __name__ == '__main__':
    main()
