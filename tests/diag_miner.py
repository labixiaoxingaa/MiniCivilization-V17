# -*- coding: utf-8 -*-
"""矿工/金属链诊断：定位 role3 矿工为何几乎不产生、金属工具为何从未产出。

追踪指标：
  - metal 科技是否解锁、哪天解锁
  - role3 矿工人数、mining 行为
  - 部落附近是否有矿源(ore>0)
  - 居民对矿工职业的 suitability 分数 vs 当前职业分数
  - 部落 stock.metal / metalTools、flow11(metalTools)
每 50 天采样一次。

用法: python tests/diag_miner.py [seed] [target_days]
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
  const tribes=activeTribes();
  // metal 科技解锁情况
  const metalTribes=tribes.filter(t=>t.knowledge.includes('metal')).length;
  // 每个部落附近矿源数
  const oreInfo=tribes.map(t=>{
    let ore=0,nearOre=0;
    for(const c of cells){if((c.ore||0)>0&&!c.water&&!c.building){ore++;if(dist(c,t)<18&&(c.reserve11??1)>0)nearOre++;}}
    return {id:t.id,name:t.name,metal:t.knowledge.includes('metal'),ore,nearOre,
            stockMetal:r(t.stock?.metal||0,1),stockTools:r(t.stock?.metalTools||0,1)};
  });
  // 矿工
  const miners=alive.filter(p=>p.role===3);
  const minersMining=miners.filter(p=>/矿|采|冶炼|铸造/.test(p.last||''));
  // suitability 对比：全民对矿工 vs 当前职业的最高分
  let bestMiner=null,bestMinerScore=-99,curRoleScore=0,wouldSwitch=0;
  for(const p of alive){
    if(p.age<30)continue;
    const t=tribes.find(t=>t.id===p.tribeId);
    if(!t||!t.knowledge.includes('metal'))continue;
    try{
      const ms=roleSuitability(p,3);
      const cs=roleSuitability(p,p.role);
      if(ms>bestMinerScore){bestMinerScore=ms;bestMiner={name:p.name,role:p.role,age:p.age,ambition:r(p.ambition),kind:r(p.kind),skill:r(p.skill)};}
      curRoleScore+=cs;
      if(ms-cs>=.25)wouldSwitch++;
    }catch(e){}
  }
  return {
    day, pop:alive.length, tech:techDiscoveries,
    metalTribes, oreInfo,
    miners:miners.length, minersMining:minersMining.length,
    metalToolsFlow:r(flow.metalTools||0,0), metalFlow:r(flow.metal||0,0),
    bestMinerScore:r(bestMinerScore), bestMiner,
    avgCurRoleScore:r(curRoleScore/Math.max(1,alive.length)), wouldSwitch,
    roleCounts:(()=>{const c={};for(const p of alive)c[p.role]=(c[p.role]||0)+1;return c;})()
  };
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 400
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
    p=Path(__file__).resolve().parent/'diag_miner_report.json'
    p.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f"seed={seed} day={snaps[-1]['day']} wall={out['wall']}s errors={errors}")
    print(f"{'day':>5} {'pop':>4} {'metalT':>6} {'miners':>6} {'mining':>6} {'toolFlow':>8} {'bestMiner':>9} {'curRole':>7} {'switch':>6} {'nearOre':>7}")
    for s in snaps:
        near=sum(o['nearOre'] for o in s['oreInfo'])
        print(f"{s['day']:>5} {s['pop']:>4} {s['metalTribes']:>6} {s['miners']:>6} {s['minersMining']:>6} {s['metalToolsFlow']:>8} {s['bestMinerScore']:>9} {s['avgCurRoleScore']:>7} {s['wouldSwitch']:>6} {near:>7}")
    last=snaps[-1]
    print('\n最后快照 oreInfo:',json.dumps(last['oreInfo'],ensure_ascii=False))
    print('最优矿工候选:',json.dumps(last['bestMiner'],ensure_ascii=False))
    print('roleCounts:',json.dumps(last['roleCounts'],ensure_ascii=False))
    print('\nREPORT_WRITTEN:',p)


if __name__=='__main__':
    main()
