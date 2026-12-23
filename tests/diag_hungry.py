# -*- coding: utf-8 -*-
"""缺粮人口画像：谁在挨饿？是职业问题还是分配问题？

统计 food<2 的人口：职业分布、年龄、是否脱产、居住部落、身边是否有食物来源。
回答"粮食总量充足为何还有人挨饿"。

用法: python tests/diag_hungry.py [seed] [target_days]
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
  const hungry=alive.filter(p=>(p.food||0)<2);
  const roleName=['农民','采木','工匠','矿工','石匠','学者','教师','医师','商人','守卫'];
  const byRole={};for(const p of hungry){const k=roleName[p.role]||('role'+p.role);byRole[k]=(byRole[k]||0)+1;}
  const allByRole={};for(const p of alive){const k=roleName[p.role]||('role'+p.role);allByRole[k]=(allByRole[k]||0)+1;}
  // 缺粮者画像：采样本
  const samples=hungry.slice(0,12).map(p=>{
    const c=cellAt(p.x,p.y);
    const home=buildings.find(b=>b.id===p.home);
    const h=(()=>{try{return lifeBook().houses[p.home];}catch(e){return null;}})();
    const t=tribeOf(p);
    return {name:p.name,role:roleName[p.role]||p.role,age:p.age,food:+(p.food||0).toFixed(2),
      hunger:p.hunger||0,debt:+(p.nutrition28||0).toFixed(2),energy:+(p.energy||0).toFixed(2),
      cellFood:+(c?.food||0).toFixed(2), terrain:c?.terrain,
      homeStore:h?.store??null, tribeStock:+(t?.stock?.food||0).toFixed(2),
      last:p.last, activity:p.activity};
  });
  return {day,pop:alive.length,hungryN:hungry.length,byRole,allByRole,samples};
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
        page.goto('http://127.0.0.1:%d/'%http.server_port)
        page.wait_for_timeout(1000)
        page.evaluate('running=false;render()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;render()}",[seed])
        t0=time.time()
        while page.evaluate('day')<target and page.evaluate('people.length')>0:
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
        snap=page.evaluate(SNAP);snap['errors']=errs;snap['seed']=seed;snap['wall']=round(time.time()-t0,1)
        browser.close();http.shutdown()
    p=Path(__file__).resolve().parent/'diag_hungry_report.json'
    p.write_text(json.dumps(snap,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f"seed={seed} day={snap['day']} pop={snap['pop']} 缺粮(<2)={snap['hungryN']} ({snap['hungryN']/snap['pop']*100:.0f}%)")
    print('全体职业分布:',snap['allByRole'])
    print('缺粮职业分布:',snap['byRole'])
    print('\n缺粮者样本:')
    for s in snap['samples']:
        print(f"  {s['name']:4} {str(s['role']):4} {s['age']:>3}岁 food={s['food']:4} hunger={s['hunger']} debt={s['debt']:4} 脚下cell={s['cellFood']:4} 家仓={str(s['homeStore']):>5} 部落={s['tribeStock']:5} | {s['last']}")
    print('\nREPORT_WRITTEN:',p)

if __name__=='__main__':main()
