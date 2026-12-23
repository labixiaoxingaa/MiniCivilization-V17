# -*- coding: utf-8 -*-
"""多时段行为诊断：验证居民一天三个时段(白天/傍晚/夜间)是否真的做了不同的事。

核心问题：验收脚本读 p.last / p.activity，但多时段下 executeTurn 末尾只记录
最后一次(夜间)行为，白天的采矿/授课/采石被夜间"休息"覆盖 → 测量偏差。
本脚本直接 hook act()，统计全时段行为分布，判断是"测量问题"还是"真没做本职"。

用法: python tests/diag_timeslot.py [seed] [target_days]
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


# 注入 act hook：在 act 内部每次选择后记录 (phase, choice.name, role)。
# 做法：包装全局 act 函数，phase 参数是第5个位置参数。
HOOK_JS = r"""()=>{
  window.__slotStat={};
  window.__roleSlot={};   // role -> phase -> action -> count
  const _act=act;
  window.__origAct=_act;
  act=function(p,cfg,plan,settle,phase){
    const ph=phase||'night';
    const r=window.__slotStat[ph]||(window.__slotStat[ph]={total:0,byRole:{},byAction:{}});
    r.total++;
    const role=p.role;
    const ret=_act.apply(this,arguments);
    const act=(p.activity||'');
    r.byRole[role]=(r.byRole[role]||0)+1;
    r.byAction[act]=(r.byAction[act]||0)+1;
    if(role>=3){
      const rs=window.__roleSlot[role]||(window.__roleSlot[role]={});
      const rp=rs[ph]||(rs[ph]={});
      rp[act]=(rp[act]||0)+1;
    }
    return ret;
  };
  // 同时统计 activityLog 里全天行为（p.activity 每次 act 都被覆盖，但这里按相位统计）
  return 'hooked';
}"""

# 统计各职业在"白天时段"是否做过本职行为，以及 activityLog 中的历史分布
SNAP_JS = r"""()=>{
  const stat=JSON.parse(JSON.stringify(window.__slotStat||{}));
  const alive=people.filter(p=>p.alive);
  // 从 activityLog 统计真实发生过的本职行为文本（detail 是 p.last，覆盖前的也被 act 内 finishNeeds 记录进 memory）
  const actLogCounts={};
  for(const e of activityLog){
    const a=e.action||'';actLogCounts[a]=(actLogCounts[a]||0)+1;
  }
  // 各职业人数
  const roleCounts={};for(const p of alive)roleCounts[p.role]=(roleCounts[p.role]||0)+1;
  // 教师 skill 分布
  const teachers=alive.filter(p=>p.role===6).map(p=>({skill:+p.skill.toFixed(2),energy:+p.energy.toFixed(2),last:p.last}));
  const masons=alive.filter(p=>p.role===4).map(p=>({skill:+p.skill.toFixed(2),energy:+p.energy.toFixed(2),last:p.last}));
  const tech=activeTribes().map(t=>t.knowledge.slice());
  return {day,stat,roleSlot:window.__roleSlot||{},actLogCounts,roleCounts,teachers,masons,tech};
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
        page.evaluate(HOOK_JS)
        t0=time.time()
        while page.evaluate('day') < target and page.evaluate('people.length')>0:
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
        snap=page.evaluate(SNAP_JS)
        snap['errors']=errors
        snap['wall']=round(time.time()-t0,1)
        snap['seed']=seed
        browser.close()
        http.shutdown()
    out=Path(__file__).resolve().parent/'diag_timeslot_report.json'
    out.write_text(json.dumps(snap,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(snap,ensure_ascii=False,indent=2))
    print('\nREPORT_WRITTEN:',out)


if __name__=='__main__':
    main()
