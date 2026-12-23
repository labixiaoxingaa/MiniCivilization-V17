'use strict';

// Reuse a genuine civic hall on days without meetings. No park, firm, paid job or goods are created.
const RECREATION_CAP29=4,RECREATION_RANGE29=7;
let recreationIndex29=null;
function recreationPublic29(site){
 if(!site||site.type!=='council'||site.owner||site.private||site.urban?.private)return null;
 const c=cellAt(site.x,site.y);
 if(!c||c.building!==site.id||c.water)return null;
 return cellTribe(c)||null;
}
function recreationIndexFor29(){
 const old=recreationIndex29;
 if(old&&old.world===economy&&old.day===day&&old.rev===networkRevision&&old.count===buildings.length)return old.rows;
 const rows=[];
 for(const site of buildings){
  const town=recreationPublic29(site);
  if(town)rows.push({site,town:town.id});
 }
 recreationIndex29={world:economy,day,rev:networkRevision,count:buildings.length,rows};
 return rows;
}
function recreationBusy29(site,t){
 if(!t)return true;
 const paid=economy.leisure13?.runs?.[site.id];
 const proposal=economy.civicProjects?.open?.[t.id];
 return !!((paid?.day===day&&!paid.closed)||t.commons?.petition?.due===day||
  proposal?.phase==='debate'&&proposal.ballot===day||t.cityPlan?.pending?.at===day||
  (t.bill!=null&&day>t.bill.start));
}
function recreationEligible29(p){
 return !!(p?.alive&&p.age>=8&&p.health>=48&&p.energy>=.34&&!p.ill11&&!p.hunger&&p.food>=foodNeed(p)+.35&&
  !p.transit10&&!p.urbanMove&&!p.schoolCargo&&!p.carry12&&!lineageInTransit(p)&&!campaignAssignment(p)&&
  (p.recreationNext29??-1)<=day&&p.recreation29?.day!==day&&p.leisureAction13!==day&&
  !leisureHasPaidWork13(p)&&!(p.strikeUntil>=day));
}
function recreationUsed29(id){
 const b=economy.recreation29;
 return b?.day===day?(b.visitsToday[id]?.length||0):0;
}
function recreationAccess29(p,site,t){
 if(!recreationEligible29(p)||!buildings.includes(site)||recreationPublic29(site)?.id!==t||
  (p.tribeId!=null&&p.tribeId!==t)||recreationBusy29(site,tribes.find(q=>q.id===t))||
  recreationUsed29(site.id)>=RECREATION_CAP29)return null;
 if(routesDirty)networkChanged();
 const start=transportTile(p),end=transportTile(site);
 if(start==null||end==null||cells[start].water||dist(p,site)>RECREATION_RANGE29)return null;
 if(cells[start].building===site.id)return {depth:0,onSite:true};
 const r=transportLocalWalk(start,RECREATION_RANGE29,false,site.id).get(end);
 return r?{depth:r.depth,onSite:false}:null;
}
function recreationVisit29(p,site,t){
 const access=recreationAccess29(p,site,t);
 if(!access)return false;
 if(!access.onSite){
  moveToward(p,site.x,site.y,3,'walk');
  const arrival=transportTile(p);
  if(arrival==null||cells[arrival]?.building!==site.id){
   p.last='步行前往议事厅开放区，尚未到场';
   return false;
  }
 }
 const b=economy.recreation29??={day:-1,visitsToday:{},visits:0,lowCash:0,byTown:{},recent:[]};
 if(b.day!==day){b.day=day;b.visitsToday={};}
 const visitors=b.visitsToday[site.id]??=[];
 if(visitors.includes(p.id)||visitors.length>=RECREATION_CAP29)return false;
 const low=(p.money||0)<1,stats=b.byTown[t]??={visits:0,lowCash:0};
 visitors.push(p.id);b.visits++;stats.visits++;
 if(low){b.lowCash++;stats.lowCash++;}
 p.recreation29={day,site:site.id,kind:'publicCouncil'};p.recreationNext29=day+4;
 p.social=clamp((p.social||0)+.16,0,1);
 p.last='在议事厅闲时开放区参加免费邻里伸展';
 const item={day,town:t,site:site.id,person:p.id,kind:'publicCouncil',fee:0};
 b.recent.unshift(item);if(b.recent.length>48)b.recent.length=48;
 if(visitors.length===1)worldTrace('民生',{subject:tribes.find(q=>q.id===t)?.name||'聚落',
  action:'议事厅闲时开放',reason:'既有公用场地已有人实际到场，免费参加邻里伸展；没有新增公园、商品或工资。',
  delta:{fee:0},links:{site:site.id,town:t,person:p.id}});
 return true;
}
function recreationChoices29(p,choices){
 if(!recreationEligible29(p))return;
 let nearest=null;
 for(const {site,town} of recreationIndexFor29()){
  if(dist(p,site)>RECREATION_RANGE29||p.tribeId!=null&&p.tribeId!==town)continue;
  const entrance=recreationAccess29(p,site,town);
  if(entrance&&(!nearest||entrance.depth<nearest.depth||entrance.depth===nearest.depth&&site.id<nearest.site.id))
   nearest={site,town,depth:entrance.depth};
 }
 if(!nearest)return;
 const leisureNeed=1-clamp(p.social??.5,0,1);
 choices.push({name:'邻里伸展',score:5.1+3.1*leisureNeed+(p.age<30?.65:0)-nearest.depth*.12,
  reason:'闲时进入附近公用议事厅，免费活动，须实际到场并有空位。',
  perform:()=>recreationVisit29(p,nearest.site,nearest.town)});
}
function recreationSummary29(t=null){
 const id=typeof t==='number'?t:t?.id,b=economy.recreation29;
 const rows=recreationIndexFor29().filter(r=>id==null||r.town===id);
 const s=id==null?b:b?.byTown?.[id];
 const today=rows.reduce((n,q)=>n+recreationUsed29(q.site.id),0);
 const open=rows.filter(q=>!recreationBusy29(q.site,tribes.find(x=>x.id===q.town)));
 return {kind:'publicCouncil',sites:rows.length,open:open.length,capacity:open.length*RECREATION_CAP29,today,
  visits:s?.visits||0,lowCash:s?.lowCash||0,fee:0,recent:(b?.recent||[]).filter(q=>id==null||q.town===id).slice(0,8)};
}
function recreationPanel29(t=null){
 const s=recreationSummary29(t);
 return '<section class="wd12block" data-recreation29><h3>免费邻里活动</h3><p>既有议事厅闲时开放区 '+s.sites+' 处 · 今日开放 '+s.open+' 处 · 今天实际到访 '+s.today+' 次</p>'+
  '<p>累计 '+s.visits+' 次，其中随身不足 1 币时到访 '+s.lowCash+' 次。免费邻里伸展，每处每天最多 '+RECREATION_CAP29+' 人次；会议与演出时段让位，不计作新建公园。</p></section>';
}

