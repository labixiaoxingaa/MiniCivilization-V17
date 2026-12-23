# -*- coding: utf-8 -*-
"""国库收支诊断：确认"国库不积累、部落间贸易 funded=0"的根因。

只读主代码，逐日累计各部落的国库流入(个人税/企业税/其他)与流出(工资/救济/采购/其他)，
采样打印趋势。用法: python tests/diag_fiscal.py [seed] [target_days]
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
  // 每日结算前记录期初现金，结算后记录期末现金；用 fiscalBrief161 累计已归类收支。
  window.__fiscal={days:[],rows:[]};
  const origStep=window.step;
  const wrapFiscalClose=()=>{
    // 在 fiscalClose161 之后由外层采样，这里只挂载余额快照
  };
  return true;
}"""

SNAP = r"""()=>{
  const r=(x)=>{const v=Number(x);return Number.isFinite(v)?v:0;};
  const tribes=activeTribes();
  const money=tribes.reduce((a,t)=>a+(t.stock?.money||0),0);
  const food=tribes.reduce((a,t)=>a+(t.stock?.food||0),0);
  const wood=tribes.reduce((a,t)=>a+(t.stock?.wood||0),0);
  const metal=tribes.reduce((a,t)=>a+(t.stock?.metal||0),0);
  // 汇总最近30天各部落 fiscal 账
  let brief={personal:0,corporate:0,aid:0,material:0,wages:0,other:0,grainTax:0,grainSent:0};
  for(const t of tribes){
    const rows=(t.fiscal161?.rows||[]).filter(x=>day-x.day<30);
    for(const x of rows){
      brief.personal+=x.personal||0;brief.corporate+=x.corporate||0;brief.aid+=x.aid||0;
      brief.material+=x.material||0;brief.wages+=x.wages||0;brief.other+=x.other||0;
      brief.grainTax+=x.grainTax||0;brief.grainSent+=x.grainSent||0;
    }
  }
  const taxIn=brief.personal+brief.corporate;
  const spend=brief.aid+brief.material+brief.wages;
  const m=people.filter(p=>p.alive);
  const role3plus=m.filter(p=>p.role>=3).length;
  const firms=economy.firms.length;
  return {day,pop:m.length,money:r(money),food:r(food),wood:r(wood),metal:r(metal),
    taxIn:r(taxIn),spend:r(spend),net30:r(taxIn-spend),brief,
    role3plus,firms,roleKinds:new Set(m.map(p=>p.role)).size};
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
            page.evaluate('(limit)=>{for(let n=0;n<25&&people.length&&day<limit;n++)step();}', target)
            cur = page.evaluate('day')
            if cur >= next_mark or cur >= target or not page.evaluate('people.length'):
                snaps.append(page.evaluate(SNAP))
                next_mark = cur + 100
        browser.close()
        http.shutdown()
    out = {'seed': seed, 'target': target, 'snaps': snaps, 'errors': errors, 'wall': round(time.time() - t0, 1)}
    p = Path(__file__).resolve().parent / 'diag_fiscal_report.json'
    p.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"seed={seed} wall={out['wall']}s errors={errors}")
    print(f"{'day':>5} {'pop':>4} {'money':>7} {'food':>5} {'wood':>5} {'metal':>5} {'tax30':>7} {'spend30':>7} {'net30':>7} {'roleK':>5} {'firms':>5}")
    for s in snaps:
        print(f"{s['day']:>5} {s['pop']:>4} {s['money']:>7.1f} {s['food']:>5.1f} {s['wood']:>5.1f} {s['metal']:>5.1f} {s['taxIn']:>7.1f} {s['spend']:>7.1f} {s['net30']:>7.1f} {s['roleKinds']:>5} {s['firms']:>5}")
    print('\nlast brief:', json.dumps(snaps[-1]['brief'], ensure_ascii=False) if snaps else '{}')
    print('REPORT_WRITTEN:', p)


if __name__ == '__main__':
    main()
