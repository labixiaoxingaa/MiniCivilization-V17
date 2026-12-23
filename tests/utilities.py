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
    print(page.evaluate("""()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      $('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();running=false;
      for(let i=0;i<20;i++)step();
      const t=activeTribes().sort((a,b)=>livingMembers(b).length-livingMembers(a).length)[0];
      const staff=livingMembers(t).filter(p=>p.age>=30&&!p.transit10&&!p.urbanMove&&!lineageInTransit(p));
      const sites={},s=ensureStock(t),u=v10UtilityBook();
      s.money=100;s.wood=50;
      const home=buildings.find(b=>b.type==='house'&&v9SiteTown(b)===t.id&&householdGroups().has(b.id));
      for(const kind of ['well','waste','sewage','firehouse','substation']){
       const def=V10_UTILITIES[kind];if(!t.knowledge.includes(def.tech))t.knowledge.push(def.tech);
       const q=v10UtilityProjectSite(t,kind);
       check(q,'no legal site for '+kind);
       const job={utility:q,wood:def.wood,labor:def.labor,money:def.money,escrow:{wood:def.wood,money:0},workers:{[staff[0].id]:def.labor},used:def.labor-1};
       check(!v10UtilityProjectFinish(t,job),'premature '+kind);
       job.used++;
       check(v10UtilityProjectFinish(t,job),'build '+kind);
       sites[kind]=buildings.find(b=>b.x===q.x&&b.y===q.y&&b.type===kind);
       check(sites[kind]&&v10UtilitySite(sites[kind]).shifts===0,'site '+kind);
      }
      day++;v10UtilityBegin();
      const h=v10UtilityHome(home.id);h.waste=8;h.sewage=8;
      const data=()=>[u.waterDelivered,u.wasteHandled,u.sewageHandled,u.extinguished,u.powerDelivered];
      const before=data();v10UtilityClose();check(data().every((v,i)=>v===before[i]),'unattended');
      day++;v10UtilityBegin();
      u.fires[home.id]={town:t.id,severity:2};
      for(const b of Object.values(sites)){
       const p=staff.pop(),target=b.type==='firehouse'?home:b;
       p.x=target.x;p.y=target.y;
       if(b.type==='firehouse')v10FireDuty(p,home,b,t);
       else {v10UtilityShift(p,b,t);v10UtilityShift(p,b,t)}
       check(v10UtilitySite(b).shifts===1,'attendance '+b.type);
      }
      v10UtilityClose();
      const closed=data();v10UtilityClose();check(data().every((v,i)=>v===closed[i]),'double settlement');
      t.grid={...(t.grid||{}),kwh:12,demand:12};v10AllocatePower();
      check(u.powerDelivered===before.at(-1),'no generator');
      const origin=sites.substation;
      let wheel;
      for(const cell of cells.filter(c=>v9SiteTown(c)===t.id&&transportLocalReachable(origin,c,4)).sort((a,b)=>dist(a,origin)-dist(b,origin))){
       wheel=makeBuilding('waterwheel',cell.x,cell.y);if(wheel)break;
      }
      check(wheel,'wheel');networkChanged();
      check(Number.isFinite(v10ConnectedUtility(origin,wheel,22)),'generator disconnected');
      day++;v10UtilityBegin();const operator=staff.pop();
      Object.assign(operator,{x:origin.x,y:origin.y});
      v10UtilityShift(operator,origin,t);
      check(v10UtilitySite(origin).staff===operator.id,'operator');
      check(buildings.some(b=>b.type==='house'&&householdGroups().has(b.id)&&v9SiteTown(b)===t.id&&Number.isFinite(v10ConnectedUtility(origin,b,20))),'no connected households');
      t.grid.kwh=12;v10AllocatePower();
      const delta=data().map((v,i)=>v-before[i]);
      check(delta.every(n=>n>0),'outputs '+delta);
      showMetro17();return [delta,staff.length,buildings.filter(b=>b.type==='waterwheel'&&v9SiteTown(b)===t.id).length];
    }"""),flush=True)
    assert not errors,errors
    browser.close()
    http.shutdown()
