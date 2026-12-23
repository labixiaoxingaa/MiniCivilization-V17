# -*- coding: utf-8 -*-
"""Print town planning / completion / stoppage events and final projects.

Read-only. Usage: python tests/diag_projects.py [seed] [days]
"""
from pathlib import Path
import sys, threading, tempfile, json

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
import server
from playwright.sync_api import sync_playwright


class Quiet(server.Handler):
    def log_message(self, *args):
        pass


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2027
    target = int(sys.argv[2]) if len(sys.argv) > 2 else 700
    with tempfile.TemporaryDirectory() as tmp, \
         server.WorldServer(('127.0.0.1', 0), Quiet) as http, \
         sync_playwright() as pw:
        server.OBSERVATION_ROOT = Path(tmp)
        threading.Thread(target=http.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel='msedge', args=['--disable-gpu'])
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:%d/' % http.server_port)
        page.wait_for_timeout(600)
        page.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
        page.evaluate("([s])=>{$('seed').value=s;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}", [seed])
        while page.evaluate('day') < target:
            page.evaluate('(limit)=>{for(let n=0;n<25&&people.length&&day<limit;n++)step();cancelPendingSave();}', target)
        data = page.evaluate("""()=>{
          const log=(window.civilizationLog||[]).filter(e=>/规划|竣工|停工|迁|分裂|灾|寒潮|旱|饥|粮/.test(e.text||e.msg||JSON.stringify(e)));
          return {day, log: log.slice(-400), towns: activeTribes().map(t=>({id:t.id,name:t.name,pop:livingMembers(t).length,construction:t.construction,wood:t.stock?.wood,
            food:t.stock?.food,money:t.stock?.money,knowledge:t.knowledge.length,project:t.project?{type:t.project.type,done:t.project.done,need:t.project.need,start:t.project.start,why:t.project.why}:null,
            last:t.lastProject?{type:t.lastProject.type,end:t.lastProject.end}:null,
            bld:buildings.filter(b=>cellTribe(cellAt(b.x,b.y))?.id===t.id).reduce((a,b)=>{a[b.type]=(a[b.type]||0)+1;return a;},{})}))};
        }""")
        browser.close()
        http.shutdown()
    print('day', data['day'], 'errors', errors)
    for t in data['towns']:
        print('town', t)
    print('--- matching events:', len(data['log']))
    for e in data['log']:
        print(e)


if __name__ == '__main__':
    main()
