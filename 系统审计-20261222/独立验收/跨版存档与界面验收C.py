"""从同目录的指纹和原版备份重建源树，独立复查存档跨版和真实界面。仅产生临时测试世界。"""
from pathlib import Path
import json, os, sys, tempfile, threading, shutil, hashlib, contextlib
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
PROJECT=HERE.parents[1]
sys.path.insert(0,str(PROJECT))
import server
def snapshot_compatible():
    import argparse
    ap=argparse.ArgumentParser();ap.add_argument('--new-root',type=Path,default=PROJECT)
    args=ap.parse_args()
    source=args.new_root.resolve()
    manifestB=json.loads((HERE/'候选C入口指纹.json').read_text(encoding='utf-8'))
    for name,digest in manifestB['C'].items():
        if hashlib.sha256((source/name).read_bytes()).hexdigest()!=digest:raise RuntimeError('Revised source does not match accepted B fingerprint: '+name)
    with tempfile.TemporaryDirectory() as op:
        OLD=Path(op); manifest=json.loads((HERE/'入口文件指纹.json').read_text(encoding='utf-8'))
        for pat in ('*.css','*.html','*.js'):
            for p in PROJECT.glob(pat):
                if p.is_file():shutil.copy2(p,OLD/p.name)
        for name,digest in manifest['before'].items():
            candidate=PROJECT/name
            if hashlib.sha256(candidate.read_bytes()).hexdigest()!=digest:candidate=PROJECT/'_backup-before-causal-audit-20261222'/name
            if not candidate.is_file() or hashlib.sha256(candidate.read_bytes()).hexdigest()!=digest:raise RuntimeError('No verified original: '+name)
            shutil.copy2(candidate,OLD/name)
        check(OLD,source)
def check(OLD,source):
    class Quiet(server.Handler):
        def log_message(self,*args): pass
    SNAP="""()=>({
     day,pop:people.filter(p=>p.alive).length,registered:registry.size,births,deaths,newcomers:economy.newcomers||0,
     treasury:activeTribes().map(t=>[t.id,+((t.stock?.money||0).toFixed(6))]),
     seed:$('seed').value,grid:[W,H],families:people.filter(p=>p.expecting169).length,
     seats:economy.education145?.lessonSeats||0,first:people.map(p=>p.id).sort((a,b)=>a-b).slice(0,4)})"""
    with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
        server.ROOT=OLD; server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        page=browser.new_page(viewport={'width':1280,'height':720}); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+': '+r.url) if r.status>=400 else None)
        # Disable caches so each response after the boundary is served from the chosen version.
        page.route('**/*',lambda r:r.continue_()); page.goto(f'http://127.0.0.1:{http.server_port}/');page.wait_for_function('!restoring && day>0')
        page.evaluate("""()=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=2027;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave();}""")
        for _ in range(14):page.evaluate("""()=>{for(let n=0;n<25&&people.length&&day<350;n++)step();cancelPendingSave();}""")
        old=page.evaluate(SNAP);assert old['day']==350 and old['pop']>80
        pre=page.evaluate("""async()=>{if(!saveWorld(true))throw Error('old save returned false');await saveQueue;return {ui:$('saveStatus').textContent,mode:localStorage.getItem(SAVE_KEY)===BIG_WORLD?'IndexedDB':'LocalStorage',damaged:!!localStorage.getItem(SAVE_KEY+'@损坏备份')};}""")
        server.ROOT=source;page.reload();page.wait_for_function("!restoring&&day===350",timeout=15000)
        page.evaluate("running=false;valley3D?.enable(false);cancelPendingSave();"); new=page.evaluate(SNAP)
        print('old=>new',json.dumps({'pre':pre,'old':old,'restored':new},ensure_ascii=False),flush=True);assert new==old,(new,old)
        # Use the same click event handlers as the UI, which can be observer-layout dependent.
        controls=page.evaluate("""async()=>{const d=day;$('step').click();if(day!==d+1)throw Error('single-step');$('speed').value=4;$('speed').onchange();$('runCentury').click();if(hybridTargetDay!==day+100||!running)throw Error('fast start');$('runCentury').click();if(hybridTargetDay!==null||running)throw Error('fast cancel');for(let i=0;i<9;i++)step();render();$('saveWorld').click();await saveQueue;return {day,save:$('saveStatus').textContent,crash:!!localStorage.getItem(SAVE_KEY+'@损坏备份'),mode:localStorage.getItem(SAVE_KEY)===BIG_WORLD?'IndexedDB':'LocalStorage'};}""")
        after=page.evaluate(SNAP);assert after['day']==360 and not controls['crash']
        page.reload();page.wait_for_function("!restoring&&day===360",timeout=15000);page.evaluate("running=false;cancelPendingSave()");assert page.evaluate(SNAP)==after
        widths={}
        for w in (1280,960,390):
            page.set_viewport_size({'width':w,'height':720});page.evaluate('render()');widths[w]=page.evaluate('document.documentElement.scrollWidth'); assert widths[w]<=w,(w,widths[w])
        print('continued',json.dumps({'state':after,'controls':controls,'widths':widths,'errors':errors},ensure_ascii=False),flush=True)
        browser.close();http.shutdown();assert not errors,errors
if __name__=='__main__':snapshot_compatible()
