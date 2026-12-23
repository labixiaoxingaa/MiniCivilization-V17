# -*- coding: utf-8 -*-
"""《微型文明》V17 验收 —— 五层马斯洛决策模型（自然发生验收）。

验证重构后的居民决策是否符合真实人：
  L1 生理(硬阈值)：濒临饿死→强制觅食、极度疲惫→强制休息，不参与比较
  L2 安全(软阈值)：饥饿紧迫度随 hunger 累积连续上升
  L3 职业职责(默认轨道)：吃饱不累时矿工默认挖矿、教师默认教书
  L4 尊重 + L5 自我实现：社交/生育不被职业轨道压死、性格在高层起作用

只读主代码。仿 tests/accept_chain.py 的加载方式。
用法: python tests/accept_maslow.py [seed] [initial] [target_days]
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


# 终态详查：五层各司其职 + 一票否决 + 无新问题
FINAL_JS = r"""()=>{
  const r=(x,n)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const n=alive.length;
  // A 一票否决
  const nanPeople=people.filter(p=>p.alive&&(!Number.isFinite(p.money)||!Number.isFinite(p.food)||!Number.isFinite(p.skill))).length;

  // L1 生理：濒临饿死(debt28>=6)或极度疲惫(energy<0.15)的人，此刻在做什么
  const starving=alive.filter(p=>{try{return debt28(p)>=6;}catch(e){return p.food<1;}});
  const starvingForaging=starving.filter(p=>/觅食|寻找食物|采集|食物/.test(p.last||'')||p.activity==='觅食').length;
  const exhausted=alive.filter(p=>p.energy<0.15);
  const exhaustedResting=exhausted.filter(p=>/休息/.test(p.last||'')||p.activity==='休息').length;

  // L2 饥饿紧迫度：不同 hunger 层级的觅食倾向（快照时点）
  const h0=alive.filter(p=>(p.hunger||0)===0&&p.food>=6);
  const hHigh=alive.filter(p=>(p.hunger||0)>=2);
  const h0Foraging=h0.filter(p=>p.activity==='觅食').length;
  const hHighForaging=hHigh.filter(p=>p.activity==='觅食').length;

  // L3 职业轨道：科技职业(role3~9)在吃饱不累时，是否做本职
  const role3plus=alive.filter(p=>p.role>=3);
  const track={3:'采矿',4:'采石',5:'研究',6:'教书',7:'疗养',8:'摆摊',9:'守卫'};
  const onTrack=role3plus.filter(p=>{
    const k=track[p.role];if(!k)return false;
    const fed=(p.hunger||0)<=0&&p.food>=4&&p.energy>=0.4;
    if(!fed)return false;
    return (p.activity||'').includes(k)||new RegExp(k).test(p.last||'');
  }).length;
  const miners=alive.filter(p=>p.role===3);
  const minersMining=miners.filter(p=>/矿|采|冶炼|铸造/.test(p.last||'')).length;

  // L4/L5 不被压死：社交与生育
  const avgSocial=r(alive.reduce((a,p)=>a+p.social,0)/Math.max(1,n),3);
  const lowSocial=alive.filter(p=>p.social<0.3).length;
  const socialNow=alive.filter(p=>p.activity==='社交'||p.activity==='结识伴侣').length;
  const married=alive.filter(p=>p.partner).length;

  // 无新问题
  const adults=alive.filter(p=>p.age>=30);
  const jobless=adults.filter(p=>!(finance(p).job||finance(p).owner)).length;

  return {
    day, pop:n, births, deaths, nanPeople,
    starved:lifeBook().starved, perCapFood:r(alive.reduce((a,p)=>a+p.food,0)/Math.max(1,n),2),
    // L1
    starving:starving.length, starvingForaging, exhausted:exhausted.length, exhaustedResting,
    // L2
    h0:h0.length, h0Foraging, hHigh:hHigh.length, hHighForaging,
    // L3
    role3plus:role3plus.length, onTrack, miners:miners.length, minersMining,
    // L4/L5
    avgSocial, lowSocial, socialNow, married, marriedRate:r(married/Math.max(1,n),3),
    // health
    adults:adults.length, jobless, joblessRate:r(jobless/Math.max(1,adults.length),3)
  };
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    initial = int(sys.argv[2]) if len(sys.argv) > 2 else 80
    target = int(sys.argv[3]) if len(sys.argv) > 3 else 1500

    report = {"seed": seed, "initial": initial, "target": target, "final": {}, "errors": []}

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

        report['final'] = page.evaluate(FINAL_JS)
        report['final']['wall_seconds'] = round(time.time() - t0, 1)
        report['final_day'] = page.evaluate('day')
        report['stalled'] = stalled
        report['errors'] = errors

        browser.close()
        http.shutdown()

    report['verdict'] = build_verdict(report)

    out_path = Path(__file__).resolve().parent / 'accept_maslow_report.json'
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print('\nREPORT_WRITTEN:', out_path)


def build_verdict(r):
    v = {"A_veto": [], "L1": [], "L2": [], "L3": [], "L4L5": [], "health": [], "overall": "PASS"}
    f = r.get('final', {}) or {}

    # A 一票否决
    if r.get('errors'):
        v['A_veto'].append(('FAIL', 'pageerror/4xx/5xx: %s' % r['errors'][:5]))
    else:
        v['A_veto'].append(('PASS', '无 pageerror、无 4xx/5xx'))
    pop = f.get('pop', 0)
    if pop <= 0:
        v['A_veto'].append(('FAIL', '人口归零'))
    elif pop >= 20000:
        v['A_veto'].append(('FAIL', '人口爆炸 %d' % pop))
    else:
        v['A_veto'].append(('PASS', '人口 %d ∈ (0,20000)' % pop))
    if f.get('nanPeople', 0):
        v['A_veto'].append(('FAIL', '存在 %d 个 NaN' % f['nanPeople']))
    else:
        v['A_veto'].append(('PASS', 'money/food/skill 全有限数'))

    # L1 生理硬阈值
    st = f.get('starving', 0); sf = f.get('starvingForaging', 0)
    if st == 0:
        v['L1'].append(('PASS', '无濒临饿死居民（营养状况良好）'))
    elif sf / st >= 0.5:
        v['L1'].append(('PASS', '濒临饿死 %d 人中 %d 人正在觅食（硬阈值生效）' % (st, sf)))
    else:
        v['L1'].append(('FAIL', '濒临饿死 %d 人但仅 %d 人在觅食（生存需求未被优先）' % (st, sf)))
    ex = f.get('exhausted', 0); er = f.get('exhaustedResting', 0)
    if ex == 0:
        v['L1'].append(('PASS', '无极度疲惫居民'))
    elif er / ex >= 0.5:
        v['L1'].append(('PASS', '极度疲惫 %d 人中 %d 人在休息' % (ex, er)))
    else:
        v['L1'].append(('WARN', '极度疲惫 %d 人但仅 %d 人在休息' % (ex, er)))

    # L2 饥饿紧迫度
    h0 = f.get('h0', 0); h0f = f.get('h0Foraging', 0)
    hh = f.get('hHigh', 0); hhf = f.get('hHighForaging', 0)
    if hh > 0 and hhf / hh > (h0f / max(1, h0)):
        v['L2'].append(('PASS', '饥饿越久越倾向觅食：hunger=0 觅食率 %.0f%% vs hunger>=2 觅食率 %.0f%%' % (100 * h0f / max(1, h0), 100 * hhf / hh)))
    else:
        v['L2'].append(('WARN', '饥饿紧迫度未体现：hunger=0 觅食 %d/%d，hunger>=2 觅食 %d/%d' % (h0f, h0, hhf, hh)))

    # L3 职业轨道
    r3 = f.get('role3plus', 0); ot = f.get('onTrack', 0)
    if r3 == 0:
        v['L3'].append(('SKIP', '无科技职业居民（科技未发展到 role3+）'))
    elif ot / r3 >= 0.4:
        v['L3'].append(('PASS', '科技职业 %d 人中 %d 人在本职轨道（职业默认轨道生效）' % (r3, ot)))
    else:
        v['L3'].append(('WARN', '科技职业 %d 人仅 %d 人在本职轨道' % (r3, ot)))
    mm = f.get('minersMining', 0)
    v['L3'].append(('PASS' if mm > 0 else 'WARN', '矿工 %d 人，其中 %d 人在挖矿' % (f.get('miners', 0), mm)))

    # L4/L5 不被压死
    as_ = f.get('avgSocial', 0)
    if as_ >= 0.35:
        v['L4L5'].append(('PASS', '平均社交度 %.3f（未枯竭，职业轨道未压死社交）' % as_))
    else:
        v['L4L5'].append(('WARN', '平均社交度偏低 %.3f（职业轨道可能压死社交）' % as_))
    mr = f.get('marriedRate', 0)
    if mr > 0:
        v['L4L5'].append(('PASS', '已婚率 %.3f（生育/社交未被压死）' % mr))
    else:
        v['L4L5'].append(('WARN', '已婚率为 0（可能生育停滞）'))

    # 健康
    starved = f.get('starved', 0)
    v['health'].append(('PASS' if starved <= 20 else 'WARN', '累计饿亡 %d 人' % starved))

    if any(x[0] == 'FAIL' for x in v['A_veto'] + v['L1']):
        v['overall'] = 'FAIL'
    return v


if __name__ == '__main__':
    main()
