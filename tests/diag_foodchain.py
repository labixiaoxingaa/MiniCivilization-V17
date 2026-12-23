# -*- coding: utf-8 -*-
"""粮食链断点定位：缺粮者有无家庭供养？家仓在哪？为何够不着？

用法: python tests/diag_foodchain.py [seed] [target_days]
"""
from pathlib import Path
import sys, threading, tempfile, time, json
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
import server
from playwright.sync_api import sync_playwright

class Quiet(server.Handler):
    def log_message(self,*a):pass

SNAP=r"""()=>{
  const alive=people.filter(p=>p.alive);
  const roleName=['农民','采木','工匠','矿工','石匠','学者','教师','医师','商人','守卫'];
  const hungry=alive.filter(p=>(p.food||0)<2);
  // 家庭供养画像
  const profile=hungry.map(p=>{
    const fam=members(p).filter(q=>q.alive);
    const workers=fam.filter(q=>q.role<=2&&q.age>=30&&q.age<130);
    const rich=fam.filter(q=>q.food>3);
    const h=(()=>{try{return lifeBook().houses[p.home];}catch(e){return null;}})();
    const dwelling=lineageDwelling(p.home);
    const t=tribeOf(p);
    return {
      role:roleName[p.role]||('r'+p.role), age:p.age, food:+(p.food||0).toFixed(2),
      familySize:fam.length, workers:workers.length, richRel:rich.length,
      maxRelFood:+Math.max(0,...fam.map(q=>q.food||0)).toFixed(2),
      homeStore:h?.store!=null?+h.store.toFixed(2):null,
      atHome:dwelling?((p.x-dwelling.x)**2+(p.y-dwelling.y)**2<=36):null,
      tribeStock:+(t?.stock?.food||0).toFixed(2),
      last:p.last
    };
  });
  // 汇总
  const noHome=profile.filter(x=>x.homeStore==null).length;
  const emptyStore=profile.filter(x=>x.homeStore!=null&&x.homeStore<2).length;
  const hasRichRel=profile.filter(x=>x.richRel>0).length;
  const hasWorker=profile.filter(x=>x.workers>0).length;
  const away=profile.filter(x=>x.atHome===false).length;
  // 全体：有家仓的比例 + 家仓总量分布
  const allStores=[];
  try{for(const h of Object.values(lifeBook().houses||{}))allStores.push(+(h.store||0).toFixed(1));}catch(e){}
  allStores.sort((a,b)=>b-a);
  return {day,pop:alive.length,hungryN:hungry.length,profile,
    summary:{noHome,emptyStore,hasRichRel,hasWorker,away},
    storeDist:{count:allStores.length,top10:allStores.slice(0,10),median:allStores[Math.floor(allStores.length/2)]||0}};
}"""

def main():
    seed=int(sys.argv[1]) if len(sys.argv)>1 else 2026
    target=int(sys.argv[2]) if len(sys.argv)>2 else 400
    with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
        server.OBSERVATION_ROOT=Path(tmp)
        threading.Thread(target=http.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        page=browser.new_page(viewport={'width':1280,'height':720})
        errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
        page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_timeout(1000)
        page.evaluate('running=false;render()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;render()}",[seed])
        t0=time.time()
        while page.evaluate('day')<target and page.evaluate('people.length')>0:
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
        snap=page.evaluate(SNAP);snap['errors']=errs;snap['seed']=seed;snap['wall']=round(time.time()-t0,1)
        browser.close();http.shutdown()
    p=Path(__file__).resolve().parent/'diag_foodchain_report.json'
    p.write_text(json.dumps(snap,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f"seed={seed} day={snap['day']} pop={snap['pop']} 缺粮={snap['hungryN']}")
    print('缺粮者汇总:',snap['summary'])
    print('  无家仓/家仓空/有富亲属/有劳动力亲属/外出不在家')
    print('家仓分布:',snap['storeDist'])
    print('\n按缺粮程度排序的画像(food升序):')
    for x in sorted(snap['profile'],key=lambda z:z['food'])[:15]:
        print(f"  {x['role']:4} {x['age']:>3}岁 food={x['food']:4} 家人{x['familySize']}(劳{x['workers']}) 富亲{x['richRel']} 亲属最高粮{x['maxRelFood']:5} 家仓{str(x['homeStore']):>6} 在家{x['atHome']} 部落{str(x['tribeStock']):>5}")
    print('\nREPORT_WRITTEN:',p)

if __name__=='__main__':main()
