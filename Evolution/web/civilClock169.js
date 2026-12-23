
'use strict';
const CIV_DAY_MS169=12000;
const CIV_SPEEDS169=Object.freeze([1,2,4,8,32,128]);
const CIV_SEASONS169=Object.freeze(['春季','夏季','秋季','冬季']);
const civilClockState169={scope:null,elapsed:0,last:null};
function civilYearDays169(){return typeof economy!=='undefined'&&economy?.calendar169===360?360:120;}
function calendarScale169(){return civilYearDays169()/120;}
function calendarGate169(legacyStart){return (legacyStart-1)*calendarScale169()+1;}
function calendarEnd169(legacyEnd){return legacyEnd*calendarScale169();}
function civilYear169(n=day){return 1+Math.floor((Math.max(1,n)-1)/civilYearDays169());}
function civilDayInYear169(n=day){return (Math.max(1,n)-1)%civilYearDays169()+1;}
function calendarSeason169(n=day){return Math.floor((civilDayInYear169(n)-1)/(civilYearDays169()/4));}
function civilAgeUnit169(){return civilYearDays169()/2;}
function civilDaysToAdult176(p){
 if(p.age>=30)return 0;
 const unit=civilAgeUnit169(),pace=civilYearDays169()===360?3:1;
 return Math.ceil(Math.max(0,unit-(p.ageDays||0))/pace)+(29-p.age)*Math.ceil(unit/pace);
}
function civilAgeResident169(p){
 p.ageDays=(p.ageDays||0)+(civilYearDays169()===360&&p.age<30?3:1);
 if(p.ageDays>=civilAgeUnit169()){p.ageDays=0;p.age++;}
 return p.age;
}
function civilSpeed169(v){const n=Number(v);return CIV_SPEEDS169.includes(n)?n:1;}
function civilDayPeriod169(speed){return CIV_DAY_MS169/civilSpeed169(speed);}
function civilTimeVisual169(){return Math.min(23.999,24*civilClockState169.elapsed/CIV_DAY_MS169);}
function civilClockReset169(){civilClockState169.scope=economy;civilClockState169.elapsed=0;civilClockState169.last=null;}
function civilClockProgress169(now,speed,active){
 const c=civilClockState169;if(c.scope!==economy)civilClockReset169();
 if(!active){c.last=null;return false;}
 if(c.last==null){c.last=now;return false;}
 c.elapsed=Math.min(CIV_DAY_MS169,c.elapsed+Math.max(0,now-c.last)*civilSpeed169(speed));c.last=now;
 return c.elapsed>=CIV_DAY_MS169;
}
function civilPhase169(h){
 return h<5?'深夜':h<8?'清晨':h<12?'上午':h<14?'午间':h<18?'下午':h<21?'傍晚':'夜间';
}
function civilSolar169(h=civilTimeVisual169(),s=calendarSeason169(typeof day==='number'?day+1:1)){
 const rise=[6,5,6.25,7][s]??6, set=[18.5,19.75,18,17][s]??18;
 const mix=Math.max(0,Math.min(1,(h-rise+1)/2,(set-h+1)/2));
 return mix*mix*(3-2*mix);
}
function civilClockText169(){
 const h=civilTimeVisual169(),mins=Math.min(1439,Math.floor(h*60)),s=calendarSeason169(day+1);
 return '第 '+civilYear169(day+1)+' 年 · '+CIV_SEASONS169[s]+' '+(1+(civilDayInYear169(day+1)-1)%(civilYearDays169()/4))+
  ' 日 · '+String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')+
  ' '+civilPhase169(h)+(civilYearDays169()===120?' · 旧历':'');
}
function civilClockPaint169(){
 const clock=document.getElementById('civilClock169');if(!clock)return;
 const msg=civilClockText169();if(clock.textContent!==msg)clock.textContent=msg;
}
function civilNightRecovery169(p){
 if(civilYearDays169()!==360)return .055;
 if(p.hunger>0||p.health<35)return .045;
 const here=cellAt(p.x,p.y);
 const home=p.home!=null&&here?.building===p.home;
 const gain=home?.22:p.transit10?.035:here?.building?.11:.085;
 p.sleep169={day,atHome:!!home,recovered:Math.min(gain,Math.max(0,1-p.energy))};
 return gain;
}
function civilTakeRest169(p,home){
 if(civilYearDays169()!==360)return null;
 if(home&&!commuteOnSite(p,home)&&dist(p,home)>2){
  const employer=business(p.finance?.job);
  if(employer&&employer.tribe===p.tribeId&&home.id===p.home&&!p.carPlan&&
     v10TryCommute(p,{x:home.x,y:home.y,id:employer.id,tribe:p.tribeId,wage:employer.wage,home17:p.home}))return true;
  moveToward(p,home.x,home.y,3,'walk');
  if(!commuteOnSite(p,home)){p.energy=clamp(p.energy+.1,0,1);p.last='返家途中短休';return true;}
 }
 const sheltered=home&&commuteOnSite(p,home);
 if(sheltered)p.homeRest182=day;
 p.energy=clamp(p.energy+(sheltered?.42:.23),0,1);p.last=sheltered?'回到家中充分休息':'就近休息';
 return true;
}
// Internal age units are half a displayed year. Keep forecast and execution on
// one calendar-aware threshold; do not alter the existing 360-day waiting period.
function civilParentAgeMin169(){return civilYearDays169()===360?36:30;}
function conceptionDecision169(p,q,prob){
 if(civilYearDays169()===360&&expectingPair17(p,q))return day>=p.expecting169.due;
 if(!familyAge17(p)||!familyAge17(q))return false;
 if(civilYearDays169()===120)return random()<prob;
 if(random()>=prob/3)return false;
 p.expecting169={with:q.id,started:day,due:day+270};
 record('家庭',p.name+' 与 '+q.name+' 的家庭开始待产');
 return false;
}

