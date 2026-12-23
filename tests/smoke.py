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
    if len(sys.argv)>2:
        page.evaluate('''([seed,n])=>{$('seed').value=seed;$('initial').value=n;$('worldSize').value=n>=240?'144':'96';init();step();step();running=false;render()}''',[int(sys.argv[2]),int(sys.argv[3])])
    page.screenshot(path=str(Path(tempfile.gettempdir())/'civ17.png'))
    print(page.evaluate('[day,people.length,W,H,restoring]'),flush=True)
    for i in range(int(sys.argv[1]) if len(sys.argv)>1 else 1):
        print(page.evaluate('''()=>{for(let n=0;n<30&&people.length;n++)step();render();let t=totals();return [day,people.length,births,deaths,t.employed,t.jobless,t.food,t.gini,lifeBook().starved,citySummary(),people.filter(p=>p.expecting169).length]}'''),flush=True)
    print(page.evaluate("""()=>Array.from(registry.values()).filter(p=>!p.alive).map(p=>[p.deathCause141,p.deathDay,p.age,Math.round(debt28(p)),p.activity]).slice(-16)"""))
    print(page.evaluate("""()=>[day,people.length,registry.size,people.filter(p=>p.expecting169?.due<=day).length,people.filter(p=>p.finance?.contract25?.state==='待岗').length]"""))
    print(page.evaluate("""async()=>{saveWorld(true);await saveQueue;return [$('saveStatus').textContent,localStorage.getItem(SAVE_KEY)?.length]}"""))
    print(page.evaluate("""()=>({wealth:people.slice().sort((a,b)=>netAssets(b)-netAssets(a)).slice(0,3).map(p=>[p.id,p.age,p.money,netAssets(p),p.finance.owner,p.finance.book.slice(0,4)]),waiting:people.filter(p=>p.expecting169?.due<=day).map(p=>[p.id,p.home,registry.get(p.partner).home,p.expecting169,birthStatus17(p,registry.get(p.partner))]),battle:lineagePopulationBook().battleDeaths17,bank:bankSheet().equity})"""))
    expected=page.evaluate('[day,people.length,births,deaths]')
    page.reload()
    page.wait_for_function('!restoring && day>0')
    assert expected==page.evaluate('running=false;[day,people.length,births,deaths]')
    page.evaluate('render()')
    for width in (1280,1024,960,768,390):
        page.set_viewport_size({'width':width,'height':630 if width==960 else 760})
        print(width,page.evaluate("""()=>[document.documentElement.scrollWidth,...['.hud17','#stage','#mapTools','.console'].map(s=>{let b=document.querySelector(s)?.getBoundingClientRect();return b&&[b.x,b.y,b.width,b.height]})]"""))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.screenshot(path=str(Path(tempfile.gettempdir())/f'civ{width}.png'))
    page.set_viewport_size({'width':1280,'height':720})
    page.locator('#agePreview').click(timeout=20000)
    page.screenshot(path=str(Path(tempfile.gettempdir())/'album17.png'))
    page.evaluate('closeAges()')
    # Exercise the real buttons and day settlement without waiting for wall time.
    print('METRO',page.evaluate("""()=>[economy.newcomers,externalMigrationSummary27(),metroAggregate17().totals,activeTribes().map(t=>[t.id,t.knowledge.length,era16(t),t.modern16.freeBeds,t.modern16.metro17?.capacity,t.modern16.metro17?.years]),economy.leisure13?.admissions,economy.education145?.lessonSeats,economy.transit10?.completed]"""))
    page.locator('#metroOpen17').click(timeout=20000)
    page.screenshot(path=str(Path(tempfile.gettempdir())/'metro17.png'))
    page.evaluate("$('metro17').close()")
    checks=page.evaluate("""async()=>{
      const assert=(ok,label)=>{if(!ok)throw Error(label)};
      const initialDay=day;
      $('speed').value='4';$('speed').onchange();
      $('runCentury').click();
      assert(hybridTargetDay===day+100&&running,'start');
      $('toggle').click();assert(!running&&hybridTargetDay===day+100,'pause');
      $('toggle').click();assert(running,'resume');
      for(let i=0;i<99;i++)step();
      assert(running&&hybridTargetDay===day+1&&day===initialDay+99,'early stop');
      step();await saveQueue;
      assert(!running&&hybridTargetDay===null&&$('speed').value==='4','finish');
      $('runCentury').click();$('runCentury').click();
      assert(!running&&hybridTargetDay===null&&$('speed').value==='4','cancel');
      $('runCentury').click();$('step').click();
      assert(day===initialDay+101&&!running&&hybridTargetDay===null,'single');
      const t={construction:2,grid:{deliveryRatio:.5}},a={mood:.5},b={mood:.5};
      const homes=[{h:{powerNeed:2,power:1},m:[a]},{h:{powerNeed:2,power:0},m:[b]}];
      settleGridBenefits17(t,homes);settleGridBenefits17(t,homes);
      assert(t.construction===2.5&&a.mood===.5125&&b.mood===.5,'distribution');
      const f={id:1,wage:2,money:2,posts:1,shifts:0},worker={finance:{job:1,contract25:{state:'待岗'}}};
      assert(!shiftAvailable17(worker,f),'standby');
      worker.finance.contract25.state='在职';assert(shiftAvailable17(worker,f),'funded');
      f.money=1;f.maintenance=true;f.stock=30;assert(!shiftAvailable17(worker,f),'unfunded');
      assert(people.every(p=>p.alive&&Number.isFinite(p.money)&&Number.isFinite(p.food)&&p.food>=-1e-6),'population');
      const h=buildings.find(b=>b.type==='house'&&lineageVacancy(b)>0);
      const p=people.find(p=>p.partner&&p.id<p.partner&&!p.expecting169);
      if(h&&p){
       const q=registry.get(p.partner);
       p.home=h.id;q.home=null;const before=lineageVacancy(h);
       p.expecting169={with:q.id,due:day,started:day-270};
       assert(lineageVacancy(h)===Math.max(0,before-1),'birth reservation');
       if(before)assert(birthStatus17(p,q)==='due','separated delivery');
      }
      return 'controls, power, employment, population passed';
    }""")
    print(checks)
    print(errors)
    browser.close()
    http.shutdown()
    assert not errors,errors
