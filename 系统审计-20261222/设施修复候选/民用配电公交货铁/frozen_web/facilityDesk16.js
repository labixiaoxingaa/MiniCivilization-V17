'use strict';

const estateView16={group:'all',status:'all',focus:null};
const estateLabels16={energy:'能源',works:'制造',digital:'电子与研发',signal:'通信',transit:'运输',water:'环境'};
function plantStatus16(t,b){
 const f=b.facility16,a=t?.modern16,s=a?.sites[f.key];
 if(!t||!internetOwn148(t,b))return f.displaced?'失去辖区 · 可重建':'辖区变动';
 if(f.displaced||f.suspended)return '备用厂址';
 if(f.done<f.need)return '施工中';
 if(!s)return '待恢复';
 if(!s.uses)return '待维修';
 if(s.lastShift===day||s.last===day||s.until>=day)return '运行中';
 if(a.jobs.some(x=>x.site===b.id))return '待到岗';
 if((duties16[f.key]||['center','ground','control','robot'].includes(f.key))&&!plantPowered16(a,f.key))return '缺电';
 const list=recipes16.filter(x=>x[0]===f.key);
 if(list.length){
  if(list.every(([,input,out,k,w,,cap])=>Object.keys(out).every(k=>amount16(t,k)>=cap)))return '库存充足';
  if(list.every(([,input])=>!enough16(t,input)))return '缺原料';
  if(list.every(x=>x[3]>a.power||x[3]>0&&!plantPowered16(a,f.key)))return '缺电';
  if(list.every(x=>x[4]>a.water))return '缺水';
 }
 return '待命';
}
function locateFacility16(id){
 const b=buildings.find(x=>x.id===id);
 if(!b)return;
 selected=null;selectedBuilding=id;camera.follow=false;focusAt(b,3.5);
 if($('desk15').open)$('desk15').close();
 showArchive();render();
}
function showPlant16(id){
 const b=buildings.find(x=>x.id===id);
 if(!b?.facility16)return;
 desk15.town=b.facility16.town;desk15.tab=labels15.indexOf('设施目录');
 estateView16.focus=id;
 if(!$('desk15').open)openIndustry15();else paintIndustry15();
}
function lotLabel16(parts){
 return Object.entries(parts||{}).map(([k,n])=>goods16[k]+' × '+fmt15(n)).join('、')||'—';
}
function facilityDetails16(b){
 const f=b.facility16,t=provinceAdministrationTown25(f.town),s=plantState16(b);
 return '<div class="plantDetail16"><h3>'+buildingTypes[b.type].name+' #'+b.id+'</h3><p>'+escapeHTML(t?.name||'待接管')+'　'+plantStatus16(t,b)+'</p>'+
  '<p>占地 '+b.w+' × '+b.h+'　·　坐标 '+b.x+', '+b.y+'</p>'+
  '<p>施工 '+f.done+' / '+f.need+' 班　·　工资 '+fmt15(f.pay)+'</p>'+
  '<p>已投料　'+lotLabel16(f.parts)+'</p>'+
  (s?'<p>设备余次 '+s.uses+'　·　检修 '+s.repairs+' 次</p><p>最近班次　'+escapeHTML(s.activity||'等待作业')+'</p>':'')+
  '<button onclick="showPlant16('+b.id+')">查看生产与人员</button></div>';
}
function estatePanel16(t){
 const a=t.modern16;
 if(!a)return '<p>等待聚落登记。</p>';
 const all=buildings.filter(b=>b.facility16?.town===t.id);
 const current=all.find(b=>b.id===estateView16.focus);
 if(current){
  const f=current.facility16,s=a.sites[f.key],work=recipes16.filter(x=>x[0]===f.key);
  return '<div class="bar16"><button onclick="estateView16.focus=null;paintIndustry15()">← 全部设施</button><button onclick="locateFacility16('+current.id+')">在地图上定位</button></div>'+
   '<section class="hero16"><strong>'+buildingTypes[current.type].name+' #'+current.id+'</strong>'+plantStatus16(t,current)+'</section>'+
   cards15([['开工日',f.start],['投入运行',f.open],['工班数',s?.shifts||0],['施工与生产工资',f.pay+(s?.pay||0)]])+
   '<p>累计实付工粮 '+fmt15(f.grainPay||0)+' 份　·　建造材料　'+lotLabel16(f.parts)+'</p>'+
   table15(['施工人员','到场班次'],Object.entries(f.crew).map(([k,v])=>[registry.get(+k)?.name||'#'+k,v]))+
   '<h3>运行记录</h3>'+plantLoad16(t,f.key)+siteInputs16(t,f.key)+table15(['最近作业','操作员','设备余次','累计维护','良率 %','本批产出'],[[s?.activity,registry.get(s?.operator)?.name,s?.uses,s?.repairs,s?.yield!=null?s.yield*100:null,lotLabel16(s?.lastBatch)]])+
   (work.length?table15(['投入','标准产出','用电','冷却水','排放'],work.map(([,input,out,e,w,p])=>[lotLabel16(input),lotLabel16(out),e,w,p])):'')+
   table15(['设施收支项目','累计'],[['作业费与产值折算',s?.gross||0],['能源与原料折算',s?.inputs||0],['劳动报酬',s?.pay||0],['经营差额（折算）',(s?.gross||0)-(s?.inputs||0)-(s?.pay||0)]]);
 }
 const status=all.map(b=>plantStatus16(t,b));
 const filter=(name,options)=>'<select aria-label="'+(name==='group'?'设施类型':'工作状态')+'" onchange="estateView16.'+name+'=this.value;paintIndustry15()">'+Object.entries(options).map(([v,l])=>'<option value="'+v+'" '+(v===estateView16[name]?'selected':'')+'>'+l+'</option>').join('')+'</select>';
 const rows=all.filter((b,i)=>(estateView16.group==='all'||estateView16.group===groupOf16[b.facility16.key])&&(estateView16.status==='all'||estateView16.status===status[i]));
 return cards15([['独立设施',all.length],['运行中',status.filter(x=>x==='运行中').length],['施工中',status.filter(x=>x==='施工中').length],['待维修',status.filter(x=>x==='待维修').length]])+
  '<div class="bar16">'+filter('group',{all:'全部行业',...estateLabels16})+filter('status',{all:'全部状态',...Object.fromEntries(status.map(k=>[k,k]))})+'</div>'+
  '<div class="estate16">'+rows.map(b=>{
   const f=b.facility16,s=a.sites[f.key],group=groupOf16[f.key];
   const progress=s?s.uses/60:f.done/f.need;
   return '<article style="--ink:'+campusColors16[group]+'"><small>'+estateLabels16[group]+'　#'+b.id+'　·　'+plantStatus16(t,b)+'</small>'+
    '<h3>'+buildingTypes[b.type].name+'</h3><progress max="1" value="'+progress+'"></progress>'+
    '<p>'+(s?'设备余次 '+s.uses+'　检修 '+s.repairs:'施工 '+f.done+' / '+f.need+' 班')+'</p>'+
    '<button onclick="showPlant16('+b.id+')">明细</button> <button onclick="locateFacility16('+b.id+')">定位</button></article>';
  }).join('')+'</div>'+(rows.length?'':'<p>当前范围内没有设施。</p>')+
  '<h3>规划与迁建</h3>'+table15(['设施','所需技术','当前条件'],Object.entries(lines16).filter(([k])=>!all.some(b=>b.facility16.key===k)).map(([k,[name,tech]])=>[name,technology.find(x=>x.id===tech)?.name||tech,
   !t.knowledge.includes(tech)?'等待技术':a.estates?.reasons[k]||(a.estates?.relocate[k]?'等待迁建':'待评估')]));
}
function servicePanel16(t){
 const a=t.modern16;if(!a)return '';
 const r=a.totals;
 const vehicles=Object.values(transport.civilFreight?.vehicles||{}).filter(v=>v.town===t.id);
 return cards15([['云计算收入',r.cloudFees||0],['排队任务',a.queue?.length||0],['冷链减少损耗',r.preserved||0],['软件版本',a.software||0]])+
  providerTable16(a)+serviceMap16()+'<h3>云服务队列</h3>'+table15(['申请日','企业','业务'],(a.queue||[]).map(j=>[j.day,business(j.firm)?.name,j.kind]))+
  '<h3>物流与交通</h3>'+cards15([['海运发货量',r.harborFreight||0],['航空发货量',r.airportFreight||0],['电气牵引班次',r.electricTrips||0],['高速牵引班次',r.express||0]])+
  table15(['车辆','累计调度里程','保养后里程','动力升级日','维修状态'],vehicles.map(v=>[v.id,v.mileage16||0,v.sinceService16||0,v.motor16,v.service16?'等待检修':'可调度']))+
  '<h3>工业环境</h3>'+cards15([['工艺排放（新口径）',r.processEmissions||0],['水污染',a.waterPollution||0],['累计净化',r.cleanWater||0],['土壤压力',a.soil]])+
  '<h3>劳动力与技术收益</h3>'+cards15([['劳动收入基尼',a.inequality?.gini],['中位劳动收入',a.inequality?.median],['岗位收缩离职',r.displaced||0],['跨企业再就业',r.reemployed||0]])+table15(['时期','受雇与经营','求职','无住所','拥挤家庭','职业培训','自动化转岗'],(a.social||[]).slice(-12).reverse().map(x=>[x.day,x.employed,x.search,x.homeless,x.crowded,x.trained,x.shifted]));
}
function facilityLedger16(a,key,input,out,kwh,water){
 const s=a.sites[key];
 const value=parts=>totalOf(Object.entries(parts),([k,n])=>n*(values16[k]||1));
 s.gross=(s.gross||0)+value(out);s.inputs=(s.inputs||0)+value(input)+kwh*.09+water*.12;
}
function socialRecord16(t,a,m){
 if(day%30!==0)return;
 const households=new Map();
 for(const p of m)if(p.home)households.set(p.home,(households.get(p.home)||0)+1);
 let crowded=0;
 for(const [id,n] of households){
  const home=lineageDwelling(id);if(home&&n>=homeSize(home))crowded++;
 }
 const list=a.social??=[];
 list.push({day,employed:m.filter(p=>p.finance?.job||p.finance?.owner).length,
  search:m.filter(p=>!p.finance?.job&&p.finance?.search>0).length,homeless:m.filter(p=>!p.home).length,
  crowded,trained:a.totals.training||0,shifted:a.totals.reemployed||0});
 if(list.length>80)list.shift();
}
