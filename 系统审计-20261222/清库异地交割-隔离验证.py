import sys,threading,tempfile,json,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tests'))
print('IMPORT',flush=True)
import diag_system as d
from playwright.sync_api import sync_playwright
print('TMP',flush=True)
with tempfile.TemporaryDirectory() as tmp,d.server.WorldServer(('127.0.0.1',0),d.Quiet) as http,sync_playwright() as pw:
 d.server.OBSERVATION_ROOT=Path(tmp)
 threading.Thread(target=http.serve_forever,daemon=True).start()
 print('LAUNCH',flush=True)
 browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 page=browser.new_page();errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 print('NAV',flush=True)
 page.goto('http://127.0.0.1:%d/' % http.server_port)
 print('LOADED',flush=True)
 page.wait_for_timeout(1000)
 page.evaluate("running=false;valley3D?.enable(false);cancelPendingSave()")
 page.evaluate("()=>{$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}")
 print(json.dumps(page.evaluate("""()=>{for(let i=0;i<48;i++)step();cancelPendingSave();const f=economy.firms.find(f=>f.sector==='food'),t=f&&tribes.find(t=>t.id===f.tribe);if(!f||!t)throw Error('missing natural firm');const worker=livingMembers(t).find(p=>p.age>=30),s=ensureStock(t);if(!worker)throw Error('no live member');let xs=cells.filter(c=>!c.water&&!c.building&&dist(c,t)>25);const blocked=xs.find(c=>!streetFreightPlan(c,t)&&(!t.knowledge.includes('rail')||!streetFreightPlan(c,t,'rail')));if(!blocked)throw Error('no real disconnected tile');const code=shift.toString().replace('f.dispatchNoRouteDays=waits;',"f.dispatchNoRouteDays=waits;p.last='未派出，保留在厂';commuteState(p,f,'stopped',p.last);return;");if(code===shift.toString())throw Error('source drift');const alt=(0,eval)('('+code+')');function trial(fn,site){Object.assign(f,{x:site.x,y:site.y,stock:8,money:10,maintenance:true,wage:1.1,shifts:0,posts:2,cost:0});Object.assign(worker,{x:f.x,y:f.y,walkout:null});Object.assign(finance(worker),{job:f.id,contract25:{state:'在岗'},paid:0});const b=[s.food,f.money,worker.money,transport.loads.length];fn(worker,f);return {source:f.stock,addedToDepot:+(s.food-b[0]).toFixed(8),paid:+(worker.money-b[2]).toFixed(8),firmCash:+(f.money-b[1]).toFixed(8),shipmentsCreated:transport.loads.length-b[3],sameSite:site===t}}const out={day,firmId:f.id,town:t.id,townCoords:[t.x,t.y],blockedCoords:[blocked.x,blocked.y],originalNoRoute:trial(shift,blocked),originalSameSite:trial(shift,t),strictNoRoute:trial(alt,blocked),strictSameSite:trial(alt,t)};if(out.originalNoRoute.addedToDepot!==2||out.strictNoRoute.addedToDepot!==0||out.strictSameSite.addedToDepot!==2||out.originalNoRoute.paid!==1.1||out.strictNoRoute.paid!==0||out.strictNoRoute.source!==8||out.strictNoRoute.shipmentsCreated!==0)throw Error('unexpected '+JSON.stringify(out));return out;}"""),ensure_ascii=False),flush=True)
 print('ERRORS',errors,flush=True)
 browser.close();http.shutdown()