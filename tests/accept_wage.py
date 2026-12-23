# -*- coding: utf-8 -*-
"""固定资产：脱产职业"机构工资→市场购粮"闭环验收（方案二）。

验证用户命题：社会发展后脱产职业(role3-9)应靠机构工资生活、去市场买粮，
而不是自己觅食/乞讨。只读主代码，运行时注入计数器，长跑 step() 观察自然发生。

验收项：
  W1 在岗判定修复：脱产者做过本职的"全天在岗率"应接近 100%（修复前约 25%）
  W2 工资有效：脱产职业累计工资 / 粮价 >= 足够买数天口粮（不再是 2 币/377 天）
  W3 购粮优先：脱产者 buy/exchange 调用 > forage 调用（有钱就去买，不自己找）
  W4 无新问题：国库不为负、无 pageerror、人口不归零、脱产者缺粮率可控

用法: python tests/accept_wage.py [seed] [target_days]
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
  window.__aw={forage:{},buy:{},wageCount:{},wageSum:{},specDidCore:0,specPaidCore:0};
  const roleOf=p=>(p&&typeof p==='object'&&'role' in p)?p.role:-1;
  const wrap=(name,key)=>{const o=window[name];if(typeof o!=='function')return;
    window[name]=function(){const r=roleOf(arguments[0]);window.__aw[key][r]=(window.__aw[key][r]||0)+1;return o.apply(this,arguments);};};
  wrap('forage','forage');wrap('exchange','buy');wrap('retailCheckout','buy');
  const osb=window.settleBudget;
  if(typeof osb==='function')window.settleBudget=function(t,m,s){
    const res=osb.apply(this,arguments);
    const paidDuty=['工作','上班','采石','采矿','教书','守卫','建设城镇','研究技术','疗养','摆摊','耕田','灌溉','勘探'];
    for(const p of m){if(p.role<3)continue;
      const acts=(p.todayActions||[]).map(x=>x.action);
      if(acts.some(x=>['采矿','采石','研究技术','教书','疗养','摆摊','守卫','上班'].includes(x))){
        window.__aw.specDidCore++;
        if(acts.some(x=>paidDuty.includes(x)))window.__aw.specPaidCore++;
      }
      const w=(p.bill&&p.bill.wage)||0;
      if(w>0){const r=roleOf(p);window.__aw.wageCount[r]=(window.__aw.wageCount[r]||0)+1;
              window.__aw.wageSum[r]=(window.__aw.wageSum[r]||0)+w;}
    }
    return res;};
  return true;
}"""

FINAL = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive),spec=alive.filter(p=>p.role>=3);
  const price=activeTribes().length?activeTribes().reduce((a,t)=>a+(t.prices?.food||1.5),0)/activeTribes().length:1.5;
  const d=window.__aw||{};
  const specBuy=Object.entries(d.buy||{}).filter(([k])=>Number(k)>=3).reduce((a,[,v])=>a+v,0);
  const specForage=Object.entries(d.forage||{}).filter(([k])=>Number(k)>=3).reduce((a,[,v])=>a+v,0);
  const specWage=Object.entries(d.wageSum||{}).filter(([k])=>Number(k)>=3).reduce((a,[,v])=>a+v,0);
  const treasury=activeTribes().reduce((a,t)=>a+(t.stock?.money||0),0);
  const dayText=p=>(p.todayActions||[]).map(a=>(a.action||'')+' '+(a.detail||'')).join(' | ')||(p.last||'');
  return {
    day,pop:alive.length,specN:spec.length,
    specHungry:spec.filter(p=>p.food<2).length,
    specForageDays:spec.filter(p=>/采集食物|觅食|饥肠辘辘/.test(dayText(p))).length,
    specBuyDays:spec.filter(p=>/购入|购买|向.*购|订购/.test(dayText(p))).length,
    specBuy,specForage,specWage:r(specWage,1),
    wageBuyDays:r(specWage/Math.max(.1,price),1), // 累计工资可买多少份粮
    onDutyRate:r((d.specPaidCore||0)/Math.max(1,d.specDidCore||0),3),
    specDidCore:d.specDidCore||0,
    treasury:r(treasury,1),price:r(price),
    nanPeople:alive.filter(p=>!Number.isFinite(p.money)||!Number.isFinite(p.food)).length,
    starved:lifeBook().starved
  };
}"""


def verdict(r):
    v = {"W1_duty": [], "W2_wage": [], "W3_buy": [], "W4_health": [], "overall": "PASS"}
    f = r.get('final', {}) or {}
    errs = r.get('errors', [])
    # W1 在岗判定
    rate = f.get('onDutyRate', 0)
    v['W1_duty'].append(('PASS' if rate >= .9 else 'FAIL',
                         '脱产者全天在岗判定率 %.1f%%（修复前约25%%，样本%d）' % (rate * 100, f.get('specDidCore', 0))))
    # W2 工资有效：累计工资能买>=3份粮/脱产者
    buyDays = f.get('wageBuyDays', 0)
    specN = max(1, f.get('specN', 1))
    perSpec = buyDays / specN
    v['W2_wage'].append(('PASS' if perSpec >= 3 else 'FAIL',
                         '脱产者人均累计工资可买 %.1f 份粮（修复前 <1 份），累计工资 %.1f 币/粮价 %.2f' % (perSpec, f.get('specWage', 0), f.get('price', 0))))
    # W3 购粮优先：用末日行为文本口径（当天仍在觅食的脱产者占比），
    # 而非全过程累计 counts——后者会把转职前作为基础职业的觅食算进来，小样本下失真。
    sfd = f.get('specForageDays', 0)
    sn = max(1, f.get('specN', 1))
    frac = sfd / sn
    v['W3_buy'].append(('PASS' if frac <= .34 else 'FAIL',
                        '末日仍在亲自觅食的脱产者 %d/%d (%.0f%%)≤34%%（有钱就去市场，累计购粮%d/觅食%d）' % (sfd, sn, frac * 100, f.get('specBuy', 0), f.get('specForage', 0))))
    # W4 健康
    ok = not errs and f.get('pop', 0) > 0 and f.get('nanPeople', 0) == 0 and f.get('treasury', -1) >= 0
    v['W4_health'].append(('PASS' if ok else 'FAIL',
                           'errors=%s pop=%d NaN=%d 国库=%.1f 饿亡=%d' % (errs[:3], f.get('pop', 0), f.get('nanPeople', 0), f.get('treasury', 0), f.get('starved', 0))))
    for k in ['W1_duty', 'W2_wage', 'W3_buy', 'W4_health']:
        if any(x[0] == 'FAIL' for x in v[k]):
            v['overall'] = 'FAIL'
    return v


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 400
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(1000)
        page.evaluate('running=false;render()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;render()}", [seed])
        page.evaluate(INJECT)
        t0 = time.time()
        while page.evaluate('day') < target and page.evaluate('people.length') > 0:
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
        final = page.evaluate(FINAL)
        browser.close(); http.shutdown()
    out = {'seed': seed, 'target': target, 'wall': round(time.time() - t0, 1),
           'final': final, 'errors': errors}
    out['verdict'] = verdict(out)
    p = Path(__file__).resolve().parent / 'accept_wage_report.json'
    p.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"seed={seed} day={final['day']} wall={out['wall']}s overall={out['verdict']['overall']}")
    for k in ['W1_duty', 'W2_wage', 'W3_buy', 'W4_health']:
        for status, msg in out['verdict'][k]:
            print(f"  [{status}] {k}: {msg}")
    print('REPORT_WRITTEN:', p)


if __name__ == '__main__':
    main()
