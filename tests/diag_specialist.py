# -*- coding: utf-8 -*-
"""脱产职业食物链诊断：验证"工资→市场购粮→部落贸易"闭环是否真实跑通。

核心问题（用户提出）：社会发展到一定时代，脱产职业(role3-9)不该自己去找食物，
应由企业/机构发工资，去市场买。本诊断用运行时计数 + 快照回答：

  1. 各职业"亲自觅食(forage)" vs "市场购买(exchange/retailCheckout/buyGoods)"的真实调用次数
  2. settleBudget 实际给哪些 role 发了工资、发了多少（按 role 累计人次/金额）
  3. p.activity 在结算时到底是什么（多时段改造后是否被夜间时段覆盖，导致矿工白天采矿、夜间休息→领不到工资）
  4. 市场粮食库存、部落库粮、部落间贸易流量(barter/cargo/exports)
  5. 缺粮率、人均食物/钱

只读主代码，不改动任何游戏源文件；仅在浏览器运行时注入计数器。
用法: python tests/diag_specialist.py [seed] [target_days]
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


# 运行时注入计数器：包装全局函数，按 role 统计调用次数
INJECT = r"""()=>{
  window.__diag={forage:{},exchange:{},buy:{},wageCount:{},wageSum:{},
                 activityAtSettle:{},workersSeen:0,
                 specDidCore:0,specPaidCore:0,coreActsSeen:{}};
  const roleOf=p=>{const v=p&&typeof p==='object'&&'role' in p?p.role:-1;return v;};
  const wrap=(name,key,idx)=>{
    const orig=window[name];
    if(typeof orig!=='function'){window.__diag['missing_'+name]=true;return;}
    window[name]=function(){
      const r=roleOf(arguments[idx]);
      window.__diag[key][r]=(window.__diag[key][r]||0)+1;
      return orig.apply(this,arguments);
    };
  };
  wrap('forage','forage',0);
  wrap('exchange','exchange',0);
  wrap('retailCheckout','buy',0);
  wrap('buyGoods','buy',0);
  // 结算工资：记录每个 role 拿到工资的人次与金额，以及结算时读到的 activity 分布
  const origSB=window.settleBudget;
  if(typeof origSB==='function'){
    window.settleBudget=function(t,m,s){
      const res=origSB.apply(this,arguments);
      const coreActNames=['采矿','采石','研究技术','教书','疗养','摆摊','守卫','上班'];
      for(const p of m){
        const a=p.activity||'?';
        window.__diag.activityAtSettle[a]=(window.__diag.activityAtSettle[a]||0)+1;
        // 脱产者(role>=3)白天/傍晚是否做了本职，而结算时 p.activity 是否是能领薪的名字
        if(p.role>=3){
          const acts=(p.todayActions||[]).map(x=>x.action);
          const didCore=acts.some(x=>coreActNames.includes(x));
          if(didCore){
            window.__diag.specDidCore++;
            for(const x of acts)if(coreActNames.includes(x))window.__diag.coreActsSeen[x]=(window.__diag.coreActsSeen[x]||0)+1;
            // 发薪判定已改为全天 todayActions（修复后），不再用被夜间覆盖的 p.activity。
            // 这里统计"按新判定是否算在岗"，与 settleBudget 口径一致。
            const paidDuty=['工作','上班','采石','采矿','教书','守卫','建设城镇','研究技术','疗养','摆摊','耕田','灌溉','勘探'];
            if(acts.some(x=>paidDuty.includes(x)))window.__diag.specPaidCore++;
          }
        }
        const w=(p.bill&&p.bill.wage)||0;
        if(w>0){const r=roleOf(p);window.__diag.wageCount[r]=(window.__diag.wageCount[r]||0)+1;
                window.__diag.wageSum[r]=(window.__diag.wageSum[r]||0)+w;}
        window.__diag.workersSeen++;
      }
      return res;
    };
  } else window.__diag['missing_settleBudget']=true;
  return true;
}"""

SNAP = r"""()=>{
  const r=(x,n=2)=>{const v=Number(x);return Number.isFinite(v)?Number(v.toFixed(n)):v;};
  const alive=people.filter(p=>p.alive);
  const roleCounts={};for(const p of alive)roleCounts[p.role]=(roleCounts[p.role]||0)+1;
  const spec=alive.filter(p=>p.role>=3);
  const specFood=spec.length?spec.reduce((a,p)=>a+p.food,0)/spec.length:0;
  const specMoney=spec.length?spec.reduce((a,p)=>a+p.money,0)/spec.length:0;
  const specHungry=spec.filter(p=>p.food<2).length;
  // 全天行为的文本归类
  const dayText=p=>(p.todayActions||[]).map(a=>(a.action||'')+' '+(a.detail||'')).join(' | ')||(p.last||'');
  const specForageText=spec.filter(p=>/采集食物|寻找食物|饥肠辘辘|觅食|前往.*食物/.test(dayText(p))).length;
  const specBuyText=spec.filter(p=>/购入|购买|向.*购|订购|购入.*食物/.test(dayText(p))).length;
  // 市场与部落库存
  const foodFirms=economy.firms.filter(f=>f.sector==='food');
  const marketFood=foodFirms.reduce((a,f)=>a+(f.stock||0),0);
  const tribes=activeTribes();
  const tribalFood=tribes.reduce((a,t)=>a+(t.stock?.food||0),0);
  const wildFood=cells.reduce((a,c)=>a+(c.food||0),0);
  const foodPrice=tribes.length?tribes.reduce((a,t)=>a+(t.prices?.food||1.5),0)/tribes.length:0;
  // 部落间贸易
  let tradeFlows={};let exports=0,imports=0;
  try{tradeFlows=(tradeBook12().flows)||{};}catch(e){}
  try{for(const t of tribes){exports+=(t.modern16?.exports||t.exports||0)||0;imports+=(t.modern16?.imports||t.imports||0)||0;}}catch(e){}
  // 资金探针：国库现金、企业现金/营收（判断工资能否来自真实资金而非印钱）
  const treasuryCash=tribes.reduce((a,t)=>a+(t.stock?.money||0),0);
  const firmCash={},firmSales={};
  for(const f of economy.firms){firmCash[f.sector]=(firmCash[f.sector]||0)+(f.money||0);firmSales[f.sector]=(firmSales[f.sector]||0)+(f.sales||0);}
  let schoolFees=0,clinicFees=0;
  try{schoolFees=(urbanEconomy9()?.wages||0);}catch(e){}
  const d=window.__diag||{};
  return {
    day,pop:alive.length,tech:techDiscoveries,roleCounts,
    treasuryCash:r(treasuryCash,1),firmCash,firmSales,schoolFees:r(schoolFees,1),
    specN:spec.length,specFood:r(specFood),specMoney:r(specMoney),
    specHungry,specHungryPct:r(spec.length?specHungry/spec.length:0),
    specForageText,specBuyText,
    forageCalls:d.forage||{},exchangeCalls:d.exchange||{},buyCalls:d.buy||{},
    wageCount:d.wageCount||{},wageSum:d.wageSum||{},workersSeen:d.workersSeen||0,
    specDidCore:d.specDidCore||0,specPaidCore:d.specPaidCore||0,coreActsSeen:d.coreActsSeen||{},
    activityAtSettle:d.activityAtSettle||{},
    marketFood:r(marketFood,1),tribalFood:r(tribalFood,1),wildFood:r(wildFood,0),
    foodPrice:r(foodPrice),tradeFlows,
    starved:lifeBook().starved,deaths
  };
}"""


def fmt_role_counts(d):
    return ' '.join(f"{k}:{v}" for k, v in sorted(d.items(), key=lambda x: str(x[0]), reverse=False))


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
        snaps = []
        t0 = time.time()
        next_mark = 0
        while page.evaluate('day') < target and page.evaluate('people.length') > 0:
            page.evaluate('()=>{for(let n=0;n<25&&people.length;n++)step();}')
            cur = page.evaluate('day')
            if cur >= next_mark:
                snaps.append(page.evaluate(SNAP))
                next_mark = cur + 50
        browser.close()
        http.shutdown()
    out = {'seed': seed, 'target': target, 'snaps': snaps, 'errors': errors, 'wall': round(time.time() - t0, 1)}
    p = Path(__file__).resolve().parent / 'diag_specialist_report.json'
    p.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"seed={seed} day={snaps[-1]['day'] if snaps else 0} wall={out['wall']}s errors={errors}")
    print(f"{'day':>5} {'pop':>4} {'tech':>4} {'specN':>5} {'specHungry%':>11} {'forage':>6} {'buy':>5} {'wageN':>5} {'mktFood':>7} {'tribFood':>8} {'price':>5}")
    for s in snaps:
        # 累计调用次数取当前快照
        forage = sum(s['forageCalls'].values())
        buy = sum(s['buyCalls'].values())
        wageN = sum(s['wageCount'].values())
        print(f"{s['day']:>5} {s['pop']:>4} {s['tech']:>4} {s['specN']:>5} {s['specHungryPct']:>11} {forage:>6} {buy:>5} {wageN:>5} {s['marketFood']:>7} {s['tribalFood']:>8} {s['foodPrice']:>5}")
    last = snaps[-1] if snaps else {}
    print('\n=== 终态 ===')
    print('roleCounts:', fmt_role_counts(last.get('roleCounts', {})))
    print('forage calls by role:', fmt_role_counts(last.get('forageCalls', {})))
    print('exchange calls by role:', fmt_role_counts(last.get('exchangeCalls', {})))
    print('buy calls by role:', fmt_role_counts(last.get('buyCalls', {})))
    print('wage count by role:', fmt_role_counts(last.get('wageCount', {})))
    print('wage sum by role:', fmt_role_counts(last.get('wageSum', {})))
    sd = last.get('specDidCore', 0)
    sp = last.get('specPaidCore', 0)
    print(f'脱产者做过本职人次: {sd}，其中全天判定为在岗(可领薪): {sp} ({100*sp/max(1,sd):.1f}%)  ← 修复后应接近100%')
    print('本职行为分布:', fmt_role_counts(last.get('coreActsSeen', {})))
    print('activityAtSettle:', fmt_role_counts(last.get('activityAtSettle', {})))
    print('tradeFlows:', json.dumps(last.get('tradeFlows', {}), ensure_ascii=False))
    print('\nREPORT_WRITTEN:', p)


if __name__ == '__main__':
    main()
