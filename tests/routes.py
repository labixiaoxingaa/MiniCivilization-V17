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
      for(let i=0;i<220;i++)step();
      transport.loads=[];transport.arrivals=[];if(routesDirty)networkChanged();
      const t=activeTribes().sort((a,b)=>livingMembers(b).filter(q=>!careerCommitment143(q)).length-livingMembers(a).filter(q=>!careerCommitment143(q)).length)[0],s=ensureStock(t);
      let path=[];
      outer:for(const a of roads)for(const b of roads){
        if(dist(cells[a],cells[b])<10)continue;
        const r=v10TransitPath(a,b,'coach');
        if(r.length>=11&&r.length<28){path=r;break outer}
      }
      check(path.length,'no road');
      path=path.slice(0,11);
      path.slice(1).forEach((b,i)=>check(trafficCapacitySetImprovement(roadWorksKey(path[i],b),1),'upgrade'));
      const v=civilFreightBook().vehicles.test={id:'test',at:path[0],home:path[0],town:t.id,state:'idle'};
      const start=s.wood+=3,orders=civilFreightSummary().truckTrips;
      s.wood-=3;
      check(!civilFreightDispatch(civilFreightTrunk(path),{path},t,'wood',3,'test',t.name,{}),'booking');
      check(!v.mileage16,'premature mileage');
      trafficCapacitySetImprovement(roadWorksKey(path[0],path[1]),0);
      day++;receiveCargo();
      check(!v.mileage16&&s.wood===start-3,'blocked shipment');
      trafficCapacitySetImprovement(roadWorksKey(path[0],path[1]),1);
      for(let i=0;i<24&&v.state!=='idle';i++){
        day++;receiveCargo();
        for(const f of freightFrames17.values()){
         if(f.fleetTruck!=='test')continue;
         check(vehiclePose(f,0).step===f.startLeg17&&vehiclePose(f,1).step===f.voyage.leg,'pose');
        }
      }
      const traces=transport.truckTrace17.filter(x=>x.truck==='test').reverse();
      check(v.state==='idle'&&v.mileage16===20,'return '+v.state+' '+v.mileage16);
      check(s.wood===start&&civilFreightSummary().truckTrips===orders+1,'receipt');
      check(JSON.stringify(traces.flatMap(x=>x.path.slice(1)))===JSON.stringify(path.slice(1).concat(path.slice(0,-1).reverse())),'trail');
      t.knowledge.push('machinery');s.money+=20;
      const [driver,p]=livingMembers(t).filter(q=>q.age>=30&&!q.urbanMove&&!lineageInTransit(q)&&!campaignAssignment(q)&&!q.finance?.owner).sort((a,b)=>Number(!!careerCommitment143(a))-Number(!!careerCommitment143(b))).slice(0,2);
      for(const q of [p,driver])Object.assign(q,{food:6,money:10,health:95,energy:1,hunger:0,x:cells[path[0]].x,y:cells[path[0]].y});
      const f={id:9999,x:cells[path.at(-1)].x,y:cells[path.at(-1)].y,tribe:t.id,money:100,wage:3};
      economy.firms.push(f);finance(p).job=f.id;finance(p).contract25={state:'在职'};
      const j={line:{a:path[0],b:path.at(-1),mode:'bus'},money:14,wood:8,labor:6,used:6,workers:{[driver.id]:6},escrow:{money:0,wood:8}};
      check(v10TransitProjectFinish(t,j),'open line');
      const line=Object.values(v10TransitBook().lines).at(-1);
      for(let i=0;i<4&&!line.completed;i++){
       day++;trafficDayBegin();v10TransitBegin();
       if(!i)check(v10TryCommute(p,f),'queue');
       v10TransitDuty(driver,line,t);v10TransitClose();
      }
      check(line.completed===1&&line.boarded===1&&line.fares===.35&&line.wages>0&&tileKey(p.x,p.y)===path.at(-1),'passenger '+line.status);
      const shop=buildings.find(b=>b.type==='workshop'&&cellTribe(cellAt(b.x,b.y))&&freightTerminalChoices(transportTile(b)).some(x=>civilFreightPlant({sector:'tools',x:b.x,y:b.y},x.key)));
      check(shop,'workshop');
      const town=cellTribe(cellAt(shop.x,shop.y)),stock=ensureStock(town);
      if(!town.knowledge.includes('machinery'))town.knowledge.push('machinery');
      // A naturally funded workshop may already be bidding after 220 days.
      // Isolate this assembly fixture without changing the production auction.
      for(const other of economy.firms)if(other.tribe===town.id&&other.sector==='tools')other.money=0;
      const firm={id:98989,tribe:town.id,sector:'tools',x:shop.x,y:shop.y,money:8,inputs:3,name:'test'};
      economy.firms.push(firm);
      const yard=freightTerminalChoices(transportTile(shop)).find(x=>civilFreightPlant(firm,x.key)&&streetEdges[x.key].length)?.key;
      check(yard!=null,'yard');
      const edge=roadWorksKey(yard,streetEdges[yard][0]);
      trafficCapacitySetImprovement(edge,1);
      stock.metal=1;
      civilFreightNeed(town,yard,4);day++;civilFreightNeed(town,yard,4);
      const worker=livingMembers(town).find(p=>p.age>=30&&!p.transit10&&!lineageInTransit(p));
      worker.x=cells[yard].x;worker.y=cells[yard].y;
      const before=worker.money;
      for(let i=0;i<2;i++){
        day++;
        const offer=civilFreightOffer(town);check(offer&&offer.firm===firm.id,'offer '+JSON.stringify(offer));
        check(civilFreightWork(worker,town,offer),'assembly');
        if(!i)check(civilFreightSummary().built===1,'early completion');
      }
      check(civilFreightSummary().built===2&&firm.money===0&&firm.inputs===0&&stock.metal===0&&Math.abs(worker.money-before-4)<1e-6,'accounting');
      showMetro17();return [v.state,v.mileage16,traces.length,line.completed,line.fares,line.wages];
    }"""),flush=True)
    assert not errors,errors
    browser.close()
    http.shutdown()
