"""Resolve the actual G/H launcher overlays, with per-file verification. No player data."""
import ast, hashlib, json, re, sys, tempfile, threading
from contextlib import contextmanager
from pathlib import Path
from playwright.sync_api import sync_playwright

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parent
AUD = ROOT/'系统审计-20261222'
sys.path[:0]=[str(ROOT),str(APP)]
import server

def digest(b):
    return hashlib.sha256(b).hexdigest()

def sources(profile):
    m = json.loads((AUD/f'候选{profile}指纹.json').read_text('utf8'))
    files = m[profile]
    assert m['bundle'] == digest(json.dumps(files,sort_keys=True).encode())
    layers = [AUD/f'冻结{v}变更文件' for v in ('HG' if profile=='H' else 'G')] + [ROOT]
    def asset(k):
        assert Path(k).name == k
        return next((base/k).read_bytes() for base in layers if (base/k).is_file())
    src = {k:asset(k) for k in files}
    assert all(digest(src[k])==v for k,v in files.items())
    for k in re.findall(r'href="([\w.]+\.css)"',src['index.html'].decode())+['metricsWorker16.js']:
        src[k]=asset(k)
    return m['bundle'],src

@contextmanager
def browser_world(profile='I'):
    with tempfile.TemporaryDirectory(prefix='miniciv-audit-') as tmp, sync_playwright() as pw:
        base=Path(tmp)
        server.OBSERVATION_ROOT=base/'observations'
        if profile=='I':
            import launch
            server.ROOT=APP/'web'
            handler=launch.Handler
        else:
            _,src=sources(profile)
            for k,b in src.items():
                (base/k).write_bytes(b)
            server.ROOT=base
            handler=server.Handler
        with server.WorldServer(('127.0.0.1',0),handler) as svc:
            threading.Thread(target=svc.serve_forever,daemon=True).start()
            browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
            try:
                yield browser,'http://127.0.0.1:'+str(svc.server_port)+'/'
            finally:
                browser.close()
                svc.shutdown()

def open_page(browser,url,days=0,seed=2026,pop=80,size=96,coverage=False,html=None):
    p=browser.new_page(viewport={'width':1440,'height':900})
    p.errors=[]
    p.on('pageerror',lambda e:p.errors.append(str(e)))
    if coverage:
        p.session=p.context.new_cdp_session(p)
        p.session.send('Profiler.enable')
        p.session.send('Profiler.startPreciseCoverage',{'callCount':True,'detailed':False})
    if html:
        p.route(url,lambda route:route.fulfill(body=html,content_type='text/html; charset=utf-8'))
    p.goto(url,wait_until='domcontentloaded',timeout=90000)
    p.wait_for_function('typeof restoring!=="undefined" && !restoring && typeof economy==="object" && day>=1',timeout=60000)
    p.evaluate("""([days,seed,pop,size])=>{
        running=false;valley3D?.enable(false);
        $('seed').value=seed;$('initial').value=pop;$('worldSize').value=size;init();
        running=false;while(day<days)step();cancelPendingSave()
    }""",[days,seed,pop,size])
    assert not p.errors,p.errors
    return p

def materials_probe(p):
    code=(AUD/'高阶工业采购候选/jointG_receipt214.js').read_text('utf8')
    code=code.replace('res.fullReversalBeforeTravel=true;',"""
        res.fullReversalBeforeTravel=true;
        delivery16(interrupted);res.stockAfterCancelReplay=b.inventory.steel;
    """).replace("res.boundary=", """day++;delivery16(o);res.afterRepeat=amount16(t,'steel');
        res.replayedLedger=shipments16().ledger.length;
        res.boundary=""")
    return p.evaluate(code,'candidate')

if __name__=='__main__':
    for profile in 'GH':
        key,src=sources(profile)
        print(profile,key,len(src))
    with browser_world('G') as (b,url):
        p=open_page(b,url,60)
        print(materials_probe(p))

