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
      // Controlled fixture for accounting and timing only.
      t.knowledge.push("medicine");
      const place=findBuildSite(t,"clinic");
      check(place,"site");
      const site=makeBuilding("clinic",place.x,place.y);
      check(site&&clinicAuthority(site)===t,"authority");
      const [patient,worker]=staff,book=urbanServicesBook(),s=urbanServiceClinic(site);
      const cash=ensureStock(t);
      cash.money=10;patient.health=52;
      Object.assign(patient,{ill11:0,nutrition28:0,activity:'工作',homeRest182:null,lastMeal28:{day,eaten:1,required:1}});
      civilPersonalDay(patient);check(patient.health===53.5,"knowledge alone");
      day++;patient.homeRest182=day;patient.lastMeal28={day,eaten:0,required:1};
      civilPersonalDay(patient);check(patient.health===55,"missed meal");
      day++;patient.homeRest182=day;patient.lastMeal28={day,eaten:1,required:1};
      civilPersonalDay(patient);check(patient.health===59,"supported rest");
      patient.health=52;
      for(const p of [worker,patient])Object.assign(p,{energy:1,food:8,nutrition28:0});
      const shift=(role)=>{
        day++;
        for(const p of [patient,worker])Object.assign(p,urbanClinicPoint(site,role));
        check(urbanClinicVisit(patient),"arrival");
        check(!urbanClinicDuty(patient,site,role),"self treatment");
        if(role==="intake"){
          Object.assign(worker,urbanClinicPoint(site,"care"));
          check(!urbanExact(worker,urbanClinicPoint(site,role)),"must walk to intake");
        }
        if(role==="care"){
          check(!urbanClinicDuty(worker,site,role),"missing supplies");
          s.supply=1;
        }
        check(urbanClinicDuty(worker,site,role),"paid duty");
        check(urbanExact(worker,urbanClinicPoint(site,role)),"physical arrival");
        check(!urbanClinicDuty(worker,site,role),"duplicate shift");
        for(const p of [patient,worker]){
          act(p,config(),null,false,"eve");
          check(urbanExact(p,urbanClinicPoint(site,role)),"left early");
        }
        urbanServicesCloseDay();urbanServicesCloseDay();
      };
      shift("intake");
      check(book.totals.assessed===1&&patient.health===52&&urbanServiceTicket(patient)?.appointment===day+1,"appointment");
      shift("care");
      check(book.totals.treated===1&&book.totals.supplyUsed===1&&s.supply===0&&patient.health>52&&!urbanServiceTicket(patient),"care");
      check(cash.money===8&&book.totals.staffPay===2,"pay");
      return book.totals;
    }"""),flush=True)
    assert not errors,errors
    browser.close()
    http.shutdown()
