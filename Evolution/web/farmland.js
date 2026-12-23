'use strict';
// 每块田依附一处院落。地契、租约和已投入的劳动跨分户与继承保留。
function farmTerms(h){
 return h.land??={form:'share',signed:0,log:[],accounts:[],credit:0};
}
function farmNote(h,kind,msg,who=h.owner){
 const a=farmTerms(h);
 a.log.unshift({day,kind,msg});a.log.length=Math.min(20,a.log.length);
 lifeEvent(kind,h.id+' 号田 · '+msg,h.id,who);
}
function farmSeason(h){
 const d=calendarDay();
 return d<=calendarEnd169(30)?Math.min(h.crop,h.work):d<=calendarEnd169(60)?Math.max(0,h.work-(h.spring??Math.min(h.crop,h.work))):0;
}
function farmVacancy(h){
 return calendarDay()<=calendarEnd169(60)?Math.max(0,h.crop-farmSeason(h)):0;
}
function fieldYield(h,site){return farmCropHarvest(h,site).total;}
function farmTermsName(form){return ({share:'分成租',fixed:'定额租',redeem:'以租购田'})[form]||'分成租';}
function farmTenant(h,m){return !!registry.get(h.owner)?.alive&&!m.some(p=>p.id===h.owner);}
function farmLeader(m){
 return m.filter(p=>p.age>=30&&p.alive).sort((a,b)=>b.skill-a.skill||b.kind-a.kind||a.id-b.id)[0];
}
function farmSplit(h,m,t,gross,form=h.land?.form||'share'){
 const seed=Math.min(h.crop,Math.floor(gross*.25));
 const policy=t?.commons?.policy||'mutual';
 const levy=t?Math.floor(gross*(policy==='mutual'?.2:policy==='reserve'?.3:.05)):0;
 const due=form==='fixed'?h.crop*2:Math.floor(gross*.18);
 const cap=t?.rentLaw==='ceiling'?Math.floor(gross*.12):gross;
 const rent=farmTenant(h,m)?Math.min(due,cap,gross-levy-seed):0;
 // 赎田款单列，欠收之年先保证每人至少四份口粮。
 const target=h.land?.target??0;
 const purchase=form==='redeem'&&farmTenant(h,m)?
 Math.max(0,Math.min(target-(h.land?.credit||0),Math.floor(gross*.12),gross-seed-levy-rent-4*m.length)):0;
 return {gross,seed,levy,rent,purchase,keep:gross-seed-levy-rent-purchase};
}
function transferField(h,buyer,reason){
 const a=farmTerms(h),old=registry.get(h.owner);
 h.owner=buyer.id;
 a.form='share';a.signed=day;a.credit=0;a.target=0;a.transferred=day;a.buyer=null;
 const msg=`${old.name} 将田契转给 ${buyer.name}，${reason}。院落居住权和家仓不变。`;
 farmNote(h,'过户',msg,buyer.id);memory(buyer,h.id+' 号田 · '+msg);memory(old,h.id+' 号田 · '+msg);
 lifeBook().landTransfers=(lifeBook().landTransfers||0)+1;
}
function farmSettlement(h,m,t){
 const site=buildings.find(b=>b.id===h.id),a=farmTerms(h),v=lifeBook();
 if(!h.crop||a.accounts?.[0]?.year===v.year)return false;const calendar170=farmScheduled170(h)?{...a.cropCalendar170,planted:{...a.cropCalendar170.planted}}:null;const owner=registry.get(h.owner),{total:gross,parts}=farmCropHarvest(h,site),r=tenancyFieldSplit(h,m,t,gross,farmSplit(h,m,t,gross));
 if(r.duplicate)return false;
 if(t)commons(t).grain+=r.levy;
 owner.food+=r.rent+r.purchase;h.store+=r.keep;
 const poweredMargin=farmPoweredMargin22(h,site,r.gross);if(poweredMargin>0)flow11('farmRigAdditionalCrop',poweredMargin);
 const simpleMargin=farmSimpleMargin157(h,site,r.gross);if(simpleMargin>0)flow11('farmSimpleAdditional157',simpleMargin);
 const seedKept=farmSaveHarvestSeed(h,parts,r.seed),climate=farmCropWeatherSummary(h),landType=farmCultivarTerrain(site);
 const harvestDetail=parts.map(({kind,label,sown,n})=>({kind,label,sown,gross:n,kept:seedKept[kind]||0,landType,...climate}));
 metric16(t,'crops',r.gross);flow11('crop',r.gross);for(const row of parts){flow11('cropHarvest:'+row.kind,row.n);flow11('cropKept:'+row.kind,seedKept[row.kind]||0);}v.harvest+=r.gross;v.rents=(v.rents||0)+r.rent;v.redemptions=(v.redemptions||0)+r.purchase;
 owner.rentReceived=(owner.rentReceived||0)+r.rent;
 h.lastHarvest=r.gross;
 a.accounts.unshift({...r,day,year:v.year,owner:h.owner,form:r.contractForm||(farmTenant(h,m)?a.form:'own'),crop:h.crop,
   spring:h.spring??Math.min(h.work,h.crop),summer:h.work-(h.spring??Math.min(h.work,h.crop)),stress:h.stress,
   varieties:harvestDetail,calendar170,poweredMargin,simpleMargin,wages:a.wages||0,workers:{...a.workers}});
 a.accounts.length=Math.min(12,a.accounts.length);
 farmNote(h,'秋收',`${h.work} 班农活，收 ${r.gross} 份。留种 ${r.seed}、公粮 ${r.levy}、地租 ${r.rent}、赎田 ${r.purchase}，家仓净入 ${r.keep}。`);
 tenancyRecordHarvest(h,m,t,r);
 if(a.form==='redeem'&&a.target){
  a.credit+=r.purchase;
  if(a.credit>=a.target){
   const buyer=m.find(p=>p.id===a.buyer)||farmLeader(m);
   if(buyer)transferField(h,buyer,`以 ${a.credit} 份粮分期赎回`);
  }
 }
 if(typeof cropResearchObserve20==='function')cropResearchObserve20(h,site,t,harvestDetail);
 if(typeof farmResidueRecord21==='function')farmResidueRecord21(h,site,t,harvestDetail);
 ecologyRecordHarvest(h,farmHydrologySite(h,site),r.gross);
 h.crop=h.stress=h.work=h.spring=0;a.hiring=null;a.manual157=null;a.cropMix={};a.cropWeather=null;delete a.cropCalendar170;a.farmPowered22=null;
}
function fieldOffer(h,m,t){
 const owner=registry.get(h.owner),a=h.land;
 if(!owner?.alive||owner.age<30||a?.form==='redeem'||(a?.signed&&day-a.signed<civilYearDays169()))return null;
 const tenant=farmTenant(h,m);
 const landIndex14=t?.evo14?.districts?.find(x=>x.key===bucketRegion14(lineageDwelling(h.id)||t))?.land||1;
 const price=Math.round((.8+.2*landIndex14)*(9+Math.min(12,(h.lastHarvest||h.crop*12||60)/18))*(t?.rentLaw==='ceiling'?.78:1));
 const liquid=p=>p.money+Math.min(p.finance?.deposit||0,economy.bank.money);
 const pool=(tenant?m:t?livingMembers(t):[]).filter(p=>p.alive&&p.age>=30&&p.home&&
  p.id!==owner.id&&(tenant||p.home!==h.id)&&!p.loan&&liquid(p)>=price+4&&p.food>=2);
 const buyer=pool.sort((a,b)=>liquid(b)-liquid(a)||a.id-b.id)[0];
 // 外居田主接受按估价回购。自耕户只有在负债或周转紧张时才挂牌。
 const pressured=!!owner.loan||liquid(owner)<6||owner.hunger>0;
 if(!tenant&&!pressured)return null;
 return {owner,price,buyer,tenant};
}
function sellField(h,m,t){
 const o=fieldOffer(h,m,t);if(!o?.buyer)return false;
 const {owner,buyer,price}=o;
 liquidity(buyer,price);if(buyer.money<price)return false;
 const paid=moveCash(buyer,owner,price);
 recordCash(buyer,-paid,'购入田契 #'+h.id);recordCash(owner,paid,'出售田契 #'+h.id);
 transferField(h,buyer,(o.tenant?'本院优先购回':'因周转困难售田续耕')+'，成交 '+price+' 币');
 return true;
}
function signField(h,m,form){
 const a=farmTerms(h),leader=farmLeader(m);
 if(!leader||!farmTenant(h,m)||!['share','fixed','redeem'].includes(form)||form===a.form||a.form==='redeem'||(a.signed&&day-a.signed<civilYearDays169()))return false;
 a.form=form;a.signed=day;
 if(form==='redeem'){a.target=24;a.credit=0;a.buyer=leader.id;}
 const owner=registry.get(h.owner);
 farmNote(h,'立约',`${leader.name} 与 ${owner.name} 签订${farmTermsName(form)}。${form==='redeem'?'累计付清 24 份赎田粮后过户。':'一年内不得改约。'}`,leader.id);
 return true;
}
function fieldLawVote(t,groups){
 const ceiling=t.rentLaw!=='ceiling',voters=livingMembers(t).filter(p=>p.age>=30);
 const owners=new Set(),tenants=new Set();
 for(const [id,m] of groups){
  const h=lifeBook().houses[id];
  if(!h||localCouncil(m)!==t||!farmTenant(h,m))continue;
  owners.add(h.owner);for(const p of m)tenants.add(p.id);
 }
 let before=0;
 const yes=voters.filter(p=>{
  const wantsLimit=owners.has(p.id)?false:tenants.has(p.id)||p.kind>.62||p.hardship>=3||!!p.loan;
  if(ceiling===wantsLimit)before++;
  return ceiling===canvass(p,'rent',wantsLimit,owners.has(p.id)||tenants.has(p.id));
 }).length;
 return {yes,before,n:voters.length,ceiling,landlords:owners.size,tenants:tenants.size};
}
function fieldLaw(t,groups){
 const r=fieldLawVote(t,groups);
 if(!r.n||day<(t.nextRentVote||0))return false;
 t.nextRentVote=day+calendarEnd169(30);
 const won=r.yes*2>r.n;
 logCivicVote(t,'rent',r.ceiling,r.before,r.yes,r.n);
 if(won)t.rentLaw=r.ceiling?'ceiling':'free';
 t.rentResult=`第 ${day} 天 · ${r.ceiling?'租额上限 12%':'取消租额上限'}，${r.yes}/${r.n} 票，${won?'通过':'未通过'}`;
 const note14=t.rentResult.replace(/^第\s*\d+\s*天\s*·\s*/,'');lifeEvent('公决',t.name+' · '+note14);civilizationEvent('田政',t.name+' · '+note14);
 return true;
}
function hireField(h,m,t,manual){
 const a=farmTerms(h);
 if(!farmVacancy(h)||!t||a.hiring||calendarDay()%calendarEnd169(30)===0)return false;
 const payer=m.filter(p=>p.age>=30&&p.money>=3.5).sort((a,b)=>b.money-a.money)[0];
 if(!payer)return false;
 a.hiring={payer:payer.id,tribe:t.id,end:day+(calendarDay()<=calendarEnd169(30)?calendarEnd169(30):calendarEnd169(60))-calendarDay(),left:Math.min(4,farmVacancy(h)),manual};
 farmNote(h,'招工',`${payer.name} 发布 ${a.hiring.left} 班短工，完工每班付 1.5 币，季末截止。`,payer.id);
 return true;
}
let localFieldJobs=new Map();
function prepareField(h,m,t,d){
 const a=farmTerms(h);
 if(d===1){a.wages=0;a.workers={};h.spring=0;a.farmPowered22=null;}
 if(d===calendarGate169(31)||d>calendarGate169(31)&&d<=calendarEnd169(61)&&h.spring==null)h.spring=Math.min(h.crop,h.work);
 if(a.hiring&&(day>a.hiring.end||!farmVacancy(h)||!m.some(p=>p.id===a.hiring.payer)))a.hiring=null;
 if(!t)return;
 // 绝收风险才触发自主招工，玩家可更早安排。
 if((d===calendarGate169(24)||d===calendarGate169(54))&&farmVacancy(h)>3)hireField(h,m,t,false);
 if(a.hiring){
  if(!localFieldJobs.has(t.id))localFieldJobs.set(t.id,[]);
  localFieldJobs.get(t.id).push(h);
 }
 if((d===calendarGate169(26)||d===calendarGate169(56))&&farmTerms(h).form!=='redeem'){
  const offer=fieldOffer(h,m,t);
  if(offer?.buyer&&(!offer.tenant||offer.owner.loan||offer.owner.money<5))sellField(h,m,t);
 }
}
function workField(p,h){
 if(!farmVacancy(h))return;
 farmOrder15(p,h);
 const power=farmOperate22(p,h);if(power&&power.mode!=='work')return;
 const extra=power?power.extra:farmImplement(p,h);h.work+=1+extra;p.energy=Math.max(0,p.energy-.08-.06*extra);p.skill+=.025;
 const a=farmTerms(h);a.workers??={};a.workers[p.id]=(a.workers[p.id]||0)+1;
 if(!power&&extra){const k=calendarDay()<=calendarEnd169(30)?'spring':'summer',m=a.manual157??={};m[k]=(m[k]||0)+extra;}
 practice11(p,"field");p.last=`为 ${h.id} 号田出工，本季完成 ${farmSeason(h)}/${h.crop} 班`+(extra?(power?'、实耗电动农具多做 '+extra+' 班':'，用耕具多做一班'):'');
 if(!farmVacancy(h))a.hiring=null;
}
function shortWork(p,choices){
 if(p.age<30||p.food<2||p.energy<.26||campaignAssignment(p)||p.strikeUntil>=day)return;
 const jobs=localFieldJobs.get(p.tribeId);if(!jobs)return;
 const h=jobs.find(h=>h.id!==p.home&&h.land.hiring&&registry.get(h.land.hiring.payer)?.money>=1.5&&farmVacancy(h)>0);
 if(!h)return;
 const j=h.land.hiring,employer=registry.get(j.payer),b=buildings.find(b=>b.id===h.id);if(!b)return;
 choices.push({name:'农忙短工',score:6+(p.money<8?3:0)+(p.finance?.job?0:2)-dist(p,b)*.13,
  reason:`${h.id} 号院还需 ${j.left} 班，日结 1.5 币`,
  perform:()=>{
   if(!commuteOnSite(p,b)){moveToward(p,b.x,b.y,2);p.last='赶往 '+h.id+' 号田应工';return;}
   if(!farmVacancy(h)||employer.money<1.5)return;
   const paid=moveCash(employer,p,1.5);
   recordCash(p,paid,'农忙短工');recordCash(employer,-paid,'支付短工');finance(p).paid+=paid;
   workField(p,h);h.land.wages=(h.land.wages||0)+paid;
   p.last+='，领薪 1.5 币';
   if(--j.left<=0)h.land.hiring=null;
   farmNote(h,'短工',p.name+' 完成一班，'+employer.name+' 支付 1.5 币。',p.id);
  }});
}

function landAct(action){
 if(lifeBusy||aiRound)return;
 const groups=householdGroups(),m=groups.get(lifeHome),h=lifeBook().houses[lifeHome];
 if(!m||!h)return;
 const t=localCouncil(m);
 let ok=false;
 if(action==='law'&&t)ok=fieldLaw(t,groups);
 if(action==='sale')ok=sellField(h,m,t);
 if(action==='hire')ok=hireField(h,m,t,true);
 if(['fixed','share','redeem'].includes(action))ok=signField(h,m,action);
 if(action==='cancel'&&h.land?.hiring){
  h.land.hiring=null;farmNote(h,'撤工','撤下未完成的短工委托，不追扣已发工资。');ok=true;
 }
 lifeMessage=ok?lifeBook().events[0].msg:'目前不能办理。请检查登记、余款、农时和合约期限。';
 if(ok){saveWorld(false,true);render();}
 paintLife();
}
function landButton(label,action,disabled=false){
 return `<button onclick="landAct('${action}')" ${disabled||aiRound?'disabled':''}>${label}</button>`;
}
function landAtlas(groups,v,ids){
 const sites=buildings.filter(b=>b.type==='house'&&groups.has(b.id)&&v.houses[b.id]);
 if(!sites.length)return '';
 const xs=sites.map(b=>b.x+b.w/2),ys=sites.map(b=>b.y+b.h/2);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const height=260,scale=Math.min(15,380/Math.max(1,x1-x0),198/Math.max(1,y1-y0));
 const offsetX=210-(x0+x1)/2*scale,offsetY=130-(y0+y1)/2*scale;
 const xy=b=>[(b.x+b.w/2)*scale+offsetX,(b.y+b.h/2)*scale+offsetY];
 const points=sites.map(b=>{
  const [x,y]=xy(b),h=v.houses[b.id],tenant=farmTenant(h,groups.get(b.id));
  const vacancy=farmVacancy(h);
  return {x,y,id:b.id,tenant,vacancy,owner:h.owner};
 }).sort((a,b)=>Number(a.id===lifeHome)-Number(b.id===lifeHome));
 const focus=points.at(-1),holder=registry.get(focus.owner);
 const origin=points.find(q=>q.id===holder?.home);
 const mark=sites.length>42?3.7:5.5;
 const line=origin&&origin!==focus?`<path d="M${focus.x},${focus.y} L${origin.x},${origin.y}" stroke="#ffe2a0" stroke-width="1.8" stroke-dasharray="4 3" />`:'';
 const water=waterways().map(x=>`<rect x="${x*scale+offsetX}" width="${scale}" height="${height}" fill="#356580"/>`).join('');
 const lanes=[...roads].map(i=>`M${(i%W*scale+offsetX).toFixed(1)},${((Math.floor(i/W)+.5)*scale+offsetY).toFixed(1)}h${scale.toFixed(1)}`).join('');
 return `<div class="farm-map"><svg role="group" aria-label="按住宅定位的田契分布" viewBox="0 0 420 ${height}">
 <defs><pattern id="land-grid" width="${scale*6}" height="${scale*6}" patternUnits="userSpaceOnUse"><path d="M0 0H${scale*6}V${scale*6}" stroke="#405752" fill="none"/></pattern></defs>
 <rect width="420" height="${height}" fill="url(#land-grid)"/>${water}
 <path d="${lanes}" stroke-width="${scale*.42}" stroke="#798071" fill="none"/>${line}
 ${points.map(q=>`<g tabindex="0" role="button" aria-label="${q.id} 号田" onclick="chooseLife('land',${q.id})" onkeydown="if(event.key==='Enter')chooseLife('land',${q.id})">
 <title>${q.id} 号院 · ${q.tenant?'租种':'自耕'} · 本季缺 ${q.vacancy} 班</title>
 <circle cx="${q.x}" cy="${q.y}" r="${mark}" fill="${q.tenant?'#ecb56a':'#7ed9b4'}" stroke="#0b2027" stroke-width="1.5"/>
 ${q.vacancy?`<circle cx="${q.x+mark*.8}" cy="${q.y-mark*.85}" r="2.7" fill="#fa836f"/>`:''}
 ${q.id===lifeHome?`<circle cx="${q.x}" cy="${q.y}" r="10" fill="none" stroke="white" stroke-width="1.5"/>
 <text x="${clamp(q.x,20,400)}" y="${q.y>28?q.y-14:q.y+24}" text-anchor="middle" fill="white" font-size="13" font-weight="bold" paint-order="stroke" stroke="#12232f" stroke-width="4">${q.id} 号</text>`:''}</g>`).join('')}</svg>
 <div><span>● 自耕</span>　<span>● 租种</span>　<span>● 缺工</span>　虚线通往田主家</div></div>
 <div class="lf-list farm-list">${ids.map(id=>{
 const h=v.houses[id],m=groups.get(id);
 return `<button onclick="chooseLife('land',${id})" class="${id===lifeHome?'chosen':''}">${id} 号 · ${escapeHTML(tenancyFieldLabel(h,m))}<span>${h.crop?(farmVacancy(h)?'缺 '+farmVacancy(h)+' 班':'待收 · 第 '+farmHarvestDay170(h)+' 天'):h.lastHarvest?'收 '+h.lastHarvest+' 份':'未播种'}</span></button>`;
 }).join('')}</div>`;
}
function harvestBar(r){
 const sections=[['家仓',r.keep,'#77c9ad'],['留种',r.seed,'#99badf'],['公粮',r.levy,'#aa95d0'],['地租',r.rent,'#efbc79'],['赎田',r.purchase,'#ef887a']];
 return `<div class="farm-bar">${sections.map(([label,n,color])=>`<i style="flex:${n};background:${color}" title="${label} ${n}"></i>`).join('')}</div>
 <div class="farm-key">${sections.map(([label,n,color])=>`<span style="color:${color}">${label} ${n}</span>`).join('')}</div>`;
}
function landView(groups,v){
 const ids=[...groups.keys()].filter(id=>v.houses[id]);
 if(!ids.length)return '<p>暂无登记田地，请推进一天再查看。</p>';
 const renting=id=>farmTenant(v.houses[id],groups.get(id));
 ids.sort((a,b)=>Number(renting(b))-Number(renting(a))||farmVacancy(v.houses[b])-farmVacancy(v.houses[a])||a-b);
 if(!ids.includes(lifeHome))lifeHome=ids[0];
 const m=groups.get(lifeHome),h=v.houses[lifeHome],t=localCouncil(m),a=h.land||{},d=calendarDay();
 const owner=registry.get(h.owner),tenant=renting(h.id),offer=fieldOffer(h,m,t);
 const last=a.accounts?.[0],jobs=a.hiring;
 const law=t?fieldLawVote(t,groups):null;
 const changed=a.signed&&day-a.signed<civilYearDays169();
 const workers=Object.entries(a.workers||{}).sort((a,b)=>b[1]-a[1]);
 const site=buildings.find(b=>b.id===h.id);
 const estimatedGross=fieldYield(h,site),estimate=tenancyFieldSplit(h,m,t,estimatedGross,farmSplit(h,m,t,estimatedGross));
 const pending=farmGrowth170(h,d),chart=pending?estimate:(last?.year===v.year?last:null);
 const playerCanHire=d%calendarEnd169(30)!==0&&t&&m.some(p=>p.money>=3.5&&p.age>=30);
 const form=a.form||'share',canSign=farmLeader(m)&&form!=='redeem'&&!changed;
 return `<div class="lf-split"><section><div class="lf-line"><h3>河谷田籍</h3><small>租种 ${ids.filter(renting).length} / ${ids.length} 院</small></div>
 ${landAtlas(groups,v,ids)}
 <small>按院落位置标记，点选圆点查看田地。未播种的空地本年没有收成。</small>
 ${t?`<h4>${escapeHTML(t.name)} · 地租公决</h4>
 <p>现行${law.ceiling?'依约收租':'最高收成的 12%'}。本地有 ${law.landlords} 位外居田主、${law.tenants} 名租种住户。限租降低回购估价，赎田款另计。</p>
 ${landButton((law.ceiling?'最高收租 12%':'解除租额限制')+' · '+law.yes+'/'+law.n+' 票','law',day<(t.nextRentVote||0))}
 <p>${escapeHTML(t.rentResult||'按当地成年居民表决，需过半。外居田主倾向反对限租，租户倾向支持。')}${day<t.nextRentVote?' 下次可于第 '+t.nextRentVote+' 天提案。':''}</p>`:''}
 </section><section>
 <div class="lf-line"><h3>${h.id} 号田 · ${escapeHTML(tenancyFieldLabel(h,m))}</h3><button onclick="chooseLife('house',${h.id})">查看家仓 ↗</button></div>
 <p>田主 <b>${escapeHTML(owner?.name||'待继承')}</b>　${owner?.alive?'住 '+(owner.home||'未登记')+' 号院':'待重新登记'}　持田 ${Object.values(v.houses).filter(x=>x.owner===h.owner).length} 处</p>
 <h4>${pending?'按已出工估算 · 当前':'本年已实收'} ${chart&&(pending||last?.year===v.year)?chart.gross:0} 份</h4>
 ${pending?'<p>预计第 '+farmHarvestDay170(h)+' 天统一收取本田成熟作物。已播：'+Object.entries(farmCropComposition(h)).map(([k,n])=>escapeHTML(farmCultivarProfile(k,site).label)+' '+n+' 份').join('、')+'</p>':''}
 ${!pending&&last?.year===v.year&&last.varieties?.length?'<p>本季实收：'+last.varieties.map(v=>escapeHTML(v.label)+' '+v.gross+' 份').join('、')+'</p>':''}
 ${a.farmRig22?`<p>动力农具：可运行 ${a.farmRig22.uses} 班，电池 ${a.farmRig22.charge.toFixed(1)} kWh；本季动力完成 ${a.farmPowered22?.shifts||0} 次，最近实收估计增粮 ${last?.poweredMargin||0} 份（按同工日、含装配和检修工日，对照全手工作业重算）。</p>`:''}
 ${a.sowStrategy?.year===v.year?`<p>本季播种：${escapeHTML(a.sowStrategy.reason)}；地方种计划至多 ${a.sowStrategy.localCap} 份，丰选试种至多 ${a.sowStrategy.trialCap} 份。库存不足时普通种补空，不增加丰选名额。</p>`:''}
 <p>种粮仓：${Object.entries(farmSeedStock(h)).map(([k,n])=>escapeHTML(farmCultivarProfile(k,site).label)+' '+(+n.toFixed(2))+' 份').join('、')||'暂无种粮'}</p>
 ${chart&&(pending||last?.year===v.year)?harvestBar(chart):'<p>今年没有收获。</p>'}
 <p>${d<=calendarEnd169(60)?'春耕 '+(d<=calendarEnd169(30)?h.work:h.spring??0)+' / '+h.crop+' 班　夏灌 '+(d>calendarEnd169(30)?farmSeason(h):0)+' / '+h.crop+' 班。每份种粮各需一班，错过春耕到夏季不能补做。':'春耕与夏灌已结束，下一年重新安排。'}<br>本年短工支出 ${(a.wages||0).toFixed(1)} 币</p>
 ${d<=calendarEnd169(60)&&farmVacancy(h)?`<div class="lf-buttons">${jobs?landButton('撤回招工 · 尚余 '+jobs.left+' 班','cancel'):landButton('招短工 · 每班 1.5 币','hire',!playerCanHire)}<small>最多 4 班，需一位成人持 3.5 币，完工结算。</small></div>`:''}
 ${workers.length?`<details><summary>查看 ${workers.length} 人的田间出勤</summary>${workers.map(([id,n])=>`<button onclick="visitLife(${Number(id)})">${escapeHTML(registry.get(+id)?.name)} · ${n} 班</button>`).join(' ')}</details>`:''}
 <h4>租约与过户</h4>
 ${tenant?`<p>两年期租约须双方接受；歉收时先留种和基本口粮。未付额只能作为改签依据，不能自动追加扣款。</p>
 ${tenancyPanel(h)}
 ${rentComparison(h,m,t)}
 ${form==='redeem'?`<p>已付 ${a.credit} / ${a.target} 份赎田粮。预计过户给 ${escapeHTML(registry.get(a.buyer)?.name)}。原承购人离院则由院内成年代表接续。</p>`:`<div class="lf-buttons">${landButton(form==='share'?'改为定额租':'改为分成租',form==='share'?'fixed':'share',!canSign)}
 ${landButton('以租购田','redeem',!canSign)}</div>
 <p>${observerMode?'居民自行议租；实际收成与欠额见历年分账。':(changed?'第 '+(a.signed+civilYearDays169())+' 天可再改约。':'')+'以租购田为旧版条款。'}</p>`}`:'<p>田主住在本院，无需交租。分户迁出后原田主保留地契，留住者转为租种。</p>'}
 ${offer?`<p>${offer.buyer?'买方 '+escapeHTML(offer.buyer.name)+'，成交后保留至少 4 币。':'估价 '+offer.price+' 币，尚无留足 4 币且无负债的买方。'}</p>${landButton((tenant?'本院买回':'售田续耕')+' · '+offer.price+' 币','sale',!offer.buyer)}`:''}
 ${last?`<details><summary>历年收成与分账</summary>${a.accounts.map(r=>`<p>第 ${r.year} 年 · 收 ${r.gross} 份 · 田主 ${escapeHTML(registry.get(r.owner)?.name)} · 春 ${r.spring} 班 / 夏 ${r.summer} 班</p>${harvestBar(r)}`).join('')}</details>`:''}
 <h4>田契沿革</h4>${lifeEvents(a.log||[])}
 </section></div>`;
}

function rentComparison(h,m,t){
 const crop=h.crop||h.land?.accounts?.[0]?.crop||cropCapacity28(h,m);
 const preview={...h,crop,land:{...h.land,target:h.land?.target||24,credit:h.land?.credit||0}};
 const rows=[['歉收',crop*5],['平收',crop*10],['丰收',crop*15]];
 return `<details class="farm-sim"><summary>历史规则对照试算（不等于当前合同）</summary>
 <small>假设播种 ${crop} 份，使用旧条款与当前租额限制。这不是生效合同、实际分账或未来保证。</small>
 <table><thead><tr><th>总收成</th><th>分成</th><th>定额</th><th>购田</th></tr></thead><tbody>
 ${rows.map(([label,yieldAmount])=>`<tr><td>${label} ${yieldAmount}</td>${['share','fixed','redeem'].map(form=>`<td>${farmSplit(preview,m,t,yieldAmount,form).keep}</td>`).join('')}</tr>`).join('')}
 </tbody></table></details>`;
}

// Household implements never enter the research/equipment ledger. One actual
// finished tool is retired into a civilian draft implement; work wears it out.
function farmLivelihoodReady19(p){
 const t=tribeOf(p);
 // 装配耕具只需基础 craft 工艺即可；原要求 farming+craft 双科技，
 // 导致掌握冶金却缺 farming 的部落永远装不上金属耕具。
 return !!(t?.knowledge.includes('craft'));
}
// Parts may come from other adults physically present at the same home.
// Validate the entire bill before withdrawing anything.
function farmProviders182(p,h,site,tools,wood){
 const providers=[p];
 if((p.tools<tools||p.wood<wood)&&p.home===h.id){
  for(const q of residentsAtHome182(h.id)){
   if(q!==p&&q.age>=30&&!q.transit10&&!lineageInTransit(q)&&commuteOnSite(q,site))providers.push(q);
  }
 }
 return providers;
}
function farmKit182(p,h,site,tools,wood,consume=false){
 const providers=farmProviders182(p,h,site,tools,wood);
 if(totalOf(providers,q=>q.tools)<tools||totalOf(providers,q=>q.wood)<wood)return false;
 if(!consume)return true;
 if(!commuteOnSite(p,site))return false;
 for(const q of providers){
  const parts=Math.min(tools,q.tools),timber=Math.min(wood,q.wood);
  q.tools-=parts;q.wood-=timber;tools-=parts;wood-=timber;
 }
 return true;
}
function farmImplement(p,h){
 const b=buildings.find(x=>x.id===h.id);
 // The worker already covers one unit. Do not wear a tool for the last unit.
 if(farmVacancy(h)<2||!b||!commuteOnSite(p,b)||p.age<30||p.energy<.35||p.food<2)return 0;
 const a=farmTerms(h);
 const st=tribeOf(p)?.stock,useMetal=!!st&&st.metalTools>0;
 // 金属工具的核心惠利：农民个人常无成品工具(tools=0)，但部落库存有金属工具时，
 // 直接借金属工具+一份木料装配耐用耕具，免除个人成品工具要求。
 // 若已有木耕具且部落新有了金属工具，则升级替换（金属农具淘汰木农具）——
 // 否则木耕具 uses=8 要用8天才换，金属工具早已入库却迟迟不惠利生产(seed2027)。
 const wornOut=!(a.implement?.uses>0);
 const upgrade=!wornOut&&useMetal&&!a.implement.metal;
 if(wornOut||upgrade){
  if(!farmLivelihoodReady19(p)||h.crop<2||!farmKit182(p,h,b,useMetal?0:1,1,true))return upgrade?useFarmImplement182(a,h):0;
  if(useMetal)st.metalTools--;
  a.implement={uses:8,day,metal:useMetal};
  flow11('farmImplementWood',1);if(useMetal){flow11('farmMetalImplement',1);flow11('farmImplementTools',1);}else flow11('farmImplementTools',1);
  farmNote(h,'农具',p.name+(useMetal?' 向部落借一件金属工具与一份木料装配耐用的金属耕具。':' 在院内用一件成品工具和一份木料装配手推耕具。'),p.id);
 }
 return useFarmImplement182(a,h);
}
function useFarmImplement182(a,h){
 a.implement.uses--;a.implementWork=(a.implementWork||0)+1;
 flow11('farmImplementWork',1);
 return Math.min(farmVacancy(h)-1,a.implement.metal?2:1);
}

// Managed biomass is transferred from the existing wild herd. No free starting
// animals, empty-yard food, or conversion of animal food to seed.
function farmPastureChoice(p,h,site,choices){
 if(!site||!p.alive||p.age<30||p.food<2.8||p.energy<.30||p.hunger||campaignAssignment(p)||lineageInTransit(p))return;
 const a=h.land?.pasture,d=calendarDay(),pen=typeof farmPenWorkSite170==="function"?farmPenWorkSite170(h,site):null, yard=h.land?.enclosure170?pen:site;
 if(a?.carrier){
  if(a.carrier!==p.id||!yard)return;
  choices.push({name:'运送畜群',score:9.3,reason:'捕获的畜群只有实际回到本院才能入圈',perform:()=>{
   if(!commuteOnSite(p,yard)){moveToward(p,yard.x,yard.y,2,'walk');if(!commuteOnSite(p,yard))return;}
   if(a.carrier!==p.id||a.stock)return;
   a.carrier=null;a.stock=.5;a.condition=.6;a.born=a.fed=day;a.feeds=0;
   farmNote(h,'圈养',p.name+' 已将捕获的畜群运回本院，尚无产出。',p.id);
  }});
  return;
 }
 if(a?.stock>0){
  if(!yard||a.fed===day||d>calendarEnd169(90)&&p.wood<.08)return;
  if(!farmPastureForage(yard,.30+.12*a.stock))return;
  choices.push({name:'照管圈养',score:7.4+(a.fed<day-1?1.8:0),reason:'圈养要有饲草和人工；断养会掉膘减群',perform:()=>{
   if(!commuteOnSite(p,yard)){moveToward(p,yard.x,yard.y,2,'walk');if(!commuteOnSite(p,yard))return;}
   farmTendPasture(p,h,yard);
  }});
  return;
 }
 const fenceHook=typeof farmPenChoices170==='function';
 if(fenceHook&&!farmPenChoices170(p,h,site,choices))return;
 const penCost=fenceHook?0:1.5;
 if(!farmLivelihoodReady19(p)||d>calendarEnd169(75)||p.wood<penCost||p.food<4.2||h.crop<2||!h.work||!farmPastureForage(site)||day-(a?.ended||-99)<12)return;
 const sx=site.x>>2,sy=site.y>>2,land=roots11().patches;
 const candidates=[];
 for(let x=sx-1;x<=sx+1;x++)for(let y=sy-1;y<=sy+1;y++){
  const patch=land[x+':'+y];
  if(patch?.site&&patch.stock>=1.15&&dist(site,patch.site)<=5&&transportLocalReachable(p,patch.site,12))candidates.push(patch);
 }
 candidates.sort((x,y)=>dist(p,x.site)-dist(p,y.site)||y.stock-x.stock||x.site.y-y.site.y||x.site.x-y.site.x);
 const patch=candidates[0];if(!patch)return;
 const target=patch.site;
 choices.push({name:'引入圈养',score:7.7,reason:'捕获附近真实野生种群，以木料围护，之后须持续照管',perform:()=>{
  if(!commuteOnSite(p,target)){moveToward(p,target.x,target.y,2,'walk');if(!commuteOnSite(p,target))return;}
  if(patch.site!==target||patch.stock<1.15||p.wood<penCost||fenceHook&&!farmPenValid170(h,site)||p.food<3.4||(h.land?.pasture?.stock||h.land?.pasture?.carrier))return;
  patch.stock-=.5;p.wood-=penCost;p.energy=Math.max(0,p.energy-.2);
  farmTerms(h).pasture={stock:0,carrier:p.id,captured:day,species170:typeof farmPenSpecies170==="function"?farmPenSpecies170(target):null};
  flow11('farmPastureWild',.5);if(penCost)flow11('farmPastureWood',penCost);
  farmNote(h,'圈养',p.name+' 捕获半单位小畜群；须实际运回院落才可圈养。',p.id);
 }});
}
function farmPastureForage(site,minimum=.36){
 // Same-bank local pasture, not warehouse grain or magically imported fodder.
 const rows=[];
 for(let y=site.y-2;y<=site.y+2;y++)for(let x=site.x-2;x<=site.x+2;x++){
  if(Math.abs(x-site.x)+Math.abs(y-site.y)>2)continue;
  const c=cellAt(x,y);
  if(c&&!c.water&&!c.building&&!roads.has(tileKey(x,y))&&
    ['plain','wetland','hill'].includes(c.terrain)&&c.food>=minimum&&transportLocalReachable(site,c,6))rows.push(c);
 }
 return rows.sort((a,b)=>b.food-a.food||a.y-b.y||a.x-b.x)[0];
}
function farmTendPasture(p,h,site){
 const a=h.land?.pasture,d=calendarDay(),cold=d>calendarEnd169(90);
 if(!a?.stock||a.fed===day||p.wood<(cold?.08:0)||p.energy<.38||!commuteOnSite(p,site))return false;
 const fodder=.30+.12*a.stock,c=farmPastureForage(site,fodder);if(!c)return false;
 c.food-=fodder;p.energy=Math.max(0,p.energy-.12);
 if(cold){p.wood-=.08;flow11('farmPastureWood',.08);}
 a.fed=day;a.feeds++;a.condition=Math.min(1,a.condition+.09);
 flow11('farmPastureFodder',fodder);
 if(a.feeds>=4&&day-a.born>=6&&a.condition>=.72){
  // A productive shift converts forage, not breeding biomass. The product
  // account is distinct from grain: it cannot pay land rent or be sown.
  h.animalFoodChecked=day;
  const oldFood=h.animalFood||0,n=Math.min(1.4*a.stock*droughtFactorPasture(tribeOf(p)),Math.max(0,5-oldFood));
  h.animalFood=oldFood+n;
  if(n>0){flow11('farmPastureFood',n);a.produced=(a.produced||0)+n;}
 }
 if(a.feeds%8===0&&a.condition>=.9&&a.stock<2){
  const growth=Math.min(.25,2-a.stock);a.stock+=growth;flow11('farmPastureGrowth',growth);
 }
 return true;
}
function droughtFactorPasture(t){return drought?.66+.34*Math.max(0,Math.min(1,Number(disasterMitigation(t,'drought'))||0)):1;}
function farmPastureDay(h){
 const a=h.land?.pasture;
 if(a?.carrier){
  const p=registry.get(a.carrier);
  if(!p?.alive||p.home!==h.id||day-a.captured>=12){
   a.carrier=null;a.ended=day;flow11('farmPastureLoss',.5);
   farmNote(h,'圈养','未能将捕获的畜群带回院落。');
  }
 }
 if(a?.stock&&day>a.born&&a.checked!==day){
  const missed=Math.max(0,day-Math.max(a.checked??a.born,a.fed+1));
  a.checked=day;
  // No more than 16 missed days are needed to fully lose even a maximal herd.
  for(let i=0;i<Math.min(16,missed)&&a.stock;i++){
   a.condition=Math.max(0,a.condition-.16);
   if(a.condition<.32){const n=Math.min(a.stock,.25);a.stock-=n;flow11('farmPastureLoss',n);}
   if(a.stock===0){a.ended=day;farmNote(h,'圈养','长期无人照管或没有可达饲草，畜群失去。');}
  }
 }
 if(h.animalFood>0&&h.animalFoodChecked!==day){
  const elapsed=Math.max(1,day-(h.animalFoodChecked??day-1));
  h.animalFoodChecked=day;
  const loss=h.animalFood*(1-Math.pow(.76,elapsed));
  h.animalFood-=loss;flow11('farmPastureSpoil',loss);
 }
}

// Read-only observation contract; opening a panel never instantiates holdings.
function farmLivelihoodMetrics(){
 const totals=economy.origins11?.totals||{},houses=Object.values(economy.valley?.houses||{});
 return {
  implements:totals.farmImplementTools||0,extraShifts:totals.farmImplementWork||0,toolOrders:totals.farmToolOrders157||0,simpleAdditional:totals.farmSimpleAdditional157||0,
  activeImplements:houses.filter(h=>h.land?.implement?.uses>0).length,
  managedHerd:totalOf(houses,h=>h.land?.pasture?.stock||0),inTransit:houses.filter(h=>h.land?.pasture?.carrier).length,
  wildTransferred:totals.farmPastureWild||0,herdGrowth:totals.farmPastureGrowth||0,herdLost:totals.farmPastureLoss||0,
  fodderUsed:totals.farmPastureFodder||0,animalFoodProduced:totals.farmPastureFood||0,
  animalFoodEaten:totals.farmPastureEaten||0,animalFoodSpoiled:totals.farmPastureSpoil||0,
  animalFoodInStock:totalOf(houses,h=>h.animalFood||0)
 };
}

// Input and output units are model rations, not real-world cultivar predictions.
const FARM_CULTIVARS={
 mixed:{label:'传统混合粮种',water:1,dry:1,chill:1,land:{}},
 rice:{label:'水稻',water:1.35,dry:1.18,chill:1.2,land:{wetland:1.12,plain:.88,hill:.69,desert:.41,forest:.70}},
 millet:{label:'粟',water:.75,dry:.76,chill:1,land:{wetland:.74,plain:.96,hill:1.10,desert:1.24,forest:.90}},
 wheat:{label:'小麦',water:.92,dry:.92,chill:.79,land:{wetland:.80,plain:1.05,hill:.99,desert:.90,forest:.92}}
};

// Agronomic gameplay windows for V17's 360-day calendar. These are model
// dates (not region-specific real agriculture advice); legacy fields keep D61/D181.
const FARM_PHENOLOGY170=Object.freeze({
 mixed:Object.freeze({sow:1,until:60,harvest:181}),
 wheat:Object.freeze({sow:1,until:48,harvest:145}),
 millet:Object.freeze({sow:31,until:78,harvest:190}),
 rice:Object.freeze({sow:49,until:90,harvest:220})
});
function farmPhenology170(kind){
 return FARM_PHENOLOGY170[farmCultivarProfile(kind)?.base]||FARM_PHENOLOGY170.mixed;
}
function farmScheduled170(h){
 return civilYearDays169()===360&&h.land?.cropCalendar170?.year===civilYear169()&&
  Number.isInteger(h.land.cropCalendar170.harvest)&&h.land.cropCalendar170.harvest>=145&&h.land.cropCalendar170.harvest<=220;
}
function farmHarvestDay170(h){
 return farmScheduled170(h)?h.land.cropCalendar170.harvest:calendarGate169(61);
}
function farmGrowth170(h,d=calendarDay()){
 return h.crop>0&&d<farmHarvestDay170(h);
}
function farmSowDay170(kind,d=calendarDay()){
 const q=farmPhenology170(kind);
 return d>=q.sow&&d<=q.until;
}
function farmPlotPlanting170(h,site,d=calendarDay()){
 if(civilYearDays169()!==360||h.crop>0&&!farmScheduled170(h))return d<=calendarEnd169(20);
 if(d>90||!site||h.land?.accounts?.[0]?.year===civilYear169())return false;
 // Choose the opening date using the real plot, not the nearby house.
 farmClaimCropLand(h,site);
 const preferred=farmPhenology170(farmCultivarForSite(h,site));
 return d>=preferred.sow;
}
function farmPlanted170(h,kind){
 const a=farmTerms(h),y=civilYear169();
 if(!a.cropCalendar170||a.cropCalendar170.year!==y)a.cropCalendar170={year:y,first:calendarDay(),harvest:0,planted:{}};
 const book=a.cropCalendar170;
 book.planted[kind]??=calendarDay();
 book.harvest=Math.max(book.harvest,farmPhenology170(kind).harvest);
}

function farmCultivarProfile(kind,site){
 const row=Object.hasOwn(FARM_CULTIVARS,kind)?FARM_CULTIVARS[kind]:null;
 const bred=!row&&typeof seedResearchCultivar==='function'&&seedResearchCultivar(kind);
 if(!row&&(!bred||!Object.hasOwn(FARM_CULTIVARS,bred.base)||bred.base==='mixed'))return null;
 const a=row||FARM_CULTIVARS[bred.base],terrain=farmCultivarTerrain(site);
 return {label:row?a.label:String(bred.label||a.label),base:row?kind:bred.base,
  potential:(a.land[terrain]||1)*(row?1:clamp(Number(bred.potential)||1,.65,1.32)),
  water:row?a.water:clamp(Number(bred.water)||a.water,.60,1.65),
  dry:row?a.dry:clamp(Number(bred.dry)||a.dry,.60,1.6),
  chill:row?a.chill:clamp(Number(bred.chill)||a.chill,.60,1.6)};
}
function farmSeedStock(h){
 const lots={},total=Math.max(0,h.seed||0);
 let available=total;
 // Reconcile pre-existing saves and older direct mutations conservatively:
 // never recreate an identified variety from a scalar stock.
 for(const [key,n] of Object.entries(h.land?.seedLots||{}).sort(([a],[b])=>a.localeCompare(b))){
  if(key==='mixed'||!farmCultivarProfile(key)||!(n>0)||available<=0)continue;
  lots[key]=Math.min(available,n);available-=lots[key];
 }
 if(available>0)lots.mixed=available;
 return lots;
}
function farmSyncSeeds(h,lots){
 const a=farmTerms(h);
 a.seedLots=Object.fromEntries(Object.entries(lots).filter(([key,n])=>key!=='mixed'&&n>1e-12));
 h.seed=Object.values(lots).reduce((s,n)=>s+Math.max(0,n),0);
 if(Number.isInteger(Math.round(h.seed))&&Math.abs(h.seed-Math.round(h.seed))<1e-12)h.seed=Math.round(h.seed);
}
function farmAddSeed(h,kind,n){
 if(!farmCultivarProfile(kind)||!(n>0)||!Number.isFinite(n))return 0;
 const lots=farmSeedStock(h);lots[kind]=(lots[kind]||0)+n;farmSyncSeeds(h,lots);return n;
}
function farmTakeSeed(h,kind,n){
 if(!(n>0)||!Number.isFinite(n))return 0;
 const lots=farmSeedStock(h);
 let used=0;
 for(const k of kind?[kind]:Object.keys(lots).sort((a,b)=>Number(b==='mixed')-Number(a==='mixed')||a.localeCompare(b))){
  const x=Math.min(n-used,lots[k]||0);if(!x)continue;lots[k]-=x;used+=x;if(used>=n)break;
 }
 if(used)farmSyncSeeds(h,lots);
 return used;
}
function farmMoveCertifiedSeed(source,dest,kind,n){
 if(source===dest||!source||!dest||!farmCultivarProfile(kind))return 0;
 const used=farmTakeSeed(source,kind,n);
 return used?farmAddSeed(dest,kind,used):0;
}
function farmSeedKind(h){
 return Object.entries(farmSeedStock(h)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||'mixed';
}
function farmCropComposition(h){
 const result={};let left=Math.max(0,h.crop||0);
 for(const [kind,n] of Object.entries(h.land?.cropMix||{})){
  if(!(n>0)||!left||!farmCultivarProfile(kind))continue;result[kind]=Math.min(n,left);left-=result[kind];
 }
 if(left>0)result.mixed=(result.mixed||0)+left;
 return result;
}
function farmCropWaterFactor(h){
 const mix=farmCropComposition(h);
 return h.crop>0?totalOf(Object.entries(mix),([k,n])=>farmCultivarProfile(k).water*n)/h.crop:1;
}
function farmCropColdFactor(h){
 const mix=farmCropComposition(h);
 return h.crop>0?totalOf(Object.entries(mix),([k,n])=>farmCultivarProfile(k).chill*n)/h.crop:1;
}
function farmCultivarForSite(h,site){
 const terrain=farmCultivarTerrain(site);
 if(terrain==='wetland')return 'rice';
 if(terrain==='hill'||terrain==='desert')return 'millet';
 if(terrain==='plain')return 'wheat';
 return 'mixed';
}
function farmSowGeography(h,site,kind){
 const a=farmCultivarProfile(kind,site);if(!a)return -Infinity;
 const p=economy.ecology?.plots?.[h.id],prior=farmSowWaterHistory(h);
 const stress=prior.dry?(kind==='millet'?0:.18):0;
 const soil=p?.capacity>0?p.soil/p.capacity:1;
 return a.potential-stress-Math.max(0,a.water-1)*Math.max(0,.82-soil)*.42;
}
function farmSowWaterHistory(h){
 const rows=h.land?.accounts?.find(x=>x.varieties?.some(v=>v.waterDays>=12))?.varieties;
 const r=rows?.find(x=>x.waterDays>=12),p=economy.ecology?.plots?.[h.id];
 return {dry:!!(r&&(r.moisture<.74||r.dryDays>=.36*r.waterDays)),
  damaged:!!(p?.capacity>0&&p.soil/p.capacity<.62),source:r?.moisture??null};
}
function farmSowEvidence(h,kind,base,year){
 const samples=[];
 for(const season of h.land?.accounts||[]){
  if(!season.varieties||!Number.isFinite(season.year)||year-season.year<1||year-season.year>4)continue;
  if(Math.min(season.spring||0,season.summer||0)<.5*Math.max(1,season.crop||0))continue;
  const a=season.varieties.find(x=>x.kind===kind),b=season.varieties.find(x=>x.kind===base);
  if(!a||!b||a.sown<2||b.sown<2)continue;
  const control=b.gross/b.sown,trial=a.gross/a.sown;
  if(control<.5)continue;
  samples.push({ratio:trial/control,year:season.year});
 }
 const latest=samples[0],wins=samples.filter(x=>x.ratio>=1.06).length;
 return {latest:latest?.ratio??null,wins,loss:!!(latest&&latest.ratio<.92),n:samples.length};
}
function farmChooseSowing(h,m,site,target,year){
 const terrain=farmCultivarTerrain(site),water=farmSowWaterHistory(h);
 const staple=farmCultivarForSite(h,site);
 const shortlist=['mixed','wheat','millet','rice'];
 const cropFoodDays=(Math.max(0,h.store||0)+totalOf(m,p=>Math.max(0,p.food||0)))/Math.max(1,totalOf(m,p=>p.age<30?.55:.8));
 const urgent=cropFoodDays<2&&m.some(p=>p.hunger>0);
 const histories={};for(const k of shortlist)if(k!=='mixed')histories[k]=farmSowEvidence(h,k,'mixed',year);
 const suited=shortlist.filter(k=>k!=='mixed'&&farmSowGeography(h,site,k)>=.87)
  .filter(k=>!histories[k].loss)
  .sort((a,b)=>farmSowGeography(h,site,b)-farmSowGeography(h,site,a)||a.localeCompare(b));
 let choice=suited.includes(staple)?staple:(suited[0]||'mixed');
 if(water.dry&&suited.includes('millet')&&(choice==='rice'||choice==='mixed'))choice='millet';
 if(urgent&&choice!=='mixed'&&!histories[choice]?.wins)choice='mixed';
 const localRecord=histories[choice];
 let fraction=choice==='mixed'?0:localRecord?.wins>=2?.62:localRecord?.wins===1?.43:.27;
 if(urgent||water.damaged)fraction=Math.min(fraction,.18);
 const localCap=Math.min(target,Math.max(0,fraction?Math.round(target*fraction):0));
 const selected=farmSowEvidence(h,'researchRice','rice',year);
 const eligible=terrain==='wetland'&&!water.dry&&!water.damaged&&!urgent;
 const trialCap=!eligible?0:selected.loss?1:
  Math.min(Math.max(0,target-2),Math.max(target>=4?2:1,Math.floor(target*(selected.wins>=2?.4:.30))));
 const decline=staple!=='mixed'&&!!histories[staple]?.loss;
 const reason=urgent?'口粮告急，先用稳妥种':water.dry?'上季水分实测偏低，回避耗水品种':
  decline?'本院上季实收对照不佳，回退保底':water.damaged?'地力偏低，压缩新种试播':
  localRecord?.wins?'本院实收有优势，仍保留传统种':'缺同田实收证据，少量试播';
 return {year,day,target,terrain,staple,local:choice,localCap,trialCap,urgent,water,decline,selected,reason,histories};
}
function farmPlantSeed(h,m,site,target){
 farmClaimCropLand(h,site);
 const a=farmTerms(h),year=lifeBook().year,added={};
 if(a.cultivarYear!==year){
  a.cultivarYear=year;a.cropMix=farmCropComposition(h);
 }
 if(a.sowStrategy?.year!==year){
  a.sowStrategy=farmChooseSowing(h,m,site,target,year);a.cultivarPlan=a.sowStrategy.local;
 }
 const plan=a.sowStrategy;
 // A shortage developing during the twenty-day window may stop the remaining
 // experiment, but can never retroactively uproot or relabel planted seed.
 const currentFood=Math.max(0,h.store||0)+totalOf(m,p=>Math.max(0,p.food||0));
 if(currentFood<2*Math.max(1,totalOf(m,p=>p.age<30?.55:.8))&&m.some(p=>p.hunger>0)&&!plan.urgent){
  plan.urgent=true;plan.reason='春播期突发缺餐，暂停新增试播';plan.trialCap=0;
  plan.localCap=Math.min(plan.localCap,a.cropMix?.[plan.local]||0);
 }
  const timed=civilYearDays169()===360&&(!h.crop||farmScheduled170(h));
 const onDate=kind=>!timed||farmSowDay170(kind);
 const remaining=()=>Math.max(0,target-h.crop);
 const planted=(kind,n)=>{
  if(!n)return;if(timed)farmPlanted170(h,kind);added[kind]=(added[kind]||0)+n;a.cropMix??={};a.cropMix[kind]=(a.cropMix[kind]||0)+n;h.crop+=n;
 };
 const sow=(kind,limit)=>{if(onDate(kind))planted(kind,farmTakeSeed(h,kind,Math.min(remaining(),limit,Math.floor((farmSeedStock(h)[kind]||0)+1e-12))));};
 const inField=k=>a.cropMix?.[k]||0;
 // Certified seed never turns into another label. Leave room for traditional
 // crops and a physically available ordinary-rice control whenever possible.
 const trialSpace=Math.max(0,plan.trialCap-inField('researchRice'));
 const physicalControl=Math.floor(farmSeedStock(h).rice||0)+inField('rice');
 const canTrial=Math.min(trialSpace,Math.max(0,target-inField('researchRice')-2),
  physicalControl>=2?Infinity:Math.max(0,1-inField('researchRice')));
 if(canTrial>0){
  sow('researchRice',canTrial);
  if(inField('researchRice')>0&&physicalControl>0)sow('rice',Math.max(0,Math.min(2,physicalControl)-inField('rice')));
 }
 if(plan.local!=='mixed')sow(plan.local,Math.max(0,plan.localCap-inField(plan.local)));
 // Only an existing physical mixed stock can be sorted into known native
 // grain; bought rations and varieties that failed remain their own class.
 const nativeRoom=plan.local===plan.staple&&plan.local!=='mixed'&&onDate(plan.local)?Math.max(0,plan.localCap-inField(plan.local)):0;
 const mixedLimit=onDate('mixed')?remaining():Math.min(remaining(),nativeRoom);
 const mixed=farmTakeSeed(h,'mixed',Math.min(mixedLimit,Math.floor(farmSeedStock(h).mixed||0)));
 const native=Math.min(mixed,nativeRoom,remaining());
 planted(plan.local,native);planted('mixed',mixed-native);
 // A poor ordinary crop is still preferable to a killed or empty field when
 // no viable staple or backup is physically left. Never lift improved caps.
 const fallback=['millet','wheat','rice'].sort((k,l)=>{
  const safe=x=>farmSowGeography(h,site,x)-(plan.histories[x]?.loss?.35:0);
  return safe(l)-safe(k)||k.localeCompare(l);
 });
 for(const k of fallback)if(remaining())sow(k,remaining());
 if(remaining()&&h.seed>=1&&onDate('mixed')){
  const scraps=Object.entries(farmSeedStock(h)).filter(([k,n])=>n<1&&farmCultivarProfile(k)?.base===k);
  const can=Math.min(remaining(),Math.floor(totalOf(scraps,(a)=>a[1])+1e-10));
  let rest=can;
  for(const [kind,n] of scraps)if(rest>0)rest-=farmTakeSeed(h,kind,Math.min(rest,n));
  if(can&&rest<1e-9)planted('mixed',can);
 }
 for(const p of m)if(p.age>=30&&p.food>=5&&remaining()&&onDate('mixed')){p.food--;planted('mixed',1);}
 const total=Object.values(added).reduce((s,n)=>s+n,0);
 if(total){flow11('sown12',total);for(const [kind,n] of Object.entries(added))flow11('cropSeed:'+kind,n);}
 return total;
}
function farmCropHarvest(h,site){
 const fertility=site?({plain:1.15,wetland:1.08,desert:.58,hill:.84}[farmCultivarTerrain(site)]||1):1;
 const spring=calendarDay()<=calendarEnd169(30)?Math.min(h.work,h.crop):h.spring??Math.min(h.work,h.crop),summer=Math.min(h.crop,h.work-spring);
 const work=2*h.crop+5*spring+4*summer+3*Math.min(spring,summer);
 const mix=farmCropComposition(h),soil=ecologyYieldFactor(h,farmHydrologySite(h,site));
 const parts=Object.entries(mix).map(([kind,n])=>{
  const a=farmSeasonCultivar(h,kind,site),raw=h.crop>0?Math.max(0,work*fertility*soil*cropFactor16(h,site)*n/h.crop*a.potential*Math.max(.12,1-h.stress*a.dry/45)):0;
  return {kind,label:a.label,sown:n,raw,n:Math.floor(raw)};
 });
 const total=Math.floor(totalOf(parts,a=>a.raw));
 let remaining=total-totalOf(parts,a=>a.n);
 for(const row of [...parts].sort((a,b)=>(b.raw-b.n)-(a.raw-a.n)||a.kind.localeCompare(b.kind))){
  if(remaining<=0)break;row.n++;remaining--;
 }
 return {total,parts};
}
function farmSaveHarvestSeed(h,parts,n){
 const seeds={};if(!(n>0))return seeds;
 let rest=n;
 const sum=totalOf(parts,a=>a.n);
 if(!(sum>0)){seeds.mixed=farmAddSeed(h,'mixed',rest);return seeds;}
 // Fractional shares are preserved in inventory; sowing still takes whole units.
 for(let i=0;i<parts.length;i++){
  const a=parts[i],amount=i===parts.length-1?rest:Math.min(rest,n*a.n/sum);
  seeds[a.kind]=farmAddSeed(h,a.kind,amount);rest-=amount;
 }
 return seeds;
}

function farmCropWeatherDay(h,site){
 const p=economy.ecology?.plots?.[h.id];
 if(!site||!p||p.lastActive!==day||!p.demand||h.land?.cropWeather?.last===day)return;
 const a=farmTerms(h),year=lifeBook().year;
 if(a.cropWeather?.year!==year)a.cropWeather={year,last:0,days:0,water:0,delivered:0,soil:0,dry:0};
 const row=a.cropWeather;
 row.last=day;row.days++;row.water+=p.adequacy;row.delivered+=p.delivery;
 row.soil+=p.soil/Math.max(.01,p.capacity);if(p.adequacy<.72)row.dry++;
}
function farmCropWeatherSummary(h){
 const row=h.land?.cropWeather,days=row?.days||0;
 return {waterDays:days,moisture:days?row.water/days:null,dryDays:row?.dry||0,
  soil:days?row.soil/days:null,delivered:row?.delivered||0};
}
function farmSeasonCultivar(h,kind,site){
 const a=farmCultivarProfile(kind,site);
 if(kind===a.base)return a;
 const ordinary=farmCultivarProfile(a.base,site),w=farmCropWeatherSummary(h);
 if(w.waterDays<20||w.moisture<.84||w.soil<.72||w.delivered<1.25||farmCultivarTerrain(site)!=='wetland'){
  return {...a,potential:Math.min(ordinary.potential*.92,a.potential),dry:Math.max(ordinary.dry,a.dry)};
 }
 return a;
}

function farmCropRegionalMetrics(){
 const rows=new Map(),totals=economy.origins11?.totals||{};
 const ensure=k=>{
  if(!rows.has(k))rows.set(k,{kind:k,label:farmCultivarProfile(k)?.label||k,sown:0,harvest:0,kept:0,stock:0});
  return rows.get(k);
 };
 for(const [key,n] of Object.entries(totals)){
  const m=/^crop(Seed|Harvest|Kept):(.+)$/.exec(key);if(!m)continue;
  ensure(m[2])[({Seed:'sown',Harvest:'harvest',Kept:'kept'})[m[1]]]=n;
 }
 for(const h of Object.values(economy.valley?.houses||{})){
  for(const [k,n] of Object.entries(farmSeedStock(h)))ensure(k).stock+=n;
 }
 return [...rows.values()].sort((a,b)=>b.harvest-a.harvest||a.kind.localeCompare(b.kind));
}

// A homestead on ordinary ground may farm a different nearby plot. Its
// parcel is physical and permanent; finding uncultivated fertile land is
// not a recurring soil reset. The nearest house wins common candidate tiles.
function farmHydrologySite(h,site){
 const land=h.land?.cropLand;
 if(!site||!land)return site;
 const c=cellAt(land.x,land.y),key=tileKey(land.x,land.y);
 const isHome=land.x===site.x&&land.y===site.y;
 return c&&!c.water&&(isHome||!c.building&&!roads.has(key))?c:site;
}
function farmCultivarTerrain(site){
 if(!site)return null;
 const h=economy.valley?.houses?.[site.id],plot=h?farmHydrologySite(h,site):site;
 return cellAt(plot.x,plot.y)?.terrain||null;
}
function farmClaimCropLand(h,site){
 if(!site)return;
 const prior=h.land?.cropLand;
 if(prior&&farmHydrologySite(h,site)!==site)return;
 if(prior&&prior.x===site.x&&prior.y===site.y&&!cellAt(prior.x,prior.y)?.water)return;
 if(prior)delete h.land.cropLand;
 const first=cellAt(site.x,site.y);if(!first||first.water)return;
 const a=farmTerms(h);
 if(['wetland','hill','desert'].includes(first.terrain)){a.cropLand={x:site.x,y:site.y};return;}
 const shores=waterways(),claimed=new Set();
 for(const x of Object.values(economy.valley?.houses||{}))if(x.land?.cropLand)claimed.add(tileKey(x.land.cropLand.x,x.land.cropLand.y));
 const d=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 const nearby=buildings.filter(q=>q.type==='house'&&q.id!==site.id&&d(site,q)<=10);
 const choices=[];
 for(let y=site.y-5;y<=site.y+5;y++)for(let x=site.x-5;x<=site.x+5;x++){
  const c=cellAt(x,y);if(!c||c.water||c.building||!['wetland','hill','desert'].includes(c.terrain)||d(site,c)>5||
   roads.has(tileKey(x,y))||claimed.has(tileKey(x,y))||shores.some(b=>Math.sign(x-b)!==Math.sign(site.x-b)))continue;
  if(nearby.some(q=>d(q,c)<d(site,c)||d(q,c)===d(site,c)&&q.id<site.id))continue;
  if(!transportLocalReachable(site,c,7))continue;
  choices.push(c);
 }
 choices.sort((x,y)=>d(site,x)-d(site,y)||x.y-y.y||x.x-y.x);
 const plot=choices[0]||first;a.cropLand={x:plot.x,y:plot.y};
}

// Farm-only equipment and energy account. Parts are existing finished goods;
// no research, weapons, army stocks, or other industrial outputs are granted.
const FARM_POWER_COST22=1.1,FARM_POWER_MAX22=3.3;
function farmIndustrialGate22(t){
 if(!t||!['farming','machinery','power'].every(k=>t.knowledge.includes(k))||!industrialWorkshopReady11(t))return false;
 const batch=t.civilWorkshopBatch11;
 return !!(batch?.quantity>0&&civilWorkshopBuildings11(t).some(b=>b.id===batch.workshop)||
  civilWorkshopBuildings11(t).some(b=>economy.firms.some(f=>f.sector==='tools'&&f.tribe===t.id&&f.output>0&&commuteOnSite(f,b))));
}
function farmSparePower182(t,site){
 const supply=t.farmPowerSpare22;
 return !!site&&supply?.kwh>=FARM_POWER_COST22&&supply.day>=day-1&&supply.stations.some(id=>{
  const b=buildingById182(id);
  return b&&Number.isFinite(v10ConnectedUtility(b,site,20));
 });
}
function farmIndustrialStatus22(h,p,site){
 const t=tribeOf(p),rig=h.land?.farmRig22;
 if(!site||p.home!==h.id||!farmIndustrialGate22(t)||p.hunger||p.food<2*foodNeed(p)||p.energy<.40||farmVacancy(h)<2||!p.alive)return null;
 if(rig&&rig.town!==t.id)return null;
 const skilled=p.role===2||p.skill>=3||(p.practice11?.field||0)>=4;
 if(!rig){
  if(!skilled||h.crop<5||calendarDay()>calendarEnd169(48)||!farmKit182(p,h,site,3,2))return null;
  if(!farmSparePower182(t,site))return null;
  return 'install';
 }
 if(rig.uses<=0)return skilled&&farmKit182(p,h,site,.5,1)?'service':null;
 return p.farmPowerWork22!==day&&rig.charge+1e-9>=FARM_POWER_COST22?'work':null;
}
function farmOperate22(p,h){
 const site=buildings.find(b=>b.id===h.id),mode=farmIndustrialStatus22(h,p,site);
 if(!mode||!commuteOnSite(p,site))return null;
 const a=farmTerms(h);let rig=a.farmRig22;
 const season=calendarDay()<=calendarEnd169(30)?'spring':'summer';
 const work=a.farmPowered22??={spring:0,summer:0,shifts:0,springDowntime:0,summerDowntime:0};
 if(mode==='install'){
  work[season+'Downtime']=(work[season+'Downtime']||0)+1;
  if(!farmKit182(p,h,site,3,2,true))return null;
  p.energy=Math.max(0,p.energy-.18);
  a.farmRig22={town:tribeOf(p).id,uses:8,charge:0,installed:day,runs:0};
  farmUse15(p,h,'install');flow11('farmRigInstalled',1);flow11('farmRigParts',3);flow11('farmRigWood',2);
  farmNote(h,'动力农具',p.name+' 到院用三件工坊成品和两份木料装配电动农具，今日不计田间劳动，等待实供余电。',p.id);
  p.last='装配动力农具，等待接网';return {mode,extra:0};
 }
 if(mode==='service'){
  work[season+'Downtime']=(work[season+'Downtime']||0)+1;
  if(!farmKit182(p,h,site,.5,1,true))return null;
  p.energy=Math.max(0,p.energy-.14);rig.uses=8;
  farmUse15(p,h,'service');flow11('farmRigService',1);flow11('farmRigParts',.5);flow11('farmRigWood',1);
  p.last='消耗备件和木料维修农具，今日不计田间劳动';return {mode,extra:0};
 }
 // Charged energy is recorded separately. Older invented balances are never
 // read; a rig cannot borrow tomorrow's generation or reuse today's charge.
 p.farmPowerWork22=day;rig.charge=Math.max(0,rig.charge-FARM_POWER_COST22);rig.uses--;rig.runs++;
 const extra=Math.min(2,farmVacancy(h)-1);
 work.shifts++;work[season]+=extra;
 farmUse15(p,h,'work',extra);flow11('farmRigKwhUsed',FARM_POWER_COST22);flow11('farmRigWork',1);flow11('farmRigExtra',extra);
 return {mode,extra};
}
function farmCharge22(h,t,remaining){
 const r=h.land?.farmRig22;
 if(!r||r.town!==t.id||!farmIndustrialGate22(t)||r.uses<=0||!h.crop||calendarDay()>calendarEnd169(60))return 0;
 const n=Math.min(Math.max(0,FARM_POWER_MAX22-r.charge),remaining);
 if(n>0){r.charge+=n;flow11('farmRigKwhCharged',n);}
 return n;
}
function farmPoweredMargin22(h,site,gross){
 const a=h.land?.farmPowered22;if(!a?.shifts)return 0;
 const spring=h.spring??Math.min(h.crop,h.work),summer=Math.max(0,h.work-spring);
 // Include setup/upkeep shifts as available manual shifts in this conservative
 // counterfactual; they did not generate work on the actual powered field.
 const s=clamp(spring-a.spring+(a.springDowntime||0),0,h.crop);
 const u=clamp(summer-a.summer+(a.summerDowntime||0),0,h.crop);
 const ordinary={...h,work:s+u,spring:s,land:{...h.land,farmPowered22:null}};
 return Math.max(0,gross-farmCropHarvest(ordinary,site).total);
}
function farmIndustrialMetrics22(){
 const totals=economy.origins11?.totals||{},houses=Object.values(economy.valley?.houses||{});
 return {installed:totals.farmRigInstalled||0,active:houses.filter(h=>h.land?.farmRig22?.uses>0).length,
  partsUsed:totals.farmRigParts||0,woodUsed:totals.farmRigWood||0,services:totals.farmRigService||0,
  charged:totals.farmRigKwhCharged||0,used:totals.farmRigKwhUsed||0,
  chargedNow:totalOf(houses,h=>h.land?.farmRig22?.charge||0),shifts:totals.farmRigWork||0,
  work:totals.farmRigExtra||0,additionalGrain:totals.farmRigAdditionalCrop||0};
}


function farmMissing182(p,t,h){
 if(!p.alive||p.hunger||p.age<30||!t||p.home!==h.id||h.crop<3||farmVacancy(h)<2||
   p.food<2||p.energy<.35||h.land?.implement?.uses>0||
   !farmLivelihoodReady19(p)||p.acqTool157>=day||publicDutyOf156(p))return;
 const site=buildingById182(h.id);if(!site)return;
 const need=t.stock?.metalTools>0?0:1;
 const providers=farmProviders182(p,h,site,need,1);
 const tool=totalOf(providers,q=>q.tools)>=need,wood=totalOf(providers,q=>q.wood)>=1;
 // A single parcel must suffice to complete the kit.
 if(tool===wood)return;
 const key=tool?'wood':'tools';
 if(lifeBook().orders.some(o=>o.home===h.id&&o.key===key))return;
 return key;
}
function farmBuyTools157(p,t,h,choices){
 const key=farmMissing182(p,t,h);if(!key)return;
 const limit=discretionaryCash148(p);if(limit<.5)return;
 const offer=retailQuote(p,t,key);
 if(!offer||offer.cost>limit||offer.days>3||calendarDay()+offer.days>=calendarGate169(60)){
  if(limit>=quote(t,key))requestInput182(t,key,h.id,null,p.id,1);
  return;
 }
 choices.push({name:'购置农具材料',score:9.8,reason:'留足口粮和房租，购买缺少的'+goods[key]+'，到货后装配耕具',perform:()=>{
  if(discretionaryCash148(p)>=offer.cost&&retailBuy(p,t,key,1,discretionaryCash148(p),offer,'农具')){
   if(closeInput182(t,key,h.id,null)){
    flow11('farmRequestsPaid182',1);
    const parcel=lifeBook().orders.find(o=>o.who===p.id&&o.key===key&&!o.rescue);
    if(parcel)parcel.farmRequest182=true;else flow11('farmRequestsReceived182',1);
   }
   p.acqTool157=day;flow11(key==='wood'?'farmWoodOrders182':'farmToolOrders157',1);
  }
 }});
}
function farmSimpleMargin157(h,site,gross){
 const used=h.land?.manual157;if(!used?.spring&&!used?.summer)return 0;
 const spring=h.spring??Math.min(h.work,h.crop);
 const s=Math.max(0,spring-(used.spring||0));
 const u=Math.max(0,h.work-spring-(used.summer||0));
 return Math.max(0,gross-farmCropHarvest({...h,work:s+u,spring:s},site).total);
}
