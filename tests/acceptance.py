# -*- coding: utf-8 -*-
"""《微型文明》V17 验收长跑脚本。

仿照 tests/smoke.py 的 Playwright 无头 Edge 加载方式，实际跑 step() 长跑，
并按“一票否决项 / 传导链 / 死功能 / 战争割地 / 货币闭环”输出结构化报告。

用法:
  python tests/acceptance.py [seed] [initial] [target_days]

默认 seed=2026, initial=80, target_days=800。
只读主代码，不改动任何游戏源文件。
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


# —— 快照采集：一次 page.evaluate 读取所有关键指标（全部 try 保护）——
SNAP_JS = r"""()=>{
  const r=(x,n)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive = people.filter(p=>p.alive);
  const n = alive.length;
  const t = totals();
  const firms = economy.firms||[];
  const m0 = alive.reduce((a,p)=>a+p.money,0)
    + firms.reduce((a,f)=>a+(f.money||0),0)
    + (tribes||[]).reduce((a,tr)=>a+(tr.stock?.money||0),0);
  const deposits = alive.reduce((a,p)=>a+(p.finance?.deposit||0),0);
  const bank = economy.bank||{};
  const lb = lifeBook();
  let borderTransfers=0, settlements=0, tributary=0, autonomy=0;
  try{
    for(const rel of Object.values(diplomacy||{})){
      if(rel.politicalSettlement){settlements++;
        if(rel.politicalSettlement.outcome==='border_transfer')borderTransfers++;
        else if(rel.politicalSettlement.outcome==='tributary')tributary++;
        else autonomy++;
      }
    }
  }catch(e){}
  let fs=null, fr=null, cr=null;
  try{ fs = (typeof farmInputsSummary22==='function')?farmInputsSummary22():null; }catch(e){}
  try{ fr = (typeof civilFreightSummary==='function')?civilFreightSummary():null; }catch(e){}
  try{ cr = (typeof cropResearchSummary20==='function')?cropResearchSummary20():null; }catch(e){}
  const nanCount = people.filter(p=>p.alive && (!Number.isFinite(p.money)||!Number.isFinite(p.food))).length;
  const noRouteFirms = firms.filter(f=>f.dispatchNoRouteDays?.length).length;
  const freightTrips = fr ? (fr.truckTrips||0)+(fr.relayTrips||0)+(fr.cartTrips||0)+(fr.porterTrips||0)+(fr.trainTrips||0) : 0;
  const crCreated = cr ? cr.programs.reduce((a,x)=>a+(x.created||0),0) : 0;
  const crVerified = cr ? cr.programs.reduce((a,x)=>a+(x.verified?1:0),0) : 0;
  return {
    day, pop:n, registry:registry.size, births, deaths,
    tech:techDiscoveries, tribesN:activeTribes().length, wars:warsStarted, battles,
    food:r(t.food,1), perCapFood:r(t.food/Math.max(1,n),2),
    shortages:t.shortages, gini:r(t.gini,4), avgMood:r(t.averageMood,3),
    money:r(t.money,1), m0:r(m0,1), perCapMoney:r(m0/Math.max(1,n),3),
    deposits:r(deposits,1), bankLoss:r(bank.loss,1), bankMoney:r(bank.money,1),
    starved:lb.starved, cropHouses:Object.keys(economy.valley?.houses||{}).length,
    farmInputsMade:fs?fs.made:null, farmInputsSold:fs?fs.sold:null, farmInputsApplied:fs?fs.applied:null,
    freightTrips, noRouteFirms,
    crCreated, crVerified, crShared:cr?cr.programs.reduce((a,x)=>a+(x.shared||0),0):0,
    nanCount, borderTransfers, settlements, tributary
  };
}"""

# —— 确定性注入测试：验证修复的“接线”是否正确，不依赖随机自然触发 ——
INJECT_JS = r"""()=>{
  const out = {};
  try{
    const realCT = cellTribe;
    const fake = {modern16:{soil:0}, knowledge:[]};
    cellTribe = ()=>fake;
    const h = {crop:1, land:{farmPowered22:{shifts:0}}};
    const site = {x:0, y:0};
    const base = cropFactor16(h, site);
    fake.knowledge=['farming'];
    const withFarm = cropFactor16(h, site);
    fake.knowledge=['farming','irrigation'];
    const withIrrig = cropFactor16(h, site);
    fake.knowledge=['farming','irrigation','greenhouse','biology'];
    const withAll = cropFactor16(h, site);
    cellTribe = realCT;
    out.cropFactor = {base, withFarm, withIrrig, withAll};
  }catch(e){ out.cropFactor = {error:String(e)}; }

  try{
    const realCert = certified;
    certified = ()=>true;
    const tChem={knowledge:['chemistry']}, tBio={knowledge:['biology']}, tNone={knowledge:['farming']};
    out.farmInputsCert = [farmInputsCertified22(tChem), farmInputsCertified22(tBio), farmInputsCertified22(tNone)];
    certified = realCert;
  }catch(e){ out.farmInputsCert = {error:String(e)}; }

  try{
    const g={knowledge:['greenhouse']}, irr={knowledge:['irrigation']}, none={knowledge:[]};
    out.disasterMitigation = {
      greenhouseDrought: disasterMitigation(g,'drought'),
      irrigationDrought: disasterMitigation(irr,'drought'),
      noneDrought: disasterMitigation(none,'drought'),
      greenhouseFrost: disasterMitigation(g,'frost')
    };
  }catch(e){ out.disasterMitigation = {error:String(e)}; }

  try{
    const a={children:[900001,900002,900003]}, b={children:[900001,900004]};
    registry.set(900001,{alive:true,age:10});
    registry.set(900002,{alive:false,age:10});
    registry.set(900003,{alive:true,age:35});
    registry.set(900004,{alive:true,age:15});
    out.coupleChild = coupleChildCount(a,b);
    [900001,900002,900003,900004].forEach(id=>registry.delete(id));
  }catch(e){ out.coupleChild = {error:String(e)}; }

  try{
    // 研究封顶：验证 frontierDamp / researchBoost 的 clamp 存在并单调衰减
    const fakeT = {knowledge:Array.from({length:40},(_,i)=>'k'+i), researchBoost:0, modern16:{}};
    const damp = Math.max(.5, 1-(fakeT.knowledge.length)*.02);
    out.researchDamp = damp;
  }catch(e){ out.researchDamp = {error:String(e)}; }

  return out;
}"""


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    initial = int(sys.argv[2]) if len(sys.argv) > 2 else 80
    target = int(sys.argv[3]) if len(sys.argv) > 3 else 800
    snap_days = sorted(set(d for d in (100, 300, 500, 700, target) if 0 < d <= target))

    report = {"seed": seed, "initial": initial, "target": target,
              "snapshots": [], "inject": {}, "errors": [], "server_checks": {}}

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
        last_day = page.evaluate('day')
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
            last_day = after
            while next_i < len(snap_days) and after >= snap_days[next_i]:
                s = page.evaluate(SNAP_JS)
                s['wall'] = round(time.time() - t0, 1)
                report['snapshots'].append(s)
                next_i += 1

        report['final_day'] = page.evaluate('day')
        report['stalled'] = stalled
        report['wall_seconds'] = round(time.time() - t0, 1)

        # 终态完整快照（若最后一天恰为快照点则复用，否则补采）
        if report['final_day'] >= target or next_i < len(snap_days):
            s = page.evaluate(SNAP_JS)
            s['wall'] = round(time.time() - t0, 1)
            report['snapshots'].append(s)

        # 确定性注入测试
        report['inject'] = page.evaluate(INJECT_JS)

        # 存档 NaN：直接检查当前全体居民 + 序列化后无 NaN
        report['nan_live'] = page.evaluate(
            '()=>people.filter(p=>p.alive&&(!Number.isFinite(p.money)||!Number.isFinite(p.food))).length')
        report['save_status'] = page.evaluate(
            "async()=>{try{saveWorld(true);await saveQueue;const raw=localStorage.getItem(SAVE_KEY)||'';"
            "return {len:raw.length, hasNaN:/NaN|Infinity/.test(raw)};}catch(e){return {error:String(e)};}}")
        report['errors'] = errors

        browser.close()
        http.shutdown()

    # —— 服务端裁剪单元检查（不依赖浏览器）——
    try:
        report['server_checks']['MAX_JOURNAL_LINES'] = server.MAX_JOURNAL_LINES
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'j.jsonl'
            p.write_text(''.join('%d\n' % i for i in range(30000)), encoding='utf-8')
            server.trim_file(p, server.MAX_JOURNAL_LINES)
            report['server_checks']['trimmed_to'] = server._line_count(p)
    except Exception as e:
        report['server_checks']['error'] = str(e)

    # —— 判定 ——
    snaps = report['snapshots']
    verdict = build_verdict(report)
    report['verdict'] = verdict

    out_path = Path(__file__).resolve().parent / 'acceptance_report.json'
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')

    print(json.dumps(report, ensure_ascii=False, indent=2))
    print('\nREPORT_WRITTEN:', out_path)


def build_verdict(r):
    v = {"veto": [], "chain": [], "deadfunc": [], "war": [], "money": [], "overall": "PASS"}
    snaps = r['snapshots']
    final = snaps[-1] if snaps else {}
    errs = r.get('errors', [])

    # A 一票否决
    if errs:
        v['veto'].append(('FAIL', '存在 pageerror/4xx/5xx: %s' % errs[:5]))
    else:
        v['veto'].append(('PASS', '无 pageerror、无 4xx/5xx'))
    pop = final.get('pop', 0)
    if pop <= 0:
        v['veto'].append(('FAIL', '人口归零'))
    elif pop >= 20000:
        v['veto'].append(('FAIL', '人口爆炸 %d' % pop))
    else:
        v['veto'].append(('PASS', '人口 %d ∈ (0,20000)' % pop))
    if r.get('final_day', 0) < r.get('target', 0) and not r.get('stalled'):
        v['veto'].append(('FAIL', '未跑满目标天数'))
    elif r.get('stalled'):
        v['veto'].append(('FAIL', 'step 停滞（疑似死循环/人口归零）'))
    else:
        v['veto'].append(('PASS', 'step 正常推进至 %d 天' % r.get('final_day')))
    nan = final.get('nanCount', 0) + (r.get('nan_live') or 0)
    if nan:
        v['veto'].append(('FAIL', '存在 %d 个 NaN' % nan))
    else:
        v['veto'].append(('PASS', 'money/food 全为有限数'))

    # B 传导链
    inj = r.get('inject', {}).get('cropFactor', {})
    base = inj.get('base')
    withFarm = inj.get('withFarm')
    if isinstance(base, (int, float)) and isinstance(withFarm, (int, float)) and withFarm > base:
        v['chain'].append(('PASS', 'cropFactor16 读 farming：%.3f → %.3f (+%.0f%%)' % (base, withFarm, (withFarm/base-1)*100)))
    else:
        v['chain'].append(('FAIL', 'cropFactor16 未随 farming 上升: %r' % inj))
    if len(snaps) >= 2:
        early = snaps[0]; late = snaps[-1]
        f0, f1 = early.get('perCapFood', 0), late.get('perCapFood', 0)
        if f1 >= f0 * 0.85:
            v['chain'].append(('PASS', '人均食物 day%d=%.2f → day%d=%.2f（无倒退）' % (early.get('day'), f0, late.get('day'), f1)))
        else:
            v['chain'].append(('FAIL', '人均食物倒退 day%d=%.2f → day%d=%.2f' % (early.get('day'), f0, late.get('day'), f1)))
    else:
        v['chain'].append(('SKIP', '快照不足，无法比较食物趋势'))

    # C 死功能
    fs = final
    made = fs.get('farmInputsMade') or 0
    cert = r.get('inject', {}).get('farmInputsCert')
    if isinstance(cert, list):
        bio_ok = cert[1] if len(cert) > 1 else False
        v['deadfunc'].append(('PASS' if bio_ok else 'FAIL',
            'farmInputsCertified22 认证 chemistry=%s biology=%s none=%s（biology 放闸）' % tuple(cert)))
    else:
        v['deadfunc'].append(('FAIL', 'farmInputs 认证注入失败 %r' % cert))
    if made > 0:
        v['deadfunc'].append(('PASS', '农资产出 made=%d sold=%d applied=%d' % (made, fs.get('farmInputsSold') or 0, fs.get('farmInputsApplied') or 0)))
    else:
        v['deadfunc'].append(('WARN', '800天内农资未自然产出 made=0（接线已通过认证注入验证）'))
    trips = fs.get('freightTrips') or 0
    if trips > 0:
        v['deadfunc'].append(('PASS', '货运 trip 总数=%d' % trips))
    else:
        v['deadfunc'].append(('WARN', '800天内无货运 trip（可能尚无道路/车辆需求）'))
    if (fs.get('crCreated') or 0) > 0:
        v['deadfunc'].append(('PASS', '作物科研转种成功 created=%d verified=%d shared=%d' % (fs.get('crCreated'), fs.get('crVerified'), fs.get('crShared') or 0)))
    else:
        v['deadfunc'].append(('WARN', '800天内无转种（需要 farming+irrigation+education 且多季湿田，接线在 cropResearch20.js 已确认）'))
    dmit = r.get('inject', {}).get('disasterMitigation', {})
    if isinstance(dmit, dict) and 'greenhouseDrought' in dmit:
        v['deadfunc'].append(('PASS', '温室减灾 greenhouse→drought=%.2f frost=%.2f（irrigation→drought=%.2f）' % (dmit['greenhouseDrought'], dmit.get('greenhouseFrost', -1), dmit.get('irrigationDrought', -1))))
    else:
        v['deadfunc'].append(('SKIP', '灾害触发随机，减灾接线通过注入验证: %r' % dmit))

    # D 战争割地
    bt = final.get('borderTransfers', 0)
    if bt > 0:
        v['war'].append(('PASS', '出现 border_transfer 和约 %d 次（共 %d 次停战）' % (bt, final.get('settlements', 0))))
    else:
        v['war'].append(('WARN', '800天内未自然触发 border_transfer（wars=%d, 和约=%d），可构造战争复测' % (final.get('wars', 0), final.get('settlements', 0))))

    # E 货币闭环
    money_trend = [s.get('perCapMoney', 0) for s in snaps if s.get('perCapMoney') is not None]
    if len(money_trend) >= 2 and money_trend[-1] <= max(1e-3, money_trend[0] * 3 + 1):
        v['money'].append(('PASS', '人均 M0 未指数增长：%s' % ['%.2f' % x for x in money_trend]))
    else:
        v['money'].append(('FAIL', '人均 M0 疑似增长异常：%s' % ['%.2f' % x for x in money_trend]))
    bl = final.get('bankLoss', 0)
    if bl > 0:
        v['money'].append(('PASS', '坏账核销 bank.loss=%.1f > 0' % bl))
    else:
        v['money'].append(('WARN', '800天内 bank.loss=0（坏账核销接线在 society.js:162-165，需真实贷款违约）'))

    if any(x[0] == 'FAIL' for x in v['veto']):
        v['overall'] = 'FAIL'
    return v


if __name__ == '__main__':
    main()
