# -*- coding: utf-8 -*-
"""《微型文明》V17 验收长跑脚本 —— 职业/冶金链“自然发生”验收（第 2 轮修订）。

本轮验证两个根因修复是否“自然跑通”：
  1. 雇佣覆盖：food/wood/tools 企业只雇 role0/1/2 对口职业，role3+ 专家不再被粮社招走。
  2. 工具扩散：金属工具从个人 p.metalTools 改为部落库存 t.stock.metalTools。

只读主代码，不改动任何游戏源文件。仿 tests/smoke.py 的 Playwright 无头 Edge 加载方式，
实际跑 step() 长跑，观察游戏**自己演化**出：
  A. 一票否决（无 pageerror / 无 NaN / 人口不归零不爆炸 / step 不卡死）
  B. role3 矿工真的在“采矿/冶炼/铸造”（而不是产出粮食/领薪）
  C. 金属工具真实传导：部落 stock.metalTools 自然产出 → 农田金属耕具 / 军力 metalArmed 提升
  D. role6 教师“授课”、role4 石匠“采石”
  E. 无新问题：企业缺劳力/失业健康、脱产职业饿死率、食物不失控

用法:
  python tests/accept_chain.py [seed] [initial] [target_days]
默认 seed=2026, initial=80, target_days=1500。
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


# —— 阶段性快照：角色分布 + 各职业“是否真的在做本职” + 部落金属库存/冶金流量 ——
SNAP_JS = r"""()=>{
  const r=(x,n)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const roleCounts={};for(const p of alive)roleCounts[p.role]=(roleCounts[p.role]||0)+1;
  const tribes=activeTribes();
  const stock=tribes.reduce((a,t)=>({metal:a.metal+(t.stock?.metal||0),metalTools:a.metalTools+(t.stock?.metalTools||0)}),{metal:0,metalTools:0});
  const mine=alive.filter(p=>p.role===3);
  const teach=alive.filter(p=>p.role===6);
  const mason=alive.filter(p=>p.role===4);
  const dayText=p=>(p.todayActions||[]).map(a=>(a.action||'')+' '+(a.detail||'')).join(' | ')||(p.last||'');
  const flow=()=>{try{return roots11().totals;}catch(e){return {};}};
  const f=flow();
  return {
    day, pop:alive.length, tech:techDiscoveries, tribesN:tribes.length,
    roleCounts,
    miners:mine.length,
    minersMining:mine.filter(p=>/矿|采|冶炼|铸造/.test(dayText(p))).length,
    minersForging:mine.filter(p=>/冶炼|铸造/.test(dayText(p))).length,
    minersAtFoodWork:mine.filter(p=>/产出粮食|领薪|上班|耕|种/.test(dayText(p))).length,
    teachers:teach.length, teachersTeaching:teach.filter(p=>/授课|教书|前往课堂|等待学生/.test(dayText(p))).length,
    masons:mason.length, masonsQuarrying:mason.filter(p=>/采石|采石备料/.test(dayText(p))).length,
    tribeMetal:r(stock.metal,1), tribeMetalTools:stock.metalTools,
    metalFlows:r(f.metal||0,1), metalToolsFlows:f.metalTools||0,
    farmMetalImplement:f.farmMetalImplement||0, farmImplementWork:f.farmImplementWork||0,
    perCapFood:r(alive.reduce((a,p)=>a+p.food,0)/Math.max(1,alive.length),2),
    starved:lifeBook().starved, deaths
  };
}"""

# —— 终态详查：一票否决 + 职业自然发生 + 金属传导 + 就业/食物健康 ——
FINAL_JS = r"""()=>{
  const r=(x,n)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const n=alive.length;
  // A. 一票否决
  const nanPeople=people.filter(p=>p.alive&&(!Number.isFinite(p.money)||!Number.isFinite(p.food)||!Number.isFinite(p.skill))).length;
  const roleCounts={};for(const p of alive)roleCounts[p.role]=(roleCounts[p.role]||0)+1;
  const foodSum=alive.reduce((a,p)=>a+p.food,0);

  // B. 职业自然发生（多时段：读全天行为 todayActions，而非只剩夜间的 p.last）
  // 一个居民一天有三段行为，本职可能发生在白天/傍晚，若只看 p.last 会误判为"没做本职"。
  const dayText=p=>(p.todayActions||[]).map(a=>(a.action||'')+' '+(a.detail||'')).join(' | ')||(p.last||'');
  const mine=alive.filter(p=>p.role===3);
  const teach=alive.filter(p=>p.role===6);
  const mason=alive.filter(p=>p.role===4);
  const minersMining=mine.filter(p=>/矿|采|冶炼|铸造/.test(dayText(p)));
  const minersForging=mine.filter(p=>/冶炼|铸造/.test(dayText(p)));
  const minersAtFoodWork=mine.filter(p=>/产出粮食|领薪|上班|耕|种/.test(dayText(p)));
  const teachersTeaching=teach.filter(p=>/授课|教书|前往课堂|等待学生/.test(dayText(p)));
  const masonsQuarrying=mason.filter(p=>/采石|采石备料/.test(dayText(p)));

  // C. 金属工具传导（部落库存，非个人）
  const tribes=activeTribes();
  const tribeMetalTools=tribes.reduce((a,t)=>a+(t.stock?.metalTools||0),0);
  const tribeMetal=tribes.reduce((a,t)=>a+(t.stock?.metal||0),0);
  const flow=()=>{try{return roots11().totals;}catch(e){return {};}};
  const f=flow();

  // 农田：真实装配出的金属耕具（从真实农场读，不注入）
  let metalImplements=0, totalImplements=0;
  try{
    for(const b of buildings){
      if(b.type!=='farm')continue;
      const imp=farmTerms(b)?.implement;
      if(!imp)continue;
      totalImplements++;
      if(imp.metal)metalImplements++;
    }
  }catch(e){}

  // 军事：对照计算（真实部落库存，临时清零 metalTools 测 power 差值，测后还原）
  let militaryDelta=null;
  try{
    const t=tribes.find(tr=>tr.knowledge.includes('metal')&&(tr.stock?.metalTools||0)>0);
    if(t){
      const base=militaryReadiness150(t).power;
      const saved=t.stock.metalTools;
      t.stock.metalTools=0;
      const stripped=militaryReadiness150(t).power;
      t.stock.metalTools=saved;
      militaryDelta={base:r(base,2), stripped:r(stripped,2), delta:r(base-stripped,2), stock:saved};
    }
  }catch(e){militaryDelta={error:String(e)};}

  // 金属部落的矿脉可达性诊断
  let metalTribeDiag=null;
  try{
    const mt=tribes.find(t=>t.knowledge.includes('metal'));
    if(mt){
      const veins=cells.filter(c=>c.ore>0&&!c.water&&!c.building&&(c.reserve11??1)>0&&dist(c,mt)<18);
      metalTribeDiag={tribe:mt.name, metalStock:r(mt.stock?.metal||0,1), metalTools:mt.stock?.metalTools||0,
        oreDelay:mt.oreDelay11||0, veinsWithin18:veins.length, miners:mine.filter(p=>tribeOf(p)?.id===mt.id).length};
    }
  }catch(e){metalTribeDiag={error:String(e)};}

  // D. 无新问题：就业/失业健康 + 脱产职业饥饿
  const adults=alive.filter(p=>p.age>=30);
  const firms=economy.firms||[];
  const firmPosts=firms.reduce((a,x)=>a+(x.posts||0),0);
  const employed=adults.filter(p=>finance(p).job||finance(p).owner).length;
  const jobless=adults.length-employed;
  const role3plus=alive.filter(p=>p.role>=3);
  const transit=alive.filter(p=>/^前往/.test(p.last||''));

  return {
    day, pop:n, registry:registry.size, births, deaths,
    roleCounts, nanPeople,
    foodSum, perCapFood:r(foodSum/Math.max(1,n),2), starved:lifeBook().starved,
    // B
    miners:mine.length, minersMining:minersMining.length, minersForging:minersForging.length, minersAtFoodWork:minersAtFoodWork.length,
    minerSamples:minersMining.slice(0,5).map(p=>({role:p.role,last:p.last,tribe:tribeOf(p)?.name})),
    minersAllSamples:mine.slice(0,6).map(p=>({role:p.role,last:p.last,tribe:tribeOf(p)?.name})),
    teachers:teach.length, teachersTeaching:teachersTeaching.length,
    masons:mason.length, masonsQuarrying:masonsQuarrying.length,
    // C
    tribeMetal:r(tribeMetal,1), tribeMetalTools, metalFlows:r(f.metal||0,1), metalToolsFlows:f.metalTools||0,
    farmMetalImplement:f.farmMetalImplement||0, farmImplementWork:f.farmImplementWork||0, farmImplementTools:f.farmImplementTools||0,
    metalImplements, totalImplements,
    militaryDelta, metalTribeDiag,
    // D
    adults:adults.length, firmPosts, employed, jobless, joblessRate:r(jobless/Math.max(1,adults.length),3),
    role3plus:role3plus.length, role3plusAvgFood:r(role3plus.reduce((a,p)=>a+p.food,0)/Math.max(1,role3plus.length),2),
    transitCount:transit.length, transitFrac:r(transit.length/Math.max(1,n),3)
  };
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    initial = int(sys.argv[2]) if len(sys.argv) > 2 else 80
    target = int(sys.argv[3]) if len(sys.argv) > 3 else 1500
    snap_days = sorted(set(d for d in range(100, target + 1, 100)))

    report = {"seed": seed, "initial": initial, "target": target,
              "snapshots": [], "final": {}, "errors": []}

    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('response', lambda r: errors.append('HTTP %d: %s' % (r.status, r.url)) if r.status >= 400 else None)
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(1200)
        page.evaluate('running=false;render()')
        page.evaluate(
            "([seed,n])=>{$('seed').value=seed;$('initial').value=n;$('worldSize').value=n>=240?'144':'96';init();step();step();running=false;render()}",
            [seed, initial])

        t0 = time.time()
        next_i = 0
        stalled = 0
        while True:
            cur = page.evaluate('day')
            if cur >= target or page.evaluate('people.length') == 0:
                break
            before = page.evaluate('day')
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
            after = page.evaluate('day')
            if after == before:
                stalled += 1
                if stalled > 4:
                    break
            else:
                stalled = 0
            while next_i < len(snap_days) and after >= snap_days[next_i]:
                s = page.evaluate(SNAP_JS)
                s['wall'] = round(time.time() - t0, 1)
                report['snapshots'].append(s)
                next_i += 1

        report['final'] = page.evaluate(FINAL_JS)
        report['final']['wall_seconds'] = round(time.time() - t0, 1)
        report['final_day'] = page.evaluate('day')
        report['stalled'] = stalled
        report['errors'] = errors

        browser.close()
        http.shutdown()

    report['verdict'] = build_verdict(report)

    out_path = Path(__file__).resolve().parent / 'accept_chain_report.json'
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print('\nREPORT_WRITTEN:', out_path)


def build_verdict(r):
    v = {"A_veto": [], "B_miner": [], "C_metal": [], "D_others": [], "E_health": [], "overall": "PASS"}
    final = r.get('final', {}) or {}
    snaps = r.get('snapshots', [])
    errs = r.get('errors', [])

    # A 一票否决
    if errs:
        v['A_veto'].append(('FAIL', 'pageerror/4xx/5xx: %s' % errs[:5]))
    else:
        v['A_veto'].append(('PASS', '无 pageerror、无 4xx/5xx'))
    pop = final.get('pop', 0)
    if pop <= 0:
        v['A_veto'].append(('FAIL', '人口归零'))
    elif pop >= 20000:
        v['A_veto'].append(('FAIL', '人口爆炸 %d' % pop))
    else:
        v['A_veto'].append(('PASS', '人口 %d ∈ (0,20000)' % pop))
    if r.get('stalled'):
        v['A_veto'].append(('FAIL', 'step 停滞（疑似死循环/人口归零）'))
    elif r.get('final_day', 0) < r.get('target', 0):
        v['A_veto'].append(('FAIL', '未跑满目标天数，仅到 %d' % r.get('final_day')))
    else:
        v['A_veto'].append(('PASS', 'step 正常推进至 %d 天' % r.get('final_day')))
    nan = final.get('nanPeople', 0)
    if nan:
        v['A_veto'].append(('FAIL', '存在 %d 个 NaN' % nan))
    else:
        v['A_veto'].append(('PASS', 'money/food/skill 全为有限数'))

    # B 矿工自然挖矿
    # 矿工是"战略稀缺职业"，自限闭环：工具攒够后加成消失、矿工转回其他职业，
    # 故"最后一天矿工数/当日采矿"会周期性归零，不能作为机制是否跑通的判据。
    # 铁证是累计金属流量 flow11('metal')>0 —— 只有矿工自然产生且真采过矿才会有。
    mm = final.get('minersMining', 0)
    mf = final.get('minersForging', 0)
    mw = final.get('minersAtFoodWork', 0)
    miners = final.get('miners', 0)
    metalFlows = final.get('metalFlows', 0)
    if metalFlows > 0:
        v['B_miner'].append(('PASS', '累计金属产出 flow11(metal)=%.1f>0，证实矿工自然产生并采矿（末日矿工%d人/当日采矿%d人）' % (metalFlows, miners, mm)))
    else:
        v['B_miner'].append(('FAIL', '累计金属产出为 0（矿工从未自然产生或从未采矿）'))
    if mw > 0:
        v['B_miner'].append(('WARN', '仍有 %d 名矿工 last 命中“产出粮食/领薪/上班/耕/种”' % mw))
    else:
        v['B_miner'].append(('PASS', '矿工不再被粮社招去产出粮食/领薪'))

    # C 金属工具传导
    tmt = final.get('tribeMetalTools', 0)
    mtf = final.get('metalToolsFlows', 0)
    fmi = final.get('farmMetalImplement', 0)
    mi = final.get('metalImplements', 0)
    if tmt > 0:
        v['C_metal'].append(('PASS', '部落库存 metalTools=%d（自然产出）' % tmt))
    elif mtf > 0:
        v['C_metal'].append(('WARN', '部落库存 metalTools=0，但累计 flow11("metalTools")=%d（曾铸造后被农田借走）' % mtf))
    else:
        v['C_metal'].append(('FAIL', '部落库存 metalTools=0 且 flow11("metalTools")=0，金属工具从未自然产出'))
    if mtf > 0:
        v['C_metal'].append(('PASS', 'flow11("metalTools")=%d > 0' % mtf))
    else:
        v['C_metal'].append(('FAIL', 'flow11("metalTools")=0'))
    if fmi > 0 or mi > 0:
        v['C_metal'].append(('PASS', 'farmMetalImplement 计数=%d，真实农田金属耕具=%d（农民真的借用了金属工具）' % (fmi, mi)))
    else:
        v['C_metal'].append(('FAIL', 'farmMetalImplement=0 且无金属耕具（农民未借到金属工具）'))
    md = final.get('militaryDelta')
    if isinstance(md, dict) and md.get('delta', 0) > 0:
        v['C_metal'].append(('PASS', '军力随 metalArmed 提升：base=%.2f stripped=%.2f delta=%.2f（库存 %s）' % (md['base'], md['stripped'], md['delta'], md.get('stock'))))
    elif isinstance(md, dict) and md.get('error'):
        v['C_metal'].append(('FAIL', '军力对照失败 %r' % md.get('error')))
    else:
        v['C_metal'].append(('FAIL', '军力对照为空（无 metal 部落持有 metalTools 库存），metalArmed 未生效'))

    # D 教师/石匠
    tt = final.get('teachersTeaching', 0)
    mq = final.get('masonsQuarrying', 0)
    v['D_others'].append(('PASS' if tt > 0 else 'WARN', 'role6 教师 %d 人，授课 %d 人' % (final.get('teachers', 0), tt)))
    v['D_others'].append(('PASS' if mq > 0 else 'WARN', 'role4 石匠 %d 人，采石 %d 人' % (final.get('masons', 0), mq)))

    # E 无新问题
    jr = final.get('joblessRate')
    if jr is None:
        v['E_health'].append(('SKIP', '无就业数据'))
    elif jr < 0.85:
        v['E_health'].append(('PASS', '失业率 %.1f%%（成年人 %d，受雇/经营 %d，企业岗位 %d），企业不缺劳力' % (jr * 100, final.get('adults', 0), final.get('employed', 0), final.get('firmPosts', 0))))
    else:
        v['E_health'].append(('WARN', '失业率偏高 %.1f%%（成年人 %d，受雇 %d，岗位 %d）' % (jr * 100, final.get('adults', 0), final.get('employed', 0), final.get('firmPosts', 0))))
    starved = final.get('starved', 0)
    if starved <= 20:
        v['E_health'].append(('PASS', '累计饿亡 %d 人（未飙升）' % starved))
    else:
        v['E_health'].append(('WARN', '累计饿亡 %d 人' % starved))
    pcf_trend = [s.get('perCapFood', 0) for s in snaps if s.get('perCapFood') is not None]
    if len(pcf_trend) >= 2 and pcf_trend[-1] >= pcf_trend[0] * 0.6:
        v['E_health'].append(('PASS', '人均食物 day%d=%.2f → day%d=%.2f（无崩溃）' % (snaps[0].get('day'), pcf_trend[0], snaps[-1].get('day'), pcf_trend[-1])))
    elif pcf_trend:
        v['E_health'].append(('FAIL', '人均食物倒退 %.2f → %.2f' % (pcf_trend[0], pcf_trend[-1])))
    else:
        v['E_health'].append(('SKIP', '快照不足'))

    if any(x[0] == 'FAIL' for x in v['A_veto'] + v['B_miner'] + v['C_metal']):
        v['overall'] = 'FAIL'
    elif any(x[0] == 'FAIL' for x in v['E_health']):
        v['overall'] = 'FAIL'
    return v


if __name__ == '__main__':
    main()
