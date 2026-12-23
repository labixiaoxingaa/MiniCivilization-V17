'use strict';

const POLITY_FOUND_MIN24=10,POLITY_ORGANIZERS24=4;
function polityCanGovern24(t,m=t?livingMembers(t):[]){return !!t&&m.length>=3;}
function polityCanExpand24(t,m=t?livingMembers(t):[]){return !!t&&m.length>=POLITY_FOUND_MIN24&&(typeof politicalSovereign25!=='function'||politicalSovereign25(t)===t.id);}
function polityStatus24(t,m=t?livingMembers(t):[]){
 const population=m.length,homes=new Set(m.map(p=>p.home).filter(Boolean));
 const kind=!population?'archive':population<3?'remnant':population<POLITY_FOUND_MIN24?'settlement':t?.nation?'nation':'tribe';
 const label=({archive:'历史聚落',remnant:homes.size===1&&m.every(p=>p.home)?'幸存户':'遗民',settlement:'小聚落',tribe:'部落',nation:'国家'})[kind];
 const legacy=t?.name||'未命名';
 const base=legacy.replace(/(部落|国)$/,'')||legacy;
 const caption=kind==='tribe'||kind==='nation'?legacy:base+' · '+label;
 return {kind,label,caption,population,adults:m.filter(p=>p.age>=30).length,minimum:POLITY_FOUND_MIN24,
  canGovern:polityCanGovern24(t,m),canExpand:polityCanExpand24(t,m),identity:t?.id??null,historicalName:legacy};
}
function polityCaption24(t){return polityStatus24(t).caption;}
function polityUnattached24(p){
 return p?.alive&&p.tribeId==null&&!p.transit10&&!lineageInTransit(p);
}
function polityDependent24(p,accepted,parentTable=registry){
 if(!p?.alive||p.age>=30||p.transit10||lineageInTransit(p))return false;
 const guardians=(p.parents||[]).map(id=>parentTable.get(id)).filter(q=>q?.alive);
 if(!guardians.length||guardians.some(q=>!accepted.has(q.id)))return false;
 return guardians.some(q=>(p.home&&p.home===q.home)||dist(p,q)<=7);
}
function polityFoundRoster24(adults){
 const admitted=[...new Map(adults.filter(p=>polityUnattached24(p)&&p.age>=30).map(p=>[p.id,p])).values()];
 if(admitted.length<POLITY_ORGANIZERS24)return [];
 const accepted=new Set(admitted.map(p=>p.id));
 return admitted.concat(people.filter(p=>polityUnattached24(p)&&polityDependent24(p,accepted)));
}
function polityConnected24(seed,pool){
 if(!seed||!pool.includes(seed))return [];
 const connected=new Set([seed]);
 for(const p of connected)for(const q of pool)if(!connected.has(q)&&councilTie11(p,q)&&councilTie11(q,p))connected.add(q);
 return [...connected];
}
function polityPersonalRoster24(p){
 if(!polityUnattached24(p)||p.age<30)return [];
 const nearby=neighbors14(p,8).filter(q=>polityUnattached24(q)&&q.age>=30&&(q.x-p.x)**2+(q.y-p.y)**2<=64);
 return polityFoundRoster24(polityConnected24(p,nearby));
}
function polityFoundFromRoster24(founder,roster){
 // Re-check the exact list before assigning affiliation. Never fill gaps by searching farther.
 const actual=polityFoundRoster24(roster);
 if(actual.length<POLITY_FOUND_MIN24||!actual.some(p=>p.id===founder.id))return null;
 const name=tribeName(),x=Math.round(totalOf(actual,p=>p.x)/actual.length),y=Math.round(totalOf(actual,p=>p.y)/actual.length);
 const t=newTribe(name,clamp(x,0,W-1),clamp(y,0,H-1));
 t.founder=t.leader=founder.id;t.lastElection=day;
 for(const p of actual){setResidentTown17(p,t.id);p.rethink=true;}
 t.formation24={day,founder:founder.id,members:actual.map(p=>p.id),adults:actual.filter(p=>p.age>=30).length};
 t.polityContinuity24={kind:'tribe',since:day};
 trace11(t,'聚居',actual.length+' 位真实加入居民，含 '+t.formation24.adults+' 位成年组织者',founder.name+' 牵头成立部落','founded');
 civilizationEvent('聚居',founder.name+' 与实际加入的 '+actual.length+' 位居民成立「'+name+'」。');
 return t;
}
function politySecessionRoster24(t,adults,m){
 const members=new Set(m.map(p=>p.id));
 const eligible=p=>p?.alive&&p.tribeId===t.id&&p.id!==t.leader&&members.has(p.id)&&!p.transit10&&!lineageInTransit(p);
 const signed=[...new Map(adults.filter(p=>eligible(p)&&p.age>=30&&(p.autonomy11||0)>=(t.nation?30:15)).map(p=>[p.id,p])).values()];
 if(signed.length<POLITY_ORGANIZERS24)return [];
 const accepted=new Set(signed.map(p=>p.id));
 return signed.concat(m.filter(p=>eligible(p)&&polityDependent24(p,accepted)));
}
function polityContinuityDay24(){
 for(const t of tribes){
  const s=polityStatus24(t),old=t.polityContinuity24;
  if(!old){t.polityContinuity24={kind:s.kind,since:day};continue;}
  if(old.kind===s.kind)continue;
  t.polityContinuity24={kind:s.kind,since:day};
  const book=economy.polityContinuity24??={events:[]};
  const row={day,town:t.id,name:t.name,before:old.kind,after:s.kind,population:s.population};
  book.events.unshift(row);if(book.events.length>120)book.events.length=120;
  const reason=s.kind==='remnant'?'正式议事暂停；人员、财产、家户、旧订单与历史不移除。':
   s.kind==='settlement'?'按现有小聚落恢复或维持本地事务，尚未达到十人的部落规模。':
   s.kind==='archive'?'存续记录结束，既有历史保留。':'人口规模恢复，仍按原有资格和政治程序。';
  civilizationEvent('聚落延续',s.caption+'（'+s.population+' 人） · '+reason);
  worldTrace('聚落',{subject:s.caption,action:'人口层级变化',reason,delta:{population:s.population},links:{town:t.id}});
 }
}

