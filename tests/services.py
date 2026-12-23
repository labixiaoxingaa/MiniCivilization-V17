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

    page.evaluate('''()=>{
      window.events17=[];
      const gh=govHistory;govHistory=function(t,j,state,reason,delta){if(['transit10','utility10'].includes(j.kind))events17.push([day,t.id,j.kind,state,reason.slice(0,12),j.used]);return gh(t,j,state,reason,delta)};
      window.z={covered:0,slow:0,unafford:0,fit8:0,fit12:0};
      for(const k of ['v10TransitOffer','v10TransitProjectFinish','v10TransitDuty','v10TryCommute','v10Board142','leisureOpen13','leisureJoin13']){
       const fn=window[k];
       window[k]=function(...args){let v=fn(...args);if(k==='v10TransitOffer'&&v){let t=args[0],s=ensureStock(t);events17.push([day,t.id,Math.floor(s.money),Math.floor(s.wood),v.money,v.wood])}let a=z[k]??=[0,0];a[0]++;if(v)a[1]++;return v}
      }
    }''')
    for i in range(int(sys.argv[1])):
      print(page.evaluate('''()=>{let pairs=0,fit=0,paths=0,possible=0,active=0,guests=0;
      for(let n=0;n<90;n++){
       step();
       for(const l of Object.values(economy.transit10?.lines||{})){
        for(const k of ['approach','wait','crew','duty','both','driver','willing','budget'])z[k]??=0;
        const w=Object.keys(l.waiting142||{}).length>0;
        z.wait+=+w;z.approach+=+(l.approach17===day);z.crew+=+!!l.crew17;z.duty+=+(l.dutyDay===day);z.both+=+(w&&l.dutyDay===day);z.driver+=+(l.review143.drivers>0);z.willing+=+(l.review143.willing>0);z.budget+=+!!l.review143.budget;
       }
       if(n%6)continue;
       for(const t of activeTribes()){
        const mode=v10TransitMode(t);if(!mode)continue;
        for(const row of commuters28(t).slice(0,8)){
         pairs++;
         let a=v10TransitPath(row.a,row.b,mode),b=v10TransitPath(row.b,row.a,mode);
         if(a.length>=5&&b.length>=5){
          paths++;
          const q=v10TransitWant143(t,{stops:[row.a,row.b],mode,rate:transitRate17(mode)},row.records);
          z.covered+=q.covered;z.slow+=q.notFaster;z.unafford+=q.unaffordable;
          for(const speed of [8,12])z['fit'+speed]+=Number(v10TransitWant143(t,{stops:[row.a,row.b],mode,rate:speed},row.records).willing>=2);
          fit+=q.willing;possible+=Number(q.willing>=2);
         }
        }
       }
       for(const rs of leisureDaily13().values())for(const r of rs){active++;guests+=r.demand}
      }
      const l=economy.leisure13,b=economy.transit10;
      return [day,people.length,pairs,paths,fit,possible,b.next,b.boarded,b.completed,active,guests,l.sessions,l.admissions,l.cancelled,z]
      }'''),flush=True)
    print(page.evaluate('''()=>[Object.fromEntries([...new Set(buildings.map(b=>b.type))].map(k=>[k,buildings.filter(b=>b.type===k).length])),transport.delivered,transport.loads.length,civilFreightSummary(),v10UtilitySummary(),economy.leisure13.recent.slice(0,3)]'''))
    print(page.evaluate('events17.filter(x=>x[2]==="transit10")'))
    print(errors)
    browser.close()
    http.shutdown()
