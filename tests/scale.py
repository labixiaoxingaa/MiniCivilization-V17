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
    page.evaluate('running=false')

    # Stress fixture only. Populate a large map without modifying production limits.
    page.evaluate('''n=>{
      $('initial').max=MAX_POP;$('initial').value=n;$('worldSize').value='192';
      let start=performance.now();init();running=false;cancelPendingSave();
      window.loadTiming17={init:performance.now()-start,pop:people.length,beds:housing()};
    }''',int(sys.argv[1]) if len(sys.argv)>1 else 10000)
    print(page.evaluate('loadTiming17'),flush=True)
    page.evaluate('n=>window.loadDays182=n',int(sys.argv[2]) if len(sys.argv)>2 else 3)
    profile=browser.contexts[0].new_cdp_session(page)
    profile.send("Profiler.enable")
    profile.send("Profiler.setSamplingInterval",{"interval":2000})
    profile.send("Profiler.start")
    page.evaluate('''()=>{
      setTimeout(()=>{
       try {
        const start=performance.now();loadTiming17.times=[];
        for(let i=0;i<window.loadDays182;i++){
         const t=performance.now();step();cancelPendingSave();
         loadTiming17.times.push(performance.now()-t);
         for(const town of activeTribes()){
          const check=people.filter(p=>p.alive&&p.tribeId===town.id);
          const roster=livingMembers(town);
          if(check.length!==roster.length||check.some((p,k)=>roster[k]!==p))throw Error("roster mismatch");
         }
         const occupancy=new Map();for(const p of people)if(p.alive&&p.home){const m=occupancy.get(p.home)||[];m.push(p);occupancy.set(p.home,m);}
         for(const [home,m] of occupancy){const actual=residentsAtHome182(home);if(actual.length!==m.length||m.some((p,i)=>p!==actual[i]))throw Error('household index mismatch');
         
         }
        }
        loadTiming17.step=performance.now()-start;
        render();loadTiming17.draw=performance.now()-start-loadTiming17.step;
        loadTiming17.after=people.length;
       }catch(e){loadTiming17.error=e.stack}
       loadTiming17.done=true;
      },20)
    }''')
    try:
        page.wait_for_function('loadTiming17.done',timeout=300000)
        profile_data=profile.send("Profiler.stop")["profile"]
        nodes=profile_data["nodes"]
        parent={kid:n for n in nodes for kid in n.get("children",[])}
        for n in sorted(nodes,key=lambda n:-n.get("hitCount",0))[:16]:
            f=n["callFrame"]
            print(n["hitCount"],f["functionName"],f["url"].split("/")[-1],f["lineNumber"]+1,parent.get(n["id"],{}).get("callFrame",{}).get("functionName"))
        result=page.evaluate('loadTiming17')
        print(result,flush=True)
        assert not errors and 'error' not in result,(errors,result)
    finally:
        browser.close()
        http.shutdown()
