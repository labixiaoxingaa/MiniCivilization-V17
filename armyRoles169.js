
'use strict';
// Fictional campaign roles. Only the existing game's abstract contest scores are modified.
const ARMY_PROFILES169=Object.freeze([
 Object.freeze({key:'ward',labels:['聚落守阵队','城邦卫序队','工务守阵团','联城守阵团'],beats:'roam'}),
 Object.freeze({key:'roam',labels:['乡野游巡队','城邦巡回队','工务巡行团','联城巡行团'],beats:'relay'}),
 Object.freeze({key:'relay',labels:['互助支援队','公议支援队','工务协调团','联城协调团'],beats:'ward'})
]);
function armyRulesActive169(){
 return typeof civilYearDays169==='function'&&civilYearDays169()===360;
}
function armyCap169(x,hi=1){return Math.min(hi,Math.max(0,Number.isFinite(x)?x:0));}
function armyEligibleLevel169(t){
 if(!t||!Array.isArray(t.knowledge))return 0;
 const era=tribeEra(t),k=t.knowledge;
 if(era>=6&&k.includes('education')&&k.includes('trade')&&k.includes('university'))return 3;
 if(era>=5&&k.includes('education')&&k.includes('machinery'))return 2;
 if(era>=3&&k.includes('education')&&k.includes('trade'))return 1;
 return 0;
}
function armyFormation169(c,t,peopleHere){
 const side=t?.id===c?.attacker?'attacker':t?.id===c?.defender?'defender':null;
 if(!armyRulesActive169()||!side||c.phase==='ended')return null;
 const members=new Set((side==='attacker'?c.attackers:c.defenders)||[]);
 const people=[...new Map((peopleHere||[]).filter(p=>p?.alive&&p.tribeId===t.id&&p.health>0&&members.has(p.id)).map(p=>[p.id,p])).values()].sort((a,b)=>a.id-b.id);
 const eligible=armyEligibleLevel169(t);
 const totals=Object.fromEntries(ARMY_PROFILES169.map(x=>[x.key,0]));
 const weighted=Object.fromEntries(ARMY_PROFILES169.map(x=>[x.key,0]));
 const variants={};const units={};
 let available=0;
 for(const p of people){
  const f=armyCap169(p.food,8),e=armyCap169(p.energy),health=armyCap169(p.health,100);
  const active=!p.hunger&&health>=35&&f>=1&&e>=.15;
  const virtue=[(p.kind||0)*.55+(p.trust||0)*.25,(p.curiosity||0)*.52+(p.ambition||0)*.3,(p.outgoing||0)*.42+(p.kind||0)*.35];
  const score=(i)=>virtue[i]-.14*totals[ARMY_PROFILES169[i].key];
  const pick=[0,1,2].sort((a,b)=>score(b)-score(a)||a-b)[0],profile=ARMY_PROFILES169[pick];
  const proficiency=(p.skill||0)>=3.5&&f>=4&&e>=.40?3:(p.skill||0)>=2.5&&f>=3&&e>=.32?2:(p.skill||0)>=1&&f>=2&&e>=.22?1:0;
  const level=active?Math.min(eligible,proficiency):0;
  const prepared=active?(.5+e*.5)*(.75+health*.0025):0;
  const weight=prepared*(1+level*.10);
  totals[profile.key]++;
  weighted[profile.key]+=weight;
  const label=profile.labels[level];
  variants[label]=(variants[label]||0)+1;
  units[p.id]={key:profile.key,label,level,ready:active};
  if(active)available++;
 }
 const leaders=people.filter(p=>units[p.id]?.ready&&p.age>=36&&p.food>=2&&p.energy>=.3&&p.health>=55&&
    (p.trust||0)>=.44&&((p.skill||0)>=1.5||t.leader===p.id))
  .sort((a,b)=>armyLeaderRank169(b,t)-armyLeaderRank169(a,t)||a.id-b.id);
 const leader=available>=2?leaders[0]:null;
 const command=leader?Math.min(.025,(.01+armyCap169(leader.skill,8)*.0015)*(available/Math.max(1,people.length))):0;
 return {town:t.id,side,eligible,size:people.length,available,units,totals,weighted,variants,
   commander:leader?{id:leader.id,name:String(leader.name||('#'+leader.id)),command}:null};
}
function armyLeaderRank169(p,t){
 return armyCap169(p.skill,8)*.13+armyCap169(p.trust)*.6+armyCap169(p.health,100)*.002+(t.leader===p.id?.1:0);
}
function armyClash169(c,a,b,aMembers,bMembers){
 if(!armyRulesActive169()||!c||c.phase==='ended'||!a||!b||a.id===b.id)return {a:1,b:1,balance:0};
 const x=armyFormation169(c,a,aMembers),y=armyFormation169(c,b,bMembers);
 if(!x?.available||!y?.available)return {a:1,b:1,balance:0};
 const sum=o=>ARMY_PROFILES169.reduce((n,p)=>n+(o.weighted[p.key]||0),0);
 const sx=sum(x),sy=sum(y);
 if(!sx||!sy)return {a:1,b:1,balance:0};
 const cycle=ARMY_PROFILES169.reduce((n,p)=>n+
  (x.weighted[p.key]*y.weighted[p.beats]-y.weighted[p.key]*x.weighted[p.beats])/(sx*sy),0);
 const staffing=Math.min(x.available/x.size,y.available/y.size);
 const balance=Math.max(-.105,Math.min(.105,.08*cycle*staffing+(x.commander?.command||0)-(y.commander?.command||0)));
 return {a:1+balance,b:1-balance,balance};
}
function armyFrame169(c){
 if(!armyRulesActive169()||!c||c.phase==='ended')return null;
 const a=tribes.find(t=>t.id===c.attacker), b=tribes.find(t=>t.id===c.defender);
 if(!a||!b)return null;
 const am=campaignLiving(c.attackers||[]),bm=campaignLiving(c.defenders||[]);
 const f=armyClash169(c,a,b,am,bm);
 return {modifiers:[f.a,f.b],
  attacker:armyFormation169(c,a,am),defender:armyFormation169(c,b,bm)};
}
function armyRolesPanel169(frame){
 if(!frame)return '';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const row=(s,i)=>{
  if(!s)return '';
  const reported=Math.round(((frame.modifiers?.[i]??1)-1)*1000)/10;
  const units=Object.entries(s.variants).map(([k,n])=>esc(k)+' '+n+' 人').join(' · ')||'无在编居民';
  return '<p><b>'+(i?'防守方':'进攻方')+'</b> · 有准备 '+s.available+'/'+s.size+' · 将领 '+(s.commander?esc(s.commander.name):'暂无')+'<br>'+units+'<br>本轮抽象编组修正 '+(reported>0?'+':'')+reported+'%</p>';
 };
 return '<h3>战役编制</h3>'+row(frame.attacker,0)+row(frame.defender,1)+
  '<small>守阵 → 克游巡 → 克支援 → 克守阵。科技与时代只开放资格，实际编制受个人训练、口粮和体力限制。</small>';
}
