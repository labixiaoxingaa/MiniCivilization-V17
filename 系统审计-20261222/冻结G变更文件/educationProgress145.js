'use strict';
// Academic credentials are earned in paid-for buildings by physical attendance,
// and entrance examinations are deliberately separate from graduation.
const EDUCATION_145=Object.freeze({
 primary:{label:'小学',graduate:'primary',age:22,units:4},
 junior:{label:'初中',graduate:'junior',age:30,units:5,exam:'中考',ready:7},
 senior:{label:'高中',graduate:'senior',age:36,units:6,exam:'高考',ready:8},
 college:{label:'大学',graduate:'college',age:44,units:8}
});
const EDUCATION_LABEL_145={none:'暂无学历记录',primary:'小学毕业',junior:'初中毕业',senior:'高中毕业',college:'大学毕业'};
function educationBook145(){return economy.education145??={pupils:{},recent:[],graduations:{},exams:{},lessonSeats:0};}
function educationTownBook145(id){
 const b=educationBook145();return (b.towns??={})[id]??={id:+id,enrolled:0,lessonSeats:0,graduates:{},exams:{},highest:'none'};
}
function educationCredential145(p){
 const s=economy.education145?.pupils[p?.id],top=s?.credential||'none';
 return {level:top,label:EDUCATION_LABEL_145[top]||EDUCATION_LABEL_145.none,stage:s?.stage??null,
  practical:!!(p?.age>=30&&((p.skill||0)>=2||Object.values(p.practice11||{}).some(n=>typeof n==='number'&&n>=3))),
  units:s?.units||0,exams:Object.fromEntries(Object.entries(s?.exams||{}).map(([k,v])=>[k,{...v}]))};
}
function educationTownSite145(t,p,stage){
 if(!t?.knowledge.includes('education')||stage==='college'&&!t.knowledge.includes('university'))return [];
 return buildings.filter(b=>(stage==='college'?b.type==='academy':courseCampus155(t,b))&&
 cellTribe(cellAt(b.x,b.y))?.id===t.id&&dist(p,b)<=14&&
 (!b.privateSchool167||economy.education145?.pupils[p.id]?.class166===b.id))
 .sort((a,b)=>(stage!=='college'&&Number(b.type==='school')-Number(a.type==='school'))||dist(p,a)-dist(p,b)||a.id-b.id);
}
function educationTeacher145(p,t,stage){
 return p?.alive&&p.age>=30&&p.health>=50&&p.energy>=.25&&!p.hunger&&p.tribeId===t?.id&&
   (p.skill>=2||p.role===7||((p.practice11||{}).teach||0)>=3)&&
   (stage!=='college'||p.skill>=4||p.science>=5||educationCredential145(p).level==='college');
}
function educationTrace145(p,state,text,site=null,delta={}){
 const book=educationBook145();
 book.recent.unshift({day,person:p.id,town:p.tribeId,state,text,site:site?.id??null,delta});
 book.recent.length=Math.min(100,book.recent.length);
 worldTrace('教育',{subject:p.name,action:state,reason:text,delta,links:{person:p.id,town:p.tribeId,site:site?.id??null}});
}
function educationCampus145(p,t,s,b){
 return !!b&&!!t&&educationTownSite145(t,p,s.stage).some(x=>x.id===b.id)&&commuteOnSite(p,b)&&!p.transit10&&!lineageInTransit(p);
}
function educationReady145(p,s){
 const r=EDUCATION_145[s?.stage];
 if(!r||p.age<r.age||s.units<r.units)return null;
 if(r.exam)return day>=(s.retry??0)?'exam':null;
 return 'graduate';
}
function educationIssue145(p,s,stage,site){
 if(s.credential===stage)return false;
 s.credential=stage;(s.graduations??={})[stage]={day,site:site.id,town:p.tribeId};
 const g=educationBook145().graduations;g[stage]=(g[stage]||0)+1;
 const e=educationTownBook145(p.tribeId);e.graduates[stage]=(e.graduates[stage]||0)+1;
 if(Object.keys(EDUCATION_LABEL_145).indexOf(stage)>Object.keys(EDUCATION_LABEL_145).indexOf(e.highest))e.highest=stage;
 educationTrace145(p,'取得'+EDUCATION_LABEL_145[stage], '达到修读与年龄要求，由教师在校园完成毕业认证；升学资格需另记',site,{units:s.units});
 return true;
}
function educationAdvanceStage145(s,stage){
 s.stage=stage;s.units=0;s.retry=0;s.sites={};s.firstLesson=null;
}
function educationAssess145(p,t,s,site,teacher,classId=null){
 if(!educationCampus145(p,t,s,site)||!classTeacherPermit166(teacher,t,s.stage,site,classId)||!commuteOnSite(teacher,site)||p.health<40||p.hunger||s.assess===day)return false;
 const ready=educationReady145(p,s),rule=EDUCATION_145[s.stage];
 if(!ready||!s.sites[site.id])return false;
 const paper=ready==='exam'&&typeof educationExamGrade166==='function'?educationExamGrade166(p,t,s,site,rule.exam):null;
 const noPaper=ready==='exam'&&s.class166!=null&&!paper;
 if(noPaper){
  s.waitingExam166=rule.exam;
  if(s.stage!=='junior'||s.credential==='junior')return false;
 }
 if(paper)delete s.waitingExam166;
 const roomBook=(educationBook145().assessRooms??={}),room=roomBook[site.id]?.day===day?roomBook[site.id]:(roomBook[site.id]={day,used:0});
 if(room.used>=8)return false;
 room.used++;s.assess=day;
 if(noPaper){educationIssue145(p,s,'junior',site);return true;}
 if(ready==='graduate'){
  educationIssue145(p,s,rule.graduate,site);
  educationAdvanceStage145(s,rule.graduate==='primary'?'junior':'complete');
  return true;
 }
 // Students may finish the current school even if the entrance paper fails.
 educationIssue145(p,s,rule.graduate,site);
 const attempts=s.exams[rule.exam]??={attempts:0,passed:false};
 attempts.attempts++;attempts.last=day;
 if(paper)attempts.paper166={...paper,day,town:t.id,site:site.id};
 const rows=educationBook145().exams,c=rows[rule.exam]??={sat:0,passed:0};c.sat++;const tc=educationTownBook145(t.id).exams[rule.exam]??={sat:0,passed:0};tc.sat++;
 // More in-person study and good conditions can recover a failed sitting.
 const score=s.units+Math.min(1,(p.skill||0)*.45)+(p.energy>=.50?.5:0);
 if(paper?paper.passed:score+1e-8>=rule.ready){
  attempts.passed=true;attempts.passDay=day;c.passed++;tc.passed++;
  educationTrace145(p,rule.exam+'通过','通过升学考试；已取得下一学段入学资格，不等于取得下一学段学历',site,paper?{score:paper.score,total:paper.total,threshold:paper.required,revision:paper.revision}:{score,threshold:rule.ready});
  educationAdvanceStage145(s,rule.graduate==='junior'?'senior':'collegeEligible');
 }else{
  s.retry=day+12;
  educationTrace145(p,rule.exam+'未通过','保留当前毕业证；继续上课，至少十二天后可重考',site,paper?{score:paper.score,total:paper.total,threshold:paper.required,revision:paper.revision}:{score,threshold:rule.ready});
 }
 return true;
}
function educationLessonPriority145(p,site){
 const s=economy.education145?.pupils[p.id];
 return Number(!!(s&&EDUCATION_145[s.stage]&&s.last!==day&&!p.hunger&&commuteOnSite(p,site)));
}
function educationRecordLesson145(teacher,site,pupils,classId=null){
 const b=economy.education145,t=tribeOf(teacher);
 if(!b||!classTeacherPermit166(teacher,t,'primary',site,classId)||!commuteOnSite(teacher,site))return 0;
 let n=0;const rooms=b.rooms??={};
 const room=rooms[site.id]?.day===day?rooms[site.id]:(rooms[site.id]={day,seats:0,teachers:{}});
 if(room.teachers[teacher.id])return 0;
 const seats=site.type==='school'?12:8;
 for(const p of pupils){
  const s=b.pupils[p.id];
  if(room.seats+n>=seats||!s||(s.class166!=null&&s.class166!==classId)||!EDUCATION_145[s.stage]||s.last===day||p.health<40||p.hunger||p.tribeId!==t.id||
    !educationCampus145(p,t,s,site)||!classTeacherPermit166(teacher,t,s.stage,site,classId))continue;
  s.last=day;s.firstLesson??=day;s.units++;s.sites[site.id]=(s.sites[site.id]||0)+1;n++;
   courseBookTeach155(teacher,t,site,p,s);
 }
 if(n){recordPublicWork182(teacher,t,'教书');metric16(t,'lessons17',n);room.seats+=n;room.teachers[teacher.id]=true;b.lessonSeats+=n;educationTownBook145(t.id).lessonSeats+=n;}
 return n;
}
function educationEnrollCollege145(p,t,s,site,teacher){
 if(s.stage!=='collegeEligible'||!s.exams['高考']?.passed||!educationCampus145(p,t,{stage:'college'},site)||
   !educationTeacher145(teacher,t,'college')||!commuteOnSite(teacher,site))return false;
 educationAdvanceStage145(s,'college');
 educationTrace145(p,'大学注册','本人到具备大学条件和实际导师的研究院注册；仍没有大学文凭',site);return true;
}

function schoolFacility167(b){return b.type==='school'||!!b.schoolAnnex167;}
function schoolCapacity167(site){return site.schoolAnnex167?8:12;}
const SCHOOL_CLOCK167='08:00 到校 · 12:00 校餐与午休 · 13:30 授课 · 16:30 放学';
function schoolCampusBreak167(p,t,site,c){
 if(!p?.alive||p.tribeId!==t.id||!commuteOnSite(p,site)||p.health<40||
    p.transit10||lineageInTransit(p)||campaignAssignment(p)||p.schoolBreakDay167===day)return;
 p.schoolBreakDay167=day;
 const stats=c.campus167??={meals:0,grain:0,rests:0,lastDay:-1};
 if(stats.lastDay!==day){stats.lastDay=day;stats.mealToday=0;stats.restToday=0;}
 if(p.energy<.4){
  p.energy=Math.min(1,p.energy+.18);stats.rests++;stats.restToday++;
 }
 if(site.privateSchool167||!c.pupils.includes(p.id)||!compulsoryChild166(p,educationBook145())||p.food>=foodNeed(p)*1.2)return;
 const stock=ensureStock(t),reserve=publicProvision153(t);
 const portion=Math.min(.65,Math.max(0,stock.food||0),reserve.available,Math.max(0,2.4-(stats.grainToday?.day===day?stats.grainToday.amount:0)));
 if(portion<.18)return;
 stock.food-=portion;
 const eaten=Math.min(portion,Math.max(0,foodNeed(p)*.55));
 p.food+=portion-eaten;
 flow11('schoolLunch167',eaten);
 if(eaten>=Math.min(.4,foodNeed(p)*.55))p.hunger=0;
 stats.meals++;stats.mealToday++;stats.grain+=portion;
 if(stats.grainToday?.day!==day)stats.grainToday={day,amount:0};
 stats.grainToday.amount+=portion;
 fiscalRelief161(t,p,'公校午餐',0,portion);
}
const SCHOOL_TOPICS166=['arithmetic','fractions','logic'];
const SCHOOL_STAGES166=new Set(['primary','junior','senior']);
const SCHOOL_TOPIC_LABEL166={arithmetic:'算术',fractions:'分数',logic:'逻辑'};
let schoolPlanMemo166={key:null,world:null,towns:new Map()};
function schoolRole166(p,t,stage='primary'){
 return p?.alive&&p.tribeId===t.id&&p.age>=30&&
  (p.role===7||p.skill>=2||((p.practice11||{}).teach||0)>=3);
}
function schoolReady166(p){
 return p?.alive&&!p.hunger&&p.food>=Math.max(.75,foodNeed(p))&&p.energy>=.25&&p.health>=40&&
  !p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p);
}
function classTeacherPermit166(p,t,stage,site,classId){
 if(classId==null)return educationTeacher145(p,t,stage);
 const c=economy.education145?.classes166?.[classId],s=c?.session;
 const named=(s?.teacher?.id===p?.id&&s?.teacher?.day===day)||(s?.coverArrived?.id===p?.id&&s?.coverArrived?.day===day);
 return !!named&&c.site===site.id&&c.town===t?.id&&schoolRole166(p,t,stage)&&p.health>=50&&p.energy>=.16&&!p.hunger;
}
function schoolRows166(){return educationBook145().classes166??={};}
function schoolPlan166(t){
 const key=archiveId+':'+day;
 if(schoolPlanMemo166.key!==key||schoolPlanMemo166.world!==economy)schoolPlanMemo166={key,world:economy,towns:new Map()};
 if(schoolPlanMemo166.towns.has(t.id))return schoolPlanMemo166.towns.get(t.id);
 const out={rows:[],people:new Map()};schoolPlanMemo166.towns.set(t.id,out);
 if(!t.knowledge.includes('education'))return out;
 const b=educationBook145(),store=schoolRows166(),m=livingMembers(t);
 const schools=buildings.filter(x=>schoolFacility167(x)&&courseCampus155(t,x)).sort((a,b)=>a.id-b.id);
 const available=new Set(schools.map(x=>x.id)),reservedTeachers=new Set();
 for(const c of Object.values(store)){
  if(c.town===t.id&&!available.has(c.site)){c.closed=day;c.session=null;}
 }
 for(const site of schools){
  let c=store[site.id];
  if(!c||c.town!==t.id||c.closed!=null){
   if(c){
    const archive=b.classHistory166??=[];
    archive.push({site:c.site,town:c.town,closed:c.closed??day,reason:c.town!==t.id?'辖区变更':'原班关闭',teacher:c.teacher,lessons:c.lessons,seats:c.seats,promotions:c.promotions,missed:c.missed,last:c.last||null});
    if(archive.length>80)archive.splice(0,archive.length-80);
   }
   c=store[site.id]={id:site.id,site:site.id,town:t.id,pupils:[],teacher:null,until:0,next:day,lessons:0,seats:0,promotions:0,missed:0};
  }
  const teacher=registry.get(c.teacher);
  if(!schoolRole166(teacher,t)||c.until<day||reservedTeachers.has(c.teacher)){c.teacher=null;}
  if(c.teacher!=null)reservedTeachers.add(c.teacher);
  c.pupils=c.pupils.filter(id=>{
   const p=registry.get(id),s=b.pupils[id];
   if(p?.alive&&p.tribeId===t.id&&SCHOOL_STAGES166.has(s?.stage)&&s.class166===c.id&&(!site.privateSchool167||schoolSponsor167(t,site)&&schoolCanAfford167(p)))return true;
   if(s?.class166===c.id)delete s.class166;
   return false;
  });
  out.rows.push({c,site});
 }
 const priority=p=>compulsoryChild166(p,b)?(schoolHousehold166(p).money<2?3:2):0;
 for(const p of m.map(p=>({p,rank:priority(p)})).sort((a,b)=>b.rank-a.rank||a.p.id-b.p.id).map(x=>x.p)){
  const s=b.pupils[p.id];if(!SCHOOL_STAGES166.has(s?.stage))continue;
  let old=out.rows.find(x=>x.c.id===s.class166&&x.c.pupils.includes(p.id));
  const sponsorEligible=schoolCanAfford167(p);
  if(old&&!old.site.privateSchool167&&!old.c.session&&sponsorEligible&&(p.curiosity||0)>=.6&&
     (s.privateTry167??-999)+18<=day){
   const paid=out.rows.filter(({site,c})=>site.privateSchool167&&c.pupils.length<schoolCapacity167(site)&&
        schoolSponsor167(t,site)&&dist(p,site)<=14&&(commuteOnSite(p,site)||lineagePath(p,site).length))
     .sort((a,b)=>dist(p,a.site)-dist(p,b.site)||a.site.id-b.site.id)[0];
   if(paid){
    old.c.pupils=old.c.pupils.filter(id=>id!==p.id);
    s.class166=paid.c.id;s.privateTry167=day;paid.c.pupils.push(p.id);old=paid;
   }
  }
  if(old){out.people.set(p.id,{...old,role:'pupil'});continue;}
  if(s.class166!=null)delete s.class166;
  const best=out.rows.filter(({site,c})=>c.pupils.length<schoolCapacity167(site)&&dist(p,site)<=14&&
    (!site.privateSchool167||sponsorEligible&&schoolSponsor167(t,site)))
   .sort((x,y)=>(sponsorEligible?Number(!!y.site.privateSchool167)-Number(!!x.site.privateSchool167):0)||dist(p,x.site)-dist(p,y.site)||x.site.id-y.site.id)
   .find(({site})=>commuteOnSite(p,site)||lineagePath(p,site).length);
  if(best){s.class166=best.c.id;best.c.pupils.push(p.id);out.people.set(p.id,{...best,role:'pupil'});}
 }
 for(const row of out.rows){
  const {c,site}=row;
  if(!c.pupils.length)continue;
  if(c.teacher==null){
   const teacher=m.filter(p=>schoolRole166(p,t)&&p.health>=50&&!out.people.has(p.id)&&!reservedTeachers.has(p.id)&&dist(p,site)<=12)
    .sort((a,b)=>(dist(a,site)+(schoolReady166(a)?0:5)-(a.role===7?1:0))-(dist(b,site)+(schoolReady166(b)?0:5)-(b.role===7?1:0))||a.id-b.id)
    .slice(0,10).find(p=>commuteOnSite(p,site)||lineagePath(p,site).length);
   if(teacher){c.teacher=teacher.id;c.until=day+30;reservedTeachers.add(teacher.id);}
  }
  if(c.teacher!=null)out.people.set(c.teacher,{...row,role:'teacher'});
  if(!c.session&&day>=c.next)c.session={opened:day,topic:SCHOOL_TOPICS166[c.lessons%SCHOOL_TOPICS166.length],pupils:{},teacher:null};
  if(c.session&&day-c.session.opened>=1&&c.session.cover==null){
   const instructor=registry.get(c.teacher);
   if(!schoolReady166(instructor)||dist(instructor,site)>3){
    const cover=m.filter(p=>schoolRole166(p,t)&&p.health>=50&&schoolReady166(p)&&!out.people.has(p.id)&&!reservedTeachers.has(p.id)&&dist(p,site)<=4&&(commuteOnSite(p,site)||lineagePath(p,site).length))
     .sort((a,b)=>dist(a,site)-dist(b,site)||a.id-b.id)[0];
    if(cover){c.session.cover=cover.id;reservedTeachers.add(cover.id);}
   }
  }
  if(c.session?.cover!=null){
   const cover=registry.get(c.session.cover);
   if(schoolRole166(cover,t)&&!out.people.has(cover.id))out.people.set(cover.id,{...row,role:'cover'});
  }
 }
 return out;
}
function schoolChoice166(p,t,choices){
 const r=schoolPlan166(t).people.get(p.id);if(!r)return false;
 const {c,site,role}=r,session=c.session;
 // An off-day is not an invitation to create a parallel lesson or exam.
 if(!session||role==='pupil'&&session.served167?.[p.id]!=null)return true;
 const campus=commuteOnSite(p,site)&&p.alive&&p.health>=(role==='pupil'?40:50)&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p);
 if(!campus&&(!schoolReady166(p)||(role!=='pupil'&&p.health<50)))return true;
 choices.push({name:role==='pupil'?'按课表到校':'按课表授课',score:role==='pupil'?14:15,
  reason:'已登记固定班级；实际到校并完成课程才计入出勤',
  perform:()=>{
   if(c.session!==session)return;
   if(!commuteOnSite(p,site))moveToward(p,site.x,site.y,3,'walk');
   if(!commuteOnSite(p,site)){p.last='前往固定班级';return;}
   if(role==='pupil'){session.pupils[p.id]=day;p.last='08:00 到校签到，等待午餐休息及课程';}
   else{session[role==='cover'?'coverArrived':'teacher']={id:p.id,day};p.last='按课表到校准备授课';}
  }});
 return true;
}
function schoolClose166(){
 const b=economy.education145;if(!b||b.schoolClosedDay182===day)return;
 b.schoolClosedDay182=day;
 for(const t of activeTribes()){
  const plan=schoolPlan166(t);
  for(const {c,site} of plan.rows){
   const session=c.session;if(!session)continue;
   const validTeacher=r=>r?.day===day&&classTeacherPermit166(registry.get(r.id),t,'primary',site,c.id)&&commuteOnSite(registry.get(r.id),site);
   for(const mark of [session.teacher,session.coverArrived]){
    const p=registry.get(mark?.id);if(mark?.day===day&&p?.health>=50)schoolCampusBreak167(p,t,site,c);
   }
   const mark=validTeacher(session.teacher)?session.teacher:validTeacher(session.coverArrived)?session.coverArrived:null;
   const instructor=mark&&registry.get(mark.id);
   const served=session.served167??={};
   let present=c.pupils.filter(id=>served[id]==null&&session.pupils[id]===day).map(id=>registry.get(id)).filter(p=>p?.alive&&commuteOnSite(p,site));
   for(const p of present)schoolCampusBreak167(p,t,site,c);
   present=present.filter(p=>!p.hunger&&p.health>=40&&p.energy>=.16&&p.food>=Math.max(.5,foodNeed(p)*.65));
   if(site.privateSchool167)present=instructor?privateSchoolSession167(t,site,c,instructor,present):[];
   let assessed=0,advance=0,learners=[];
   if(instructor)for(const p of present){
    const s=b.pupils[p.id];if(!SCHOOL_STAGES166.has(s?.stage))continue;
    const before=s.stage;
    if(educationAssess145(p,t,s,site,instructor,c.id)){
     assessed++;served[p.id]=day;if(s.stage!==before){advance++;c.promotions++;}continue;
    }
    if(s.last!==day)learners.push(p);
   }
   const seats=instructor?educationRecordLesson145(instructor,site,learners,c.id):0;
   if(seats)for(const p of learners){
    const s=b.pupils[p.id];
    if(s.last===day){
     served[p.id]=day;(s.mastery166??={})[session.topic]=(s.mastery166[session.topic]||0)+1;
     s.attended166=(s.attended166||0)+1;
     p.skill=Math.max(p.skill,Math.min(instructor.skill,p.skill+.08));
    }
   }
   if(seats||assessed){
    if(seats){c.lessons++;c.seats+=seats;practice11(instructor,'teach');flow11('lessons',seats);}
    c.last={day,teacher:instructor.id,topic:session.topic,seats,assessed,advance,cover:instructor.id!==c.teacher};
    session.firstTaught167??=day;
    educationTrace145(instructor,'班级实际授课或考核',SCHOOL_TOPIC_LABEL166[session.topic]+'，到场教学 '+seats+' 座次，考核 '+assessed+' 人',site,{seats,assessed,advance});
   }
   const counts={served:c.pupils.filter(id=>served[id]!=null).length,hungry:0,tired:0,unwell:0,travel:0,arrived:0,other:0,teacher:!!instructor};
   for(const id of c.pupils){
    if(served[id]!=null)continue;
    const p=registry.get(id);if(!p?.alive)continue;
    if(p.hunger||p.food<Math.max(.75,foodNeed(p)))counts.hungry++;
    else if(p.energy<.25)counts.tired++;
    else if(p.health<40)counts.unwell++;
    else if(commuteOnSite(p,site))counts.arrived++;
    else if(lineagePath(p,site).length)counts.travel++;
    else counts.other++;
   }
   c.attendance167={day,...counts};
   if(counts.served>=c.pupils.length||session.firstTaught167!=null&&
      (day-session.opened>=5||day-session.firstTaught167>=2)){
    c.next=day+1;c.session=null;
   }else if(day-session.opened>=5){
    c.missed++;c.next=day+1;c.session=null;
   }
  }
 }
}

function compulsoryChild166(p,b){
 if(!p?.alive||p.age<10||p.age>=34)return false;
 return (courseLevels155[b.pupils[p.id]?.credential||'none']||0)<2;
}
function schoolHousehold166(p){
 const parents=(p.parents||[]).map(id=>registry.get(id)).filter(q=>q?.alive&&q.home!=null&&q.home===p.home&&q.tribeId===p.tribeId);
 return {money:(p.money||0)+parents.reduce((s,q)=>s+.25*Math.max(0,(q.money||0)-2),0),
         food:(p.food||0)+parents.reduce((s,q)=>s+.25*Math.max(0,(q.food||0)-2*foodNeed(q)),0)};
}
function compulsorySchools166(t){
 if(!t.knowledge.includes('education'))return [];
 return buildings.filter(x=>schoolFacility167(x)&&!x.privateSchool167&&courseCampus155(t,x));
}
function compulsoryCoverage166(){
 const b=educationBook145();
 const byTown=b.coverage166??={};
 for(const t of activeTribes()){
  const m=livingMembers(t),schools=compulsorySchools166(t);
  const surveyed={day,eligible:0,enrolled:0,assigned:0,attended:0,noSchool:0,unreachable:0,waitSeat:0};
  for(const p of m){
   if(!compulsoryChild166(p,b))continue;
   surveyed.eligible++;
   let s=b.pupils[p.id];
   const options=schools.filter(x=>dist(p,x)<=14).sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id);
   const c=s?.class166!=null?b.classes166?.[s.class166]:null;
   const enrolledInClass=c?.town===t.id&&c.closed==null&&c.pupils?.includes(p.id)&&schools.some(x=>x.id===c.site);
   const privatePlace=c?.town===t.id&&c.closed==null&&c.pupils?.includes(p.id)&&buildings.find(x=>x.id===c.site&&x.privateSchool167&&courseCampus155(t,x));
   if(privatePlace)surveyed.privateAssigned=(surveyed.privateAssigned||0)+1;
   if(enrolledInClass){surveyed.assigned++;}
   else if(!options.length)surveyed.noSchool++;
   else{
    const reachable=options.find(x=>commuteOnSite(p,x)||lineagePath(p,x).length);
    if(!reachable)surveyed.unreachable++;
    else{
     surveyed.waitSeat++;
     if(!s){
      s=b.pupils[p.id]={enrolled:day,stage:'primary',units:0,credential:'none',last:-1,retry:0,exams:{},sites:{},compulsory166:true};
      educationTownBook145(t.id).enrolled++;
      educationTrace145(p,'义务教育入籍','附近有可达学校；登记后仍需实到上课，满班则候补',reachable);
     }
    }
   }
   if(s)surveyed.enrolled++;
   if(s?.last>=day-11&&s.attended166>0)surveyed.attended++;
  }
  byTown[t.id]=surveyed;
 }
}
function compulsoryAid166(){
 const b=economy.education145;if(!b||b.aidClosedDay182===day)return;
 b.aidClosedDay182=day;
 const aid=b.aid166??={};
 for(const t of activeTribes()){
  if(!t.knowledge.includes('education'))continue;
  const m=livingMembers(t),budget=ensureStock(t),price=Math.max(.2,quote(t,'food'));
  const cashFloor=fiscalCushion161(t,m),grainOpen=publicProvision153(t,m);
  let cashRoom=Math.min(1.6,Math.max(0,budget.money-cashFloor));
  let grainRoom=Math.min(2.4,budget.food,grainOpen.available);
  const row=aid[t.id]??={cash:0,grain:0,cashGrants:0,mealGrants:0,last:[]};
  const pool=m.filter(p=>compulsoryChild166(p,b)&&b.pupils[p.id]?.class166!=null&&day-(b.pupils[p.id].lastAid166??-999)>=5)
   .map(p=>({p,s:b.pupils[p.id],means:schoolHousehold166(p)}))
   .filter(({p,means})=>means.money<price*1.65&&means.food<foodNeed(p)*2)
   .sort((a,b)=>(b.p.hunger||0)-(a.p.hunger||0)||a.means.money-b.means.money||a.p.id-b.p.id);
  for(const {p,s,means} of pool.slice(0,4)){
   const c=b.classes166?.[s.class166];
   if(c&&buildings.some(x=>x.id===c.site&&x.privateSchool167))continue;
   const site=c&&buildings.find(x=>x.id===c.site&&schoolFacility167(x));
   if(!site||c.town!==t.id||c.closed!=null||!c.pupils.includes(p.id)||!courseCampus155(t,site))continue;
   let cash=0,grain=0;
   if(grainRoom>=.18&&commuteOnSite(p,site)){
    grain=Math.min(grainRoom,budget.food,.8,Math.max(0,foodNeed(p)*1.75-p.food));
    if(grain>=.18){budget.food-=grain;p.food+=grain;row.grain+=grain;row.mealGrants++;grainRoom-=grain;const fb=t.fiscal161?.open;if(fb?.day===day)fb.schoolGrain166=(fb.schoolGrain166||0)+grain;}
    else grain=0;
   }
   if(!grain&&cashRoom>=.12){
    const n=Math.min(cashRoom,.60,Math.max(0,price*1.25-means.money));
    if(n>=.12){
     cash=moveCash(budget,p,n);
     if(cash){recordCash(p,cash,'义务教育助学补贴');fiscalNote161(t,'义务教育助学补贴',-cash);row.cash+=cash;row.cashGrants++;cashRoom-=cash;}
    }
   }
   if(!cash&&!grain)continue;
   fiscalRelief161(t,p,grain?'到校校餐':'困难学生现金助学',cash,grain,true);
   s.lastAid166=day;
   row.last.unshift({day,student:p.id,site:site.id,cash,grain});row.last.length=Math.min(row.last.length,24);
   educationTrace145(p,grain?'到校领取助学口粮':'获义务教育助学补贴','核对家庭基本储备，只使用国库余款或公仓余粮；不计入授课出勤',site,{cash,grain});
  }
 }
}
function compulsoryPanel166(t){
 const b=economy.education145,entries=t?[b?.coverage166?.[t.id]].filter(Boolean):Object.values(b?.coverage166||{});
 const rows=t?[b?.aid166?.[t.id]].filter(Boolean):Object.values(b?.aid166||{});
 const sum=(rs,k)=>rs.reduce((n,r)=>n+(r[k]||0),0);
 const n=sum(entries,'eligible'),att=sum(entries,'attended');
 const plans=(t?[t]:activeTribes()).filter(u=>u.schoolBuild167).map(u=>{
  const p=u.schoolBuild167;return '<p>'+escapeHTML(u.name)+' · 政府校舍 '+p.finished+' / 私校 '+p.privateFinished+' 座竣工 · '+escapeHTML(p.status||'')+
   (p.site?' ('+p.site.join(', ')+')':'')+'</p>';
 }).join('');
 if(!entries.length)return '<h3>义务教育覆盖与助学</h3><p>等待覆盖普查。</p>';
 return '<h3>义务教育覆盖与助学</h3><p>适龄 '+n+' · 已入籍 '+sum(entries,'enrolled')+
  ' · 公校已分班 '+sum(entries,'assigned')+' · 私校 '+sum(entries,'privateAssigned')+' · 近12天实到 '+att+'（'+(n?Math.round(100*att/n)+'%':'暂无适龄')+'）</p>'+
  '<p>附近无校 '+sum(entries,'noSchool')+' · 路不通 '+sum(entries,'unreachable')+' · 候补 '+sum(entries,'waitSeat')+
  ' · 实付助学 '+sum(rows,'cash').toFixed(2)+' 币 / '+sum(rows,'grain').toFixed(2)+' 份口粮</p>'+plans;
}

function educationClassPanel166(t){
 const rows=Object.values(economy.education145?.classes166||{}).filter(c=>c.closed==null&&(!t||t.id===c.town));
 if(!rows.length)return '<h3>固定班级与课表</h3><p>尚未形成固定班级。</p>'+compulsoryPanel166(t);
 const list=rows.slice(0,12).map(c=>{
  const teacher=registry.get(c.teacher),last=c.last,a=c.attendance167;
  const visits=c.session?Object.values(c.session.pupils).filter(d=>d===day).length:0;
  const timetable=c.session?'等待到场：今日学生 '+visits+' 人':'下一课第 '+c.next+' 天';
  const site=buildings.find(x=>x.id===c.site);
  return '<p>'+(site?.privateSchool167?'付费私校':site?.schoolAnnex167?'附设公立教室':'公立学校')+' #'+c.site+' · '+escapeHTML(teacher?.name||'待聘教师')+' · 在册 '+c.pupils.length+
   ' · '+timetable+' · 累计 '+c.lessons+' 课 / '+c.seats+' 座次 / '+c.promotions+' 次升学'+
   (last?' · 最近第 '+last.day+' 天，实到 '+last.seats:'')+
   (a?' · 缺粮 '+a.hungry+' / 体力低 '+a.tired+' / 未到校但有路 '+a.travel+' / 当日'+(a.teacher?'有教师到场':'无教师到场'):'')+'</p>';
 });
 return '<h3>固定班级与课表</h3><p>'+SCHOOL_CLOCK167+'（日制演算中的校内时段）</p>'+list.join('')+compulsoryPanel166(t);
}

function educationChoices145(p,choices){
 const t=tribeOf(p),b=economy.education145;
 courseWritingChoices155(p,choices);
 if(t&&b&&schoolChoice166(p,t,choices))return;
 if(!b||!t||p.hunger||p.food<2||p.health<40||p.energy<.25||p.transit10||lineageInTransit(p))return;
 const s=b.pupils[p.id];
 if(s&&s.stage!=='complete'){
  const stage=s.stage==='collegeEligible'?'college':s.stage;const campus=educationTownSite145(t,p,stage);
  const instructors=livingMembers(t).filter(q=>q!==p&&educationTeacher145(q,t,stage)&&q.skill>p.skill);
  const place=campus.find(site=>instructors.some(q=>commuteOnSite(q,site)))||campus.find(site=>instructors.some(q=>dist(q,site)<=10));
  if(!place)return;
  choices.push({name:educationReady145(p,s)==='exam'?EDUCATION_145[s.stage].exam:'到校修读',score:p.age<30?9:7.7,
   reason:'老师和学校真实可达；本人到场才授课或考试',perform:()=>{
    if(!commuteOnSite(p,place)){moveToward(p,place.x,place.y,3,'walk');p.last='步行到学校';return;}
    const teacher=instructors.find(q=>commuteOnSite(q,place));
    if(teacher&&s.stage==='collegeEligible'&&educationEnrollCollege145(p,t,s,place,teacher))return;if(teacher&&educationAssess145(p,t,s,place,teacher))return;
    p.last='到校等候课程';
   }});return;
 }
 if(!educationTeacher145(p,t,'primary')||s?.stage&&s.stage!=='complete')return;
 const waiting=educationTownSite145(t,p,'primary').find(site=>livingMembers(t).some(q=>{
  const e=b.pupils[q.id];return q!==p&&e&&e.stage!=='complete'&&q.skill<p.skill&&e.last!==day&&commuteOnSite(q,site)&&educationCampus145(q,t,e,site)&&educationTeacher145(p,t,e.stage);
 }));
 if(waiting)choices.push({name:waiting.type==='academy'&&educationCredential145(p).level==='college'?'教授授课':'去学校任教',score:8.8,reason:'已有真实在校学员等候；实际授课才记学分',perform:()=>{
   if(!commuteOnSite(p,waiting)){moveToward(p,waiting.x,waiting.y,3,'walk');p.last='步行前去授课';return;}
   teachAction(p,waiting);
 }});
}
function educationDay145(){
 compulsoryAid166();
 schoolClose166();
 if(day%6)return;
 compulsoryCoverage166();
 for(const t of activeTribes()){
  if(!t.knowledge.includes('education'))continue;
  const m=livingMembers(t),teachers=m.filter(p=>educationTeacher145(p,t,'primary'));
  if(!teachers.length)continue;
  for(const p of m){
   if(p.age<10||p.age>24||!p.home||economy.education145?.pupils[p.id])continue;
   const site=educationTownSite145(t,p,'primary').find(b=>teachers.some(q=>dist(q,b)<=12)&&lineagePath(p,b).length);
   if(!site)continue;
   educationBook145().pupils[p.id]={enrolled:day,stage:'primary',units:0,credential:'none',last:-1,retry:0,exams:{},sites:{}};
   educationTownBook145(t.id).enrolled++;educationTrace145(p,'取得学籍','附近有真实学校、教师和路线；尚未产生学分或学历',site);
  }
 }
}
function educationSummary145(){
 const b=economy.education145,rows=Object.values(b?.pupils||{}),stages={};
 for(const s of rows)stages[s.stage]=(stages[s.stage]||0)+1;
 return {students:rows.filter(s=>s.stage!=='complete').length,graduates:{...b?.graduations},exams:Object.fromEntries(Object.entries(b?.exams||{}).map(([k,v])=>[k,{...v}])),stages,lessonSeats:b?.lessonSeats||0,curriculum:curriculumSummary155(),towns:Object.values(b?.towns||{}).map(t=>({...t,students:people.filter(p=>p.alive&&p.tribeId===t.id&&b.pupils[p.id]?.stage&&b.pupils[p.id].stage!=='complete').length,graduates:{...t.graduates},exams:Object.fromEntries(Object.entries(t.exams).map(([k,v])=>[k,{...v}]))})),recent:(b?.recent||[]).map(x=>({...x,delta:{...x.delta}}))};
}


const courseTech155=new Set(['farming','woodcraft','craft','education','masonry','metal','irrigation','sanitation','silos','greenhouse','machinery','power','rail','accounting','rotation','university']);
const courseLaw155=new Set(['balance','heat','fluids','fall','foundation','motion','momentum','elastic','energy','circuit','induction','electrostatics','optics']);
const courseLevels155={none:0,primary:1,junior:2,senior:3,college:4};
function schoolOwnedSite167(t,b){
 return !!t&&!!b&&cellAt(b.x,b.y)?.building===b.id&&cellTribe(cellAt(b.x,b.y))?.id===t.id;
}
function schoolAnnexCandidate167(t,b){
 return schoolOwnedSite167(t,b)&&['academy','council'].includes(b.type)&&!b.schoolAnnex167;
}
function courseCampus155(t,b){
 return schoolOwnedSite167(t,b)&&(['school','academy'].includes(b.type)||b.type==='council'&&!!b.schoolAnnex167);
}
function courseKnown155(t,p,kind,id){
 if(kind==='tech')return courseTech155.has(id)&&t.knowledge.includes(id)&&(p.lore11?.[id]||0)>=1;
 if(kind!=='law'||!courseLaw155.has(id)||!t.laws?.[id])return false;
 return t.laws[id].discoverer===p.id||(p.theory155?.[id]||0)>=1||t.trials?.[id]?.filter(r=>r.id===p.id).length>=2;
}
function courseWriter155(t,p){
 const books=economy.education145?.texts155?.[t.id]||{};
 const topics=[...Object.keys(p.lore11||{}).map(id=>({kind:'tech',id})),...Object.keys(t.laws||{}).map(id=>({kind:'law',id}))];
 return topics.filter(x=>courseKnown155(t,p,x.kind,x.id)&&!courseCampus155(t,buildings.find(b=>b.id===books[x.kind+':'+x.id]?.site)))
  .sort((a,b)=>Number(['machinery','metal','masonry','foundation','elastic'].includes(b.id))-Number(['machinery','metal','masonry','foundation','elastic'].includes(a.id)))[0];
}
function courseTitle155(kind,id){return kind==='tech'?technology.find(k=>k.id===id)?.name||id:principles[id]?.[0]||id;}
function coursePublish155(p,t,site,x){
 if(!x||!courseCampus155(t,site)||!commuteOnSite(p,site)||!p.alive||p.tribeId!==t.id||p.age<30||p.hunger||p.food<2.5||p.energy<.35||p.wood<.25||
    !t.knowledge.includes('education')||!courseKnown155(t,p,x.kind,x.id))return false;
 const b=educationBook145(),books=(b.texts155??={})[t.id]??={};
 const k=x.kind+':'+x.id;if(books[k]&&courseCampus155(t,buildings.find(o=>o.id===books[k].site)))return false;
 p.wood-=.25;p.energy=Math.max(0,p.energy-.075);
 books[k]={kind:x.kind,id:x.id,site:site.id,author:p.id,day};
 if(x.kind==='tech'){const trans=t.transmission11??={};(trans[x.id]??={since:day,empty:0}).archive=site.id;}
 p.last='编写教材《'+courseTitle155(x.kind,x.id)+'》';
 educationTrace145(p,'教材入馆',p.last,site,{wood:.25});
 return true;
}
function courseWritingChoices155(p,choices){
 const t=tribeOf(p);if(!t?.knowledge.includes('education')||p.age<30||p.hunger||p.food<3.3||
  p.energy<.45||p.wood<.25||p.transit10||lineageInTransit(p)||campaignAssignment(p)||(p.id+day)%5)return;
 const x=courseWriter155(t,p);if(!x)return;
 const b=educationTownSite145(t,p,'primary').find(b=>courseCampus155(t,b)&&(commuteOnSite(p,b)||retailRoute(p,b).length));
 if(!b)return;
 choices.push({name:'编写学校教材',score:10.5,reason:'本人掌握或已实测验证；实际到校并消耗0.25木料才可入馆',perform:()=>{
  if(!commuteOnSite(p,b)){moveToward(p,b.x,b.y,3,'walk');p.last='前往学校整理实验记录';return;}
  coursePublish155(p,t,b,x);
 }});
}
function courseBookTeach155(teacher,t,site,p,s){
 if(!courseCampus155(t,site)||!commuteOnSite(teacher,site)||!commuteOnSite(p,site))return null;
 const books=Object.values(economy.education145?.texts155?.[t.id]||{});
 const rank=({primary:1,junior:2,senior:3,college:4})[s.stage]||0;
 const intro=new Set(['farming','woodcraft','craft','balance','heat','census','education']);
 const get=b=>b.kind==='tech'?(p.lore11?.[b.id]||0):(p.theory155?.[b.id]||0);
 const eligible=books.filter(b=>b.site===site.id&&(b.kind==='tech'?t.knowledge.includes(b.id):!!t.laws?.[b.id])&&get(b)<1&&
  (rank>1||intro.has(b.id))&&(courseKnown155(t,teacher,b.kind,b.id)||educationTeacher145(teacher,t,s.stage)));
 eligible.sort((a,b)=>get(b)-get(a)||a.day-b.day);
 const x=eligible[0];if(!x)return null;
 const bag=x.kind==='tech'?(p.lore11??={}):(p.theory155??={});
 const old=bag[x.id]||0,added=rank>=3?.5:.36;bag[x.id]=Math.min(1,old+added);
 const tb=educationTownBook145(t.id);tb.textSeats155=(tb.textSeats155||0)+1;
 const sb=educationBook145();sb.textSeats155=(sb.textSeats155||0)+1;
 if(bag[x.id]>=1){
  tb.mastered155=(tb.mastered155||0)+1;
  educationTrace145(p,'掌握课程',p.name+' 完成《'+courseTitle155(x.kind,x.id)+'》',site,{topic:x.id,kind:x.kind});
 }
 return x;
}
function researchEducationFactor155(p,k){
 if(!courseTech155.has(k.id)&&!academyCivil30.has(k.id))return 1;
 const degree=courseLevels155[educationCredential145(p).level]||0;
 const basic=[0,.04,.08,.15,.25][degree];
 const keys=needed(k).filter(id=>courseLaw155.has(id));
 const mastery=keys.length?keys.reduce((n,id)=>n+Math.min(1,p.theory155?.[id]||0),0)/keys.length:0;
 return 1+basic+.12*mastery;
}
function curriculumSummary155(t=null){
 const b=economy.education145,towns=t?[t]:activeTribes();
 return {towns:towns.map(o=>{const holdings=Object.values(b?.texts155?.[o.id]||{});return {id:o.id,
  stock:holdings.length,usable:holdings.filter(r=>courseCampus155(o,buildings.find(x=>x.id===r.site))).length,
  classes:b?.towns?.[o.id]?.textSeats155||0,mastered:b?.towns?.[o.id]?.mastered155||0,
  titles:holdings.slice(-8).reverse().map(r=>({title:courseTitle155(r.kind,r.id),site:r.site,day:r.day,author:r.author}))};
 })};
}
function academyRecovery155(p,t,r,choices){
 if(!r||r.until<day||!p.alive||p.transit10||lineageInTransit(p)||campaignAssignment(p))return;
 const s=ensureStock(t),site=buildings.find(b=>b.id===r.site&&courseCampus155(t,b)),need=3.6-p.food;
 if(site&&need>=.3&&p.energy>=.18&&p.academyMeal155!==day&&dist(p,site)<=12){
  const extra=()=>Math.max(0,Math.min(s.food,publicProvision153(t).available));
  if(extra()>=.3&&(commuteOnSite(p,site)||retailRoute(p,site).length))choices.push({name:'到书院领研究口粮',score:p.food<2?16:15,reason:'先保障居民应急储粮；只有本人到书院才发公粮，不计研究工日',perform:()=>{
   if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');p.last='赴书院领取公粮';return;}
   const n=Math.min(1.2,3.6-p.food,extra());
   if(n<.3||p.academyMeal155===day)return;
   s.food-=n;p.food+=n;p.academyMeal155=day;
   fiscalRelief161(t,p,'书院到场救急口粮',0,n);
   t.academyOffice.relief155=(t.academyOffice.relief155||0)+n;
   p.last='在书院领取 '+n.toFixed(1)+' 份公粮，未记研究出勤';
  }});
 }
 if(p.energy<.33&&p.food>=2.1){
  const home=buildings.find(b=>b.id===p.home&&b.type==='house');
  const rest=home&&commuteOnSite(p,home)?home:site&&commuteOnSite(p,site)?site:
   home&&dist(p,home)<=16&&retailRoute(p,home).length?home:null;
  if(rest)choices.push({name:'研究员补休',score:15.5,reason:'先自然恢复体力，不计班次；不增加研究点',perform:()=>{
   if(!commuteOnSite(p,rest)){moveToward(p,rest.x,rest.y,3,'walk');p.last='回住所休息';return;}
   p.energy=Math.min(1,p.energy+.5);p.last='在住处或书院休息恢复体力';
  }});
 }
}

function schoolAnchor167(p){
 return (p.home!=null&&buildings.find(b=>b.id===p.home))||p;
}
function schoolCanAfford167(p,fee=.75){
 const payers=[...(p.parents||[]).map(id=>registry.get(id)),p].filter(q=>q?.alive&&q.tribeId===p.tribeId&&(q===p||q.home!=null&&q.home===p.home));
 return payers.filter(q=>!q.hunger&&q.food>=Math.max(2,foodNeed(q)*2)&&(q.money||0)>=8+fee)
   .sort((a,b)=>b.money-a.money||a.id-b.id)[0]||null;
}
function schoolSponsor167(t,b){
 const p=registry.get(b?.privateSchool167?.owner);return p?.alive&&p.tribeId===t.id?p:null;
}
function schoolPlotOwned167(t,site){
 const d=buildingTypes.school;
 for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++){
  if(cellTribe(cellAt(site.x+i,site.y+j))?.id!==t.id)return false;
 }
 return true;
}
function schoolGap167(t,m){
 const b=educationBook145(),schools=compulsorySchools166(t),missing=[],saturated=[];
 const counts=new Map(schools.map(site=>[site.id,0]));
 const kids=m.filter(p=>compulsoryChild166(p,b)).map(p=>({p,a:schoolAnchor167(p)}));
 for(const {p,a} of kids){
  const c=b.classes166?.[b.pupils[p.id]?.class166];
  if(c?.town===t.id&&c.closed==null&&c.pupils.includes(p.id)&&counts.has(c.site))counts.set(c.site,counts.get(c.site)+1);
 }
 for(const {p,a} of kids){
  const c=b.classes166?.[b.pupils[p.id]?.class166];
  if(c?.town===t.id&&c.closed==null&&c.pupils.includes(p.id)&&counts.has(c.site))continue;
  const nearby=schools.filter(s=>dist(a,s)<=14).sort((x,y)=>dist(a,x)-dist(a,y)||x.id-y.id);
  const reachable=nearby.filter(s=>lineagePath(a,s).length||commuteOnSite(a,s));
  if(!reachable.length){missing.push({p,a});continue;}
  const spare=reachable.find(s=>counts.get(s.id)<schoolCapacity167(s));
  if(spare)counts.set(spare.id,counts.get(spare.id)+1);
  else saturated.push({p,a});
 }
 return {missing,saturated,kids};
}
function schoolExpansion167(t,m,s){
 if(!t.knowledge.includes('education')||!siteReady('school',t)||!polityCanGovern24(t,m))return null;
 const last=t.schoolBuild167;
 if(last&&day-last.checked<6)return null;
 const {missing,saturated,kids}=schoolGap167(t,m),wood=Math.ceil(buildingTypes.school.cost/8);
 const gaps=[...missing,...saturated],privateDemand=kids.filter(({p})=>schoolCanAfford167(p)),privates=buildings.filter(b=>b.type==='school'&&b.privateSchool167&&courseCampus155(t,b));
 const note=t.schoolBuild167={checked:day,noCampus:missing.length,capacity:saturated.length,eligible:kids.length,privateDemand:privateDemand.length,status:'公立可达学位充足',finished:last?.finished||0,privateFinished:last?.privateFinished||0};
 if(!gaps.length&&(!t.knowledge.includes('trade')&&(t.urban||0)<2||
    privateDemand.length<4||privates.length>=Math.ceil(privateDemand.length/12)))return null;
 const isPrivate=!gaps.length,demand=isPrivate?privateDemand:gaps;
 if(!isPrivate&&(s.wood<1||s.money-fiscalCushion161(t,m)<1.6)){note.status=s.wood<1?'待筹公有木料':'国库扣除保底后不足';return null;}
 const sponsor=isPrivate?m.filter(p=>p.age>=34&&!p.hunger&&p.food>=4&&p.money>=18&&p.wood>=wood)
  .sort((a,b)=>b.money-a.money||a.id-b.id)[0]:null;
 if(isPrivate&&!sponsor){note.status='私校待私人出资与备料';return null;}
 const instructors=m.filter(p=>schoolRole166(p,t)&&p.health>=50);
 if(!instructors.length){note.status='缺合格教师';return null;}
 const d=buildingTypes.school,blocked=[...activeTribes().map(q=>q.project).filter(Boolean),...Object.values(economy.civicProjects?.open||{}).flatMap(j=>[j.land,j.utility].filter(Boolean))];
 const candidates=[];
 for(const a of cells){
  if(!isPrivate&&(t.construction<buildingTypes.school.cost||s.wood<wood))break;
  if(cellTribe(a)?.id!==t.id||!tileFree('school',a.x,a.y)||!schoolPlotOwned167(t,a))continue;
  const site={type:'school',x:a.x,y:a.y,w:d.w,h:d.h};
  if(blocked.some(j=>urbanLandOverlap(site,j)))continue;
  const served=demand.filter(({a})=>dist(a,site)<=12).length;if(!served)continue;
  const nearby=instructors.filter(p=>dist(schoolAnchor167(p),site)<=12);
  if(!nearby.length)continue;
  candidates.push({site,served,nearby,score:served*20-Math.min(...nearby.map(p=>dist(schoolAnchor167(p),site)))-v10LandPenalty(t,site)});
 }
 for(const {site,nearby} of candidates.sort((a,b)=>b.score-a.score||a.site.y-b.site.y||a.site.x-b.site.x).slice(0,24)){
  const reachable=demand.filter(({a})=>dist(a,site)<=12&&(commuteOnSite(a,site)||lineagePath(a,site).length)).length;
  if(!reachable||!nearby.some(p=>{const a=schoolAnchor167(p);return commuteOnSite(a,site)||lineagePath(a,site).length;}))continue;
  note.status=isPrivate?'私人筹建':'政府筹建';note.site=[site.x,site.y];note.reach=reachable;
  return {type:'school',weight:isPrivate?8:33,site,why:isPrivate?'有可支付学费的家庭，私人出资另建学校':'补足可达的义务教育校舍和学位',schoolBuild167:{private:isPrivate,owner:sponsor?.id??null}};
 }
 if(!isPrivate&&t.construction>=8){
  const rooms=buildings.filter(b=>schoolAnnexCandidate167(t,b))
    .map(site=>({site,n:demand.filter(({a})=>dist(a,site)<=12&&(commuteOnSite(a,site)||lineagePath(a,site).length)).length}))
    .sort((a,b)=>b.n-a.n||a.site.id-b.site.id);
  const best=rooms.find(({site,n})=>n>0&&instructors.some(p=>p.role===7&&dist(schoolAnchor167(p),site)<=12&&(commuteOnSite(schoolAnchor167(p),site)||lineagePath(schoolAnchor167(p),site).length)));
  if(best){const {site,n}=best;note.status='政府筹建附设公立教室';note.site=[site.x,site.y];note.reach=n;
    return {type:'school',weight:32,site:{x:site.x,y:site.y},why:'没有可用校地，在现有公共设施另设教室',schoolBuild167:{private:false,annex:site.id}};
  }
 }
 note.status=t.construction<8&&!isPrivate?'缺建设力':'无可达校址或附近缺教师';return null;
}
function schoolBuildPayer167(t,j,m){
 if(j.schoolBuild167.private){
  const owner=registry.get(j.schoolBuild167.owner);
  return owner?.alive&&owner.tribeId===t.id&&owner.money>=9?owner:null;
 }
 const s=ensureStock(t);return s.money-fiscalCushion161(t,m)>=.8?s:null;
}
function privateSchoolSession167(t,site,c,instructor,learners){
 const owner=schoolSponsor167(t,site),pay=.6;
 if(!owner||owner.money<8+pay)return [];
 const patrons=learners.map(p=>({p,payer:schoolCanAfford167(p)})).filter(x=>x.payer);
 if(!patrons.length)return [];
 const accepted=[];
 const ledger=site.privateSchool167;
 for(const {p,payer} of patrons){
  if(!schoolCanAfford167(p))continue;
  if(payer===owner){accepted.push(p);continue;}
  if(payer.money<8+.75)continue;
  const fee=moveCash(payer,owner,.75);
  if(fee<.75)continue;
  ledger.fees=(ledger.fees||0)+fee;recordCash(payer,-fee,'私校学费');recordCash(owner,fee,'私校学费');accepted.push(p);
 }
 if(accepted.length&&owner!==instructor){
  const wage=moveCash(owner,instructor,pay);ledger.wages=(ledger.wages||0)+wage;
  recordCash(owner,-wage,'私校教师工资');recordCash(instructor,wage,'私校教师工资');
 }
 return accepted;
}

