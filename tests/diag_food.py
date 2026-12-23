# -*- coding: utf-8 -*-
"""粮食供需根因诊断：追踪食物产出 vs 消耗，定位"粮食跟不上"的真正断点。

追踪指标（累计 flow11 + 即时快照）：
  - 产出: gathered(采集)/harvest(收获)/eaten(吃掉)
  - 存量: 人均食物、家庭仓储 h.store、cell.food、部落 stock.food
  - 饥饿: food<2 人数、nutrition28 债、starved
  - 人口: 出生/死亡
每 50 天采样一次，看产出与消耗的"剪刀差"何时出现。

用法: python tests/diag_food.py [seed] [target_days]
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


SNAP = r"""()=>{
  const alive=people.filter(p=>p.alive);
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const flow=(()=>{try{return roots11().totals;}catch(e){return {};}})();
  const life=(()=>{try{return lifeBook();}catch(e){return {};}})();
  const tribes=activeTribes();
  const stockFood=tribes.reduce((a,t)=>a+(t.stock?.food||0),0);
  // 家庭仓储
  let houseStore=0,houseN=0;
  try{for(const h of Object.values(life.houses||{})){if(h.store>0){houseStore+=h.store;houseN++;}}}catch(e){}
  // 野外食物
  let cellFood=0;for(const c of cells)cellFood+=c.food||0;
  // 饥饿分布
  const foodBuckets={lt1:0,lt2:0,lt3:0,ge3:0};
  let debtSum=0,hungerSum=0;
  for(const p of alive){
    const f=p.food||0;
    if(f<1)foodBuckets.lt1++;else if(f<2)foodBuckets.lt2++;else if(f<3)foodBuckets.lt3++;else foodBuckets.ge3++;
    debtSum+=(p.nutrition28||0);hungerSum+=(p.hunger||0);
  }
  return {
    day, pop:alive.length, births, deaths,
    eaten:r(flow.eaten||0,0), gathered:r(flow.gathered||0,0),
    harvest:r(flow.harvest||0,0), spoil:r(flow.spoil12||0,0),
    farmed:r(flow.farm||0,0), retail:r(flow.retail||0,0),
    missed:life.missed||0, starved:life.starved||0,
    perCapFood:r(alive.reduce((a,p)=>a+p.food,0)/Math.max(1,alive.length)),
    avgDebt:r(debtSum/Math.max(1,alive.length)), avgHunger:r(hungerSum/Math.max(1,alive.length)),
    foodBuckets, stockFood:r(stockFood,0), houseStore:r(houseStore,0), houseN,
    cellFood:r(cellFood,0), tech:techDiscoveries,
    roleCounts:(()=>{const c={};for(const p of alive)c[p.role]=(c[p.role]||0)+1;return c;})()
  };
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 600
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width':1280,'height':720})
        errors=[]
        page.on('pageerror', lambda e: errors.append('pageerror: '+str(e)))
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(1000)
        page.evaluate('running=false;render()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;render()}", [seed])
        snaps=[]
        t0=time.time()
        next_mark=0
        while page.evaluate('day') < target and page.evaluate('people.length')>0:
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
            cur=page.evaluate('day')
            if cur>=next_mark:
                snaps.append(page.evaluate(SNAP))
                next_mark=cur+50
        browser.close(); http.shutdown()
    out={'seed':seed,'target':target,'snaps':snaps,'errors':errors,'wall':round(time.time()-t0,1)}
    p=Path(__file__).resolve().parent/'diag_food_report.json'
    p.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
    # 简表输出
    print(f"seed={seed} day={snaps[-1]['day']} wall={out['wall']}s errors={errors}")
    print(f"{'day':>5} {'pop':>4} {'born/died':>9} {'eaten':>7} {'gather':>7} {'harvest':>7} {'missed':>6} {'starv':>5} {'pcFood':>6} {'avgDebt':>7} {'buckets<1/<2/<3/>=3':>22} {'houseSt':>7} {'cellFood':>8}")
    for s in snaps:
        b=s['foodBuckets']
        print(f"{s['day']:>5} {s['pop']:>4} {str(s['births'])+'/'+str(s['deaths']):>9} {s['eaten']:>7} {s['gathered']:>7} {s['harvest']:>7} {s['missed']:>6} {s['starved']:>5} {s['perCapFood']:>6} {s['avgDebt']:>7} {str(b['lt1'])+'/'+str(b['lt2'])+'/'+str(b['lt3'])+'/'+str(b['ge3']):>22} {s['houseStore']:>7} {s['cellFood']:>8}")
    print('\nREPORT_WRITTEN:',p)


if __name__=='__main__':
    main()
