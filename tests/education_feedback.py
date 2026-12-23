"""Real index+step entry, temporary browser/save; no changes to user saves.
python -B tests/education_feedback.py [--baseline] [--natural-days 120] [--seed 2026]
Natural run and controlled mature-cohort fixture are reported separately.
"""
from pathlib import Path
import argparse, json, sys, threading, tempfile
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*args): pass
arg=argparse.ArgumentParser()
arg.add_argument('--baseline',action='store_true')
arg.add_argument('--natural-days',type=int,default=0)
arg.add_argument('--seed',type=int,default=2026)
args=arg.parse_args()
boot="""seed => {$('seed').value=seed;$('initial').value=80;$('worldSize').value='96';init();running=false;valley3D?.enable(false);cancelPendingSave();}"""
with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0), Quiet) as http, sync_playwright() as pw:
    server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);page=browser.new_page()
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    if args.baseline:
        bdir=Path(__file__).resolve().parents[1]/'_backup-before-causal-audit-20261222'
        for js in ['educationProgress145.js','educationExam166.js','institutions.js']:
            f=bdir/js
            if not f.is_file(): raise RuntimeError('missing backup '+str(f))
            page.route('**/'+js,(lambda path: (lambda r: r.fulfill(path=str(path),content_type='text/javascript; charset=utf-8')))(f))
    page.goto(f'http://127.0.0.1:{http.server_port}/');page.wait_for_function('!restoring')
    page.evaluate(boot,args.seed)
    if args.natural_days:
        # Read-only instrumentation; preserve RNG/state and exact returned multiplier.
        page.evaluate('''()=>{const original=window.researchEducationFactor155;
          window.eduCalls={total:0,amplified:0,byDegree:{},max:1};
          window.researchEducationFactor155=function(p,k){const x=original.apply(this,arguments),a=window.eduCalls;
            a.total++;if(x>1){a.amplified++;const d=educationCredential145(p).level;a.byDegree[d]=(a.byDegree[d]||0)+1;a.max=Math.max(a.max,x);}return x;};
        }''')
        for target in sorted(set(n for n in [1,30,90,180,365,args.natural_days] if 0<n<=args.natural_days)):
            page.evaluate("(d)=>{while(people.length&&day<d)step();cancelPendingSave();}",target)
            snap=page.evaluate("""()=>{const e=economy.education145||{};return {day,people:people.length,origin:$('origin').value,towns:activeTribes().length,educatedTowns:activeTribes().filter(t=>t.knowledge.includes('education')).length,civicProjects:activeTribes().reduce((n,t)=>n+(t.projects164?.shifts||0),0),students:Object.keys(e.pupils||{}).length,seats:e.lessonSeats||0,graduates:e.graduations||{},exams:e.exams||{},stages:Object.values(e.pupils||{}).reduce((n,s)=>(n[s.stage]=(n[s.stage]||0)+1,n),{}),researchCalls:window.eduCalls,research:activeTribes().map(t=>Object.keys(t.research||{}).length)};}""")
            print('NATURAL',json.dumps(snap,ensure_ascii=False),flush=True)
    page.evaluate(boot,args.seed)
    result=page.evaluate("""baseline=>{
      function ck(label,ok){if(!ok)throw Error(label);out.push(label);}
      const out=[];for(let n=0;n<20;n++)step();
      let site=buildings.find(b=>{let t=cellTribe(cellAt(b.x,b.y));return t&&livingMembers(t).length>=2;});
      if(!site){const city=activeTribes().find(t=>livingMembers(t).length>=2&&findBuildSite(t,'council'));if(city){const at=findBuildSite(city,'council');site=makeBuilding('council',at.x,at.y);}}
      if(!site)throw Error('fixture requires one owned building');
      const t=cellTribe(cellAt(site.x,site.y)),[p,teacher]=livingMembers(t).slice(0,2);
      // Isolate missing-input gates: local council, qualified teacher, attended classes.
      site.type='council';delete site.schoolAnnex167;
      for(const key of ['education','university'])if(!t.knowledge.includes(key))t.knowledge.push(key);
      Object.assign(p,{age:50,health:95,energy:1,food:8,hunger:0,x:site.x,y:site.y,transit10:null});
      Object.assign(teacher,{age:55,health:95,energy:1,food:8,hunger:0,role:7,x:site.x,y:site.y});
      if(!baseline){
        ck('unconverted council candidate only',schoolAnnexCandidate167(t,site)&&!courseCampus155(t,site));
        ck('foreign council ineligible',!schoolAnnexCandidate167({id:t.id+1000},site));
      }
      site.schoolAnnex167={opened:day,town:t.id};
      if(baseline){ck('old annex rejected',!courseCampus155(t,site));site.type='academy';}
      else {ck('built annex eligible for class',courseCampus155(t,site)&&schoolFacility167(site)&&educationTownSite145(t,p,'junior').includes(site));ck('annex not college or second project',!educationTownSite145(t,p,'college').includes(site)&&!schoolAnnexCandidate167(t,site));}
      const book=educationBook145(),c=(book.classes166??={})[site.id]={id:site.id,site:site.id,town:t.id,session:{}};
      function student(mastery=3){return book.pupils[p.id]={stage:'junior',units:9,credential:'primary',class166:c.id,sites:{[site.id]:9},retry:0,exams:{},mastery166:{arithmetic:mastery,fractions:mastery,logic:mastery}};}
      function sit(s,teacherPresent=true){day++;c.session.teacher=teacherPresent?{id:teacher.id,day}:null;return educationAssess145(p,t,s,site,teacher,c.id);}
      let s=student();ck('no teacher no exam',!sit(s,false)&&!s.exams['中考']);
      if(baseline){sit(s);sit(s);ck('old no-paper fixed class never advances',s.stage==='junior'&&s.credential==='junior'&&!s.exams['中考']&&!!s.waitingExam166);}
      else {
        let fresh=student();p.age=29;ck('under age no exam',!sit(fresh)&&!fresh.exams['中考']);p.age=50;fresh=student();fresh.units=0;ck('zero units no exam',!sit(fresh)&&!fresh.exams['中考']);
        fresh=student(0);sit(fresh);ck('number of units cannot substitute for topic mastery',fresh.stage==='junior'&&fresh.exams['中考'].paper166.score===0);
        s=student();sit(s);ck('junior standard paper -> senior without author',s.stage==='senior'&&s.exams['中考'].passed&&s.exams['中考'].paper166.revision<0);
        Object.assign(s,{units:12,sites:{[site.id]:12}});sit(s);ck('senior standard -> college eligibility not diploma',s.stage==='collegeEligible'&&s.credential==='senior'&&s.exams['高考'].passed);
        const k=technology.find(k=>k.id==='farming');const mult=researchEducationFactor155(p,k);
        ck('real credential enters eligible civil research',mult>=1.15&&professionProfile158(p,{sector:'food'}).level===3);
        // Hold plot, sowing, work, stress, weather and all other tech fixed.
        const oldKnowledge=t.knowledge.slice(),field={id:site.id,crop:20,work:40,spring:20,stress:0,land:{}};
        t.knowledge=t.knowledge.filter(id=>id!=='irrigation');const dry=farmCropHarvest(field,site).total;
        t.knowledge.push('irrigation');const wet=farmCropHarvest(field,site).total;t.knowledge=oldKnowledge;
        ck('same-field actual harvest with vs without irrigation '+dry+' -> '+wet,wet>dry&&dry>0);
        // A controlled, adult college-eligible learner must still attend an academy.
        const room=buildings.find(b=>b.type==='academy'&&courseCampus155(t,b))||(()=>{const at=findBuildSite(t,'academy');return at&&makeBuilding('academy',at.x,at.y);})();
        ck('valid university academy exists in isolated fixture',!!room&&courseCampus155(t,room));
        delete s.class166;teacher.skill=7;
        Object.assign(p,{x:room.x,y:room.y});Object.assign(teacher,{x:room.x,y:room.y});
        ck('on-campus college registration does not grant diploma',educationEnrollCollege145(p,t,s,room,teacher)&&s.stage==='college'&&s.credential==='senior');
        for(let n=0;n<8;n++){day++;const seats=educationRecordLesson145(teacher,room,[p]);if(seats!==1)throw Error('college attended seat missing '+n);}
        day++;ck('eight real college lessons and assessment yield degree',educationAssess145(p,t,s,room,teacher)&&s.stage==='complete'&&s.credential==='college');
        Object.assign(p,{x:site.x,y:site.y});Object.assign(teacher,{x:site.x,y:site.y});
        const bank=educationExamBank166();(bank.manualByTown??={})[t.id]=true;s=student();sit(s);sit(s);
        ck('manual mode waits until custom exam',s.stage==='junior'&&s.credential==='junior'&&!s.exams['中考']);
        const custom=educationExamPublish166(t,'中考','测试卷',1,[{topic:'arithmetic',op:'+',a:12,b:2}]);
        bank.manualByTown[t.id]=false;s=student();sit(s);ck('custom replaces standard',s.stage==='senior'&&s.exams['中考'].paper166.revision===custom.revision&&s.exams['中考'].paper166.total===1);
      }
      cancelPendingSave();return out;
    }""",args.baseline)
    print(('BEFORE' if args.baseline else 'AFTER'),json.dumps(result,ensure_ascii=False),flush=True)
    browser.close();http.shutdown()
    assert not errors,errors

