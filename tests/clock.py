from pathlib import Path
import sys,threading,tempfile
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*args): pass
with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0), Quiet) as http, sync_playwright() as pw:
    server.OBSERVATION_ROOT=Path(tmp)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
    page=browser.new_page(viewport={'width':1280,'height':720})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto('http://127.0.0.1:%d/'%http.server_port)
    page.wait_for_timeout(1200)
    print(errors,flush=True)
    page.evaluate('running=false;render()')
    import time
    page.locator("#reports17 summary").click()
    assert page.evaluate("$('reports17').open")
    page.keyboard.press('Escape')
    before=page.evaluate("[day,$('speed').value]")
    start=time.monotonic()
    page.locator('#runCentury').click()
    page.wait_for_function('hybridTargetDay===null&&!running',timeout=90000)
    after=page.evaluate("[day,$('speed').value]")
    print(before,after,time.monotonic()-start,flush=True)
    assert after==[before[0]+100,before[1]]
    page.locator('#metroOpen17').click()
    for el in ('ops17','logistics17'):
        page.locator('#'+el+' summary').click()
        page.evaluate('showMetro17()')
        assert page.evaluate("id=>$(id).open",el)
    assert not errors,errors
    browser.close()
    http.shutdown()
