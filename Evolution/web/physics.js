'use strict';
// 格距 4 m，抛射和自由落体使用 SI 单位；一天为一个决策回合。
const gravity=9.81,metres=4;
function groundHeight(x,z){
 const cell=cellAt(Math.round(x),Math.round(z));
 if(!cell||cell.water)return -.16;
 // 浅滩本身与两岸引道位于河床标高；否则落在山地的浅滩会被当成陡坡，整条河无法步行横渡。
 if(cell.ford||cell.fordBank)return -.16;
 if(cell.bridge||cell.building||roads.has(tileKey(cell.x,cell.y)))return 0;
 const h=cell.terrain==='hill'?1.25:cell.terrain==='mine'?.55:.12;
 const height=h*(.56+.26*Math.cos(x*.46+z*.17)+.18*Math.sin(z*.67));
 if(height<=.23)return height;
 const i=tileKey(cell.x,cell.y);
 const verge=roads.has(i-W)||roads.has(i+W)||(cell.x>0&&roads.has(i-1))||(cell.x<W-1&&roads.has(i+1));
 return verge ? .23 : height;
}
function flight(a,b,v){
 const range=dist(a,b)*metres;
 const rise=(groundHeight(b.x,b.y)-groundHeight(a.x,a.y))*metres;
 if(range<.01)return {time:0,vx:0,vy:0,range};
 const d=v**4-gravity*(gravity*range*range+2*rise*v*v);
 if(d<0)return null;
 const angle=Math.atan((v*v-Math.sqrt(d))/(gravity*range));
 const vx=v*Math.cos(angle),vy=v*Math.sin(angle);
 const time=range/vx;
 for(let i=1;i<Math.ceil(range/metres);i++){
  const u=i/Math.ceil(range/metres),t=time*u;
  const hill=metres*(groundHeight(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u)-groundHeight(a.x,a.y));
  if(1.6+vy*t-gravity*t*t/2<hill)return null;
 }
 return {vx,vy,time,range};
}
// 独立变量由实验者控制，仪器噪声施加到读数，反算可从日志复核的系数。
const quantities={
 balance:'力矩 N·m',fluids:'压强梯度 Pa/m',heat:'比热 J/(kg·K)',fall:'重力加速度 m/s²',
 light:'焦距倒数 1/m',motion:'合力 N',circuit:'电阻 Ω',induction:'磁通变化率 Wb/s',quantum:'普朗克常数 J·s',
 momentum:'动量 kg·m/s',elastic:'劲度系数 N/m',electrostatics:'库仑常数 N·m²/C²',decay:'衰变常数 1/天',
 energy:'重力加速度 m/s²',optics:'折射率',gas:'气体常数 atm·L/(mol·K)',harmonic:'劲度系数 N/m',
 orbital:'开普勒常数 年²/AU³',action:'作用力比值',
 shopRig:'试样输出功 / 输入功',foundation:'临界偏心距 / 底宽',mass:'质量比',reaction:'质量比',heredity:'性状比',evolution:'存续率'
};
const principles={
 balance:['杠杆平衡','F₁L₁ = F₂L₂','木杆配重','木料','wood',.22,(i,r)=>{
  const l=1+i*.5,f=120*r/l;return [`力臂 ${l} m · 力 ${f.toFixed(1)} N`,f*l,120];}],
 fluids:['静水压强','Δp = ρgh','水柱试验','水岸','bank',0,(i,r)=>{
  const h=.4*(i+1),p=1000*gravity*h*r;return [`水深 ${h.toFixed(1)} m · ${p.toFixed(0)} Pa`,p/h,9810];}],
 heat:['热量与温差','Q = mcΔT','加热量测','燃料','wood',.35,(i,r)=>{
  const m=.5+i/4,q=42000,dT=q/(m*4200*r);return [`${m} kg 水 · 升温 ${dT.toFixed(2)} K`,q/(m*dT),4200];}],
 fall:['重力加速度','h = gt² / 2','落体计时','高处','high',0,(i,r)=>{
  const h=1+i*.25,t=Math.sqrt(2*h/(gravity*r));return [`落高 ${h} m · 用时 ${t.toFixed(3)} s`,2*h/t**2,gravity];}],
 light:['几何光学','1/f = 1/u + 1/v','小镜成像','研究院或工具','lens',0,(i,r)=>{
  const u=2+i,v=1/(2*r-1/u);return [`物距 ${u} m · 像距 ${v.toFixed(3)} m`,1/u+1/v,2];}],
 motion:['力与加速度','F = ma','小车载重','木料','wood',.4,(i,r)=>{
  const m=i+1,a=12*r/m;return [`负载 ${m} kg · ${a.toFixed(2)} m/s²`,m*a,12];}],
 circuit:['欧姆定律','U = IR','导体测量','金属','metal',.08,(i,r)=>{
  const v=(i+1)*3,I=v/(6*r);return [`电压 ${v} V · 电流 ${I.toFixed(3)} A`,v/I,6];}],
 induction:['电磁感应','|ε| = N |ΔΦ/Δt|','线圈试验','金属','metal',.1,(i,r)=>{
  const n=100*(i+1),u=n*.02*r;return [`${n} 匝 · 电动势 ${u.toFixed(3)} V`,u/n,.02];}],
 quantum:['光量子关系','E = hν','光谱量测','研究院','lab',0,(i,r)=>{
  const nu=(4+i)*1e14,E=6.626e-34*nu*r;return [`${nu/1e12} THz · ${E.toExponential(3)} J`,E/nu,6.626e-34];}],
 momentum:['动量守恒','m₁v₁ = m₂v₂','碰撞测量','木料','wood',.3,(i,r)=>{
  const P=8*r,m1=1+i*.5,v1=P/m1,m2=2+i*.5,v2=P/m2;return [`${m1.toFixed(1)} kg 撞 ${m2.toFixed(1)} kg · ${v2.toFixed(2)} m/s`,m2*v2,8];}],
 shopRig:['工坊传动验证','η = W出 / W入','民用工具夹具实测','实体工坊及木制夹具','shopWood',.35,(i,r)=>{
  const input=18+4*(i%8),output=input*.72*r;
  return [`工坊试件 · 输入 ${input} · 输出 ${output.toFixed(2)}`,output/input,.72];}],
 foundation:['砌体承重稳定','e / B ≤ 1/2（模型）','叠砌模型偏心加载','木质试架','wood',.22,(i,r)=>{
  const width=.18+.04*(i%8),limit=width*.5*r;
  return [`底宽 ${(width*100).toFixed(1)} cm · 倾覆偏距 ${(limit*100).toFixed(2)} cm`,limit/width,.5];}],
 elastic:['胡克定律','F = kx','弹簧拉伸','金属','metal',.08,(i,r)=>{
  const x=(i+1)*.02,k=300*r,F=k*x;return [`伸长 ${(x*100).toFixed(1)} cm · ${F.toFixed(1)} N`,F/x,300];}],
 electrostatics:['库仑定律','F = k q₁q₂ / r²','静电相斥','研究院','lab',0,(i,r)=>{
  const q=1e-4,r0=(i+1)*.5,F=9e9*q*q/(r0*r0)*r;return [`距离 ${r0.toFixed(1)} m · 电荷 ${q} C · ${F.toFixed(1)} N`,F*r0*r0/(q*q),9e9];}],
 decay:['放射衰变','N = N₀ e^(-λt)','半衰期测量','研究院','lab',0,(i,r)=>{
  const λ=.693/4,t0=i+1,remaining=Math.exp(-λ*t0*r);return [`第 ${t0} 天 · 剩 ${(remaining*100).toFixed(1)}%`,-Math.log(remaining)/t0,λ];}],
 energy:['机械能守恒','E_k + E_p = 恒量','斜坡滚落','木料','wood',.35,(i,r)=>{
  const h=.6+i*.25,v=Math.sqrt(2*gravity*h*r);return [`坡高 ${h.toFixed(2)} m · 末速 ${v.toFixed(2)} m/s`,v*v/(2*h),gravity];}],
 optics:['光的折射','n₁ sinθ₁ = n₂ sinθ₂','棱镜折射','研究院或工具','lens',0,(i,r)=>{
  const a=(25+i*6)*Math.PI/180,b=Math.asin(Math.sin(a)/(1.5*r));return [`入射角 ${Math.round(a*180/Math.PI)}° · 折射角 ${(b*180/Math.PI).toFixed(2)}°`,Math.sin(a)/Math.sin(b),1.5];}],
 gas:['理想气体定律','PV = nRT','定温气瓶试验','研究院','lab',0,(i,r)=>{
  const V=2+i*.5,T=300,n=.25,P=n*.082057*T*r/V;return [`0.25 mol · 300 K · ${V.toFixed(1)} L · ${P.toFixed(3)} atm`,P*V/(n*T),.082057];}],
 harmonic:['简谐振动','T = 2π√(m/k)','弹簧振子','金属','metal',.08,(i,r)=>{
  const m=1+i*.5,T=2*Math.PI*Math.sqrt(m/(20*r));return [`质量 ${m.toFixed(1)} kg · 周期 ${T.toFixed(2)} s`,4*Math.PI*Math.PI*m/(T*T),20];}],
 orbital:['开普勒第三定律','T² / a³ = k','行星轨道观测','研究院','lab',0,(i,r)=>{
  const a=1.5+i*.4,T=Math.sqrt(a*a*a*r);return [`绕太阳 · 半长轴 ${a.toFixed(1)} AU · 周期 ${T.toFixed(2)} 年`,T*T/(a*a*a),1];}],
 action:['作用力与反作用力','m₁a₁ = m₂a₂','反冲小车试验','金属','metal',.08,(i,r)=>{
  const m1=2+i*.5,m2=3,a1=6+i*.5,a2=m1*a1*r/m2;return [`${m1.toFixed(1)} kg · ${a1} m/s²，${m2} kg · 反冲 ${a2.toFixed(2)} m/s²`,m2*a2/(m1*a1),1];}],
 mass:['质量守恒','m₁ + m₂ = m₃','天平称量','木料','wood',.2,(i,r)=>{
  const a=2+i*.5,b=3+i*.2,c=(a+b)/r;return [`${a.toFixed(1)} + ${b.toFixed(1)} kg → ${c.toFixed(3)} kg`,(a+b)/c,1];}],
 reaction:['定比定律','m_A / m_B = k','化合试验','研究院','lab',0,(i,r)=>{
  const mA=(i+1)*2,mB=mA*3/r;return [`${mA} g A 合 ${mB.toFixed(3)} g B`,mA/mB,1/3];}],
 heredity:['遗传定律','显性 : 隐性 = 3 : 1','杂交统计','研究院','lab',0,(i,r)=>{
  const n=60+i*20,dom=Math.round(n*.75),rec=n-dom;return [`${n} 株 · 显性 ${dom} · 隐性 ${rec}`,dom/rec*r,3];}],
 evolution:['自然选择','适者生存','种群观察','研究院','lab',0,(i,r)=>{
  const fit=40+i*5,survive=Math.round(fit*.9);return [`适者 ${fit} · 存续 ${survive}`,survive/fit*r,.9];}]
};
const lawsFor={
 farming:'balance',woodcraft:'balance',medicine:'heat',census:'balance',ritual:'fall',
 irrigation:'fluids',greenhouse:'heat',silos:'heat gas',rotation:'fluids',craft:'motion',sailing:'fluids',
 metal:'heat',masonry:'fall foundation',fort:'motion',education:'light',astronomy:'fall light',trade:'motion',
 quarantine:'heat',seismic:'motion',gunpowder:'heat',firearm:'motion fall momentum',artillery:'motion fall momentum',
 steam14:'heat gas energy',engine14:'gas momentum',logic14:'circuit induction',network14:'light circuit',machinery:'motion momentum elastic energy',automation:'shopRig',nuclear:'quantum decay',nuke:'quantum decay',accounting:'balance',
 law:'balance',university:'light optics',sanitation:'fluids',insurance:'balance',power:'induction electrostatics',rail:'motion momentum harmonic',
 rocketry:'action',satellite:'orbital',moon:'orbital action',
 chemistry:'mass reaction',biology:'heredity evolution',navigation:'fluids orbital'
};
const prerequisites={motion:['balance','fall'],momentum:['motion'],elastic:['motion'],foundation:['balance','fall'],shopRig:['balance','motion'],circuit:['heat','motion'],induction:['circuit'],electrostatics:['circuit'],quantum:['induction','light'],decay:['quantum'],energy:['motion','fall'],optics:['light'],gas:['heat','fluids'],harmonic:['motion','elastic'],orbital:['fall','light'],action:['motion'],mass:['balance'],reaction:['mass'],heredity:['heat'],evolution:['heredity']};
function needed(k){return (lawsFor[k.id]||'').split(' ').filter(Boolean);}
// 旧存档已验证的弹性证据仍有效；新试验只认证石工，不授予弹性。
function hasResearchEvidence(t,k,id){
 return !!t.laws?.[id]||(k.id==='masonry'&&id==='foundation'&&!!t.laws?.elastic)||
  (k.id==='automation'&&id==='shopRig'&&legacyAutomationEvidence11(t));
}
function certified(t,k){return needed(k).every(id=>hasResearchEvidence(t,k,id));}
function unlockedCandidates(t){
 if(!t)return [];
 const n=livingMembers(t).length;
 return technology.filter(k=>(!['satellite','moon'].includes(k.id)||spaceBase(t))&&!t.knowledge.includes(k.id)&&k.requires.every(r=>t.knowledge.includes(r))&&
  (!k.minPop||n>=k.minPop)&&(!k.minAcademy||academyCount(t)>=k.minAcademy));
}
function missingLaw(t,k){
 const walk=id=>(prerequisites[id]||[]).filter(i=>!t.laws?.[i]).map(walk)[0]||id;
 const next=needed(k).find(id=>!hasResearchEvidence(t,k,id));
 return next&&walk(next);
}
function masonryStatus(t){
 const k=technology.find(x=>x.id==='masonry');
 if(t.knowledge.includes(k.id))return '已掌握';
 if(!k.requires.every(id=>t.knowledge.includes(id)))return '等待前置：冶金';
 const law=missingLaw(t,k);
 if(law)return `待验证：${principles[law][0]} · 已记录 ${t.trials?.[law]?.length||0} 次`+
  (law==='foundation'?` · ${t.masonryNote11?'已借阅 1 份外地观测，仍需本地复测 · ':''}每次耗木 ${principles.foundation[5]}，公库木料 ${(t.stock?.wood||0).toFixed(2)}，也可用居民自带木料`:'');
 return `已验证，居民正在研究或等待安排 · ${(t.research?.[k.id]||0).toFixed(1)} / ${k.cost}`;
}
function legacyAutomationEvidence11(t){return ['circuit','elastic','energy'].every(id=>t.laws?.[id]);}
function industrialWorkshopReady11(t){
 if(!t.knowledge.includes('automation'))return false;
 return !t.laws?.shopRig||legacyAutomationEvidence11(t)||!!t.civilWorkshopBatch11;
}
function civilWorkshopBuildings11(t){
 return buildings.filter(b=>b.type==='workshop'&&cellTribe(cellAt(b.x,b.y))?.id===t.id);
}
function recordCivilWorkshopBatch11(t,p,site,quantity){
 if(!t||!t.knowledge.includes('automation')||site?.type!=='workshop'||!buildings.includes(site)||
    cellAt(p.x,p.y)?.building!==site.id||cellTribe(cellAt(site.x,site.y))?.id!==t.id||!(quantity>0))return false;
 // Retain actual production beyond the daily output reset while the shop is local.
 const prior=t.civilWorkshopBatch11;
 if(prior?.quantity>0&&(prior.workshop===site.id||civilWorkshopBuildings11(t).some(b=>b.id===prior.workshop)))return false;
 t.civilWorkshopBatch11={day,worker:p.id,workshop:site.id,quantity};
 civilizationEvent('民用工业',t.name+' 的 '+p.name+' 试产并交出首批民用成品，工坊机械化已有实际生产。');
 return true;
}
function firstWorkshopBatchChoice11(p,choices){
 const t=tribeOf(p);
 if(!t?.laws?.shopRig||!t.knowledge.includes('automation')||industrialWorkshopReady11(t)||
    p.role!==2||p.age<30||p.wood<2||p.tools>=8||p.hunger||p.food<3.4||p.energy<.30||
    p.transit10||lineageInTransit(p)||campaignAssignment(p))return;
 const at=cellAt(p.x,p.y)?.building,ordered=civilWorkshopBuildings11(t).sort((a,b)=>dist(a,p)-dist(b,p));
 const site=ordered.find(b=>b.id===at)||ordered.find(b=>dist(p,b)<=15&&retailRoute(p,b).length>0);
 if(!site)return;
 choices.push({name:'工坊试产',score:10.1,reason:'需本人到工坊，以两份实际木料制作首批民用工具',perform:()=>{
  if(cellAt(p.x,p.y)?.building!==site.id){
   moveToward(p,site.x,site.y,3,'walk');p.last='前往民用工坊准备试产';return;
  }
  if(p.wood<2||p.tools>=8||industrialWorkshopReady11(t))return;
  if(!recordCivilWorkshopBatch11(t,p,site,1))return;
  p.wood-=2;p.tools++;practice11(p,'tools');flow11('civilWorkshopTools',1);flow11('civilWorkshopWood',2);
  p.energy=Math.max(0,p.energy-.08);p.last='以两份木料完成首批民用工具';
 }});
}
function civilIndustryStatus11(t){
 const k=technology.find(x=>x.id==='automation');
 if(t.knowledge.includes(k.id))return industrialWorkshopReady11(t)?'已具备机械工坊'+(t.civilWorkshopBatch11?'，首批成品第 '+t.civilWorkshopBatch11.day+' 天入账':''):'工坊技术已掌握，等待有原料的第一批现场生产';
 const absent=k.requires.filter(id=>!t.knowledge.includes(id));
 if(absent.length)return '等待前置：'+absent.map(id=>technology.find(o=>o.id===id)?.name||id).join('、');
 const law=missingLaw(t,k);
 if(law==='shopRig')return '民用夹具复测 '+Math.min(3,t.trials?.shopRig?.length||0)+'/3 日 · '+(civilWorkshopBuildings11(t).length?'每班耗木 0.35':'尚无本地工坊');
 if(law)return '等待基础验证：'+principles[law][0];
 return '待研究：'+(t.research?.[k.id]||0).toFixed(1)+' / '+k.cost;
}
function experimentTarget(t,p){
 const list=unlockedCandidates(t);
 while(list.length){
  const k=nextInvention(t,list),law=missingLaw(t,k);
  if(law&&(!p||principles[law][4]==='wood'||fieldSite(t,p,law)))return law;
  list.splice(list.indexOf(k),1);
 }
}
function fieldSite(t,p,id){
 const [, , , ,type,cost]=principles[id],s=ensureStock(t);
 if(type==='wood'){
  if(p.wood+s.wood>=cost)return p;
  return null;
 }
 if(type==='shopWood'){
  if(p.wood+s.wood<cost)return null;
  const here=cellAt(p.x,p.y),sites=civilWorkshopBuildings11(t);
  const at=sites.find(b=>b.id===here?.building);
  if(at)return at;
  const site=sites.filter(b=>dist(p,b)<=15).sort((a,b)=>dist(p,a)-dist(p,b)).find(b=>retailRoute(p,b).length>0);
  return site||null;
 }
 if(type==='metal')return s.metal>=cost?p:null;
 if(type==='lens'&&p.tools>=1)return p;
 if(type==='high'&&['hill','mine'].includes(cellAt(p.x,p.y).terrain))return p;
 if(type==='bank'){
  const river=waterways().sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x))[0];
  return {x:river+(p.x>river?1:-1),y:p.y};
 }
 const sites=buildings.filter(b=>type==='high'?['watchtower','house','academy'].includes(b.type):b.type==='academy');
 return sites.sort((a,b)=>dist(a,p)-dist(b,p))[0]||null;
}
function conduct(p,t,id){
 t.laws??={};t.trials??={};
 if((id==='shopRig'||id==='foundation'&&t.masonryNote11)&&t.trials[id]?.at(-1)?.day===day)return;
 const [name,formula,method,material,type,cost,test]=principles[id],s=ensureStock(t);
 const site=fieldSite(t,p,id);
 if(!site){
  if(type==='wood'){forage(p,'wood');p.last=method+'备料 · '+p.last;}
  else p.last='等待'+material+'，记录实验方案';
  return;
 }
 if(type==='shopWood'?cellAt(p.x,p.y)?.building!==site.id:dist(p,site)>(type==='bank'?1:2)){
  moveToward(p,site.x,site.y,3);p.last='前往'+material+' · 准备'+method;return;
 }
 if(type==='wood'||type==='shopWood'){const n=Math.min(p.wood,cost);p.wood-=n;s.wood=Math.max(0,s.wood-(cost-n));if(type==='shopWood')flow11('shopPrototypeWood',cost);}
 if(type==='metal')s.metal-=cost;
 const rows=t.trials[id]??=[];
 const noise=1+(random()-.5)*.05/(1+p.skill*.08);
 const [reading,value,expected]=test(rows.length,noise);
 // 仪器有测量误差，熟练度降低噪声。以独立测量的离散度与理论误差判定能否复现。
 p.scene={kind:'science',law:id};
 rows.push({day,id:p.id,x:p.x,y:p.y,reading,value});if(rows.length>8)rows.shift();
 p.science=(p.science||0)+.45;p.skill+=.07;
 p.last=method+' · '+reading;p.experiment={id,day};
 const avg=totalOf(rows,r=>r.value)/rows.length;
 const spread=Math.max(...rows.map(r=>Math.abs(r.value/avg-1)));
 if(rows.length<3||rows[0].day===day||spread>.045||Math.abs(avg/expected-1)>.022)return;
 t.laws[id]={day,discoverer:p.id,origin:t.name,avg,spread};
 const msg=`${p.name} 通过 ${rows.length} 次${method}在${t.name}验证「${name}」 · ${formula}`;
 p.last='验证了'+name;memory(p,msg);civilizationEvent('科学发现',msg);
}
function scienceChoices(p,choices){
 const t=tribeOf(p);if(!t||p.age<30||p.food<2.4||p.energy<.22||campaignAssignment(p))return;
 const priority=principles[t.labFocus]&&!t.laws?.[t.labFocus]?t.labFocus:null;
 const rig=technology.find(k=>k.id==='automation'),wantsRig=!t.knowledge.includes('automation')&&
  rig.requires.every(id=>t.knowledge.includes(id))&&missingLaw(t,rig)==='shopRig'&&
  (p.role===2||p.role===5)&&!p.hunger&&p.food>=3.4&&fieldSite(t,p,'shopRig')?'shopRig':null;
 const id=priority&&(principles[priority][4]==='wood'||fieldSite(t,p,priority))?priority:wantsRig||experimentTarget(t,p);
 if(!id)return;
 const site=fieldSite(t,p,id);
 if(!site&&principles[id][4]!=='wood')return;
 const trial=t.trials?.[id];
 if(trial?.at(-1)?.day===day&&(id==='shopRig'||trial.length>=2))return;
 const score=5.1+2.7*p.curiosity+(p.role===5?2:0)+(p.experiment?.id===id?1:0)+(t.labFocus===id?1.4:0)+(wantsRig===id?1.25:0);
 choices.push({name:'科学实验',score,reason:`验证${principles[id][0]}，需要${principles[id][3]} · 已测 ${trial?.length||0} 次`,perform:()=>conduct(p,t,id)});
}
function inheritScience(t,from){
 if(!from)return;
 t.laws??={};t.trials??={};
 for(const [key,d] of Object.entries(from.laws||{}))if(!t.laws[key]){
  t.laws[key]={...d};t.trials[key]=(from.trials?.[key]||[]).slice();
 }
}
// 电气化与生产。集水势能转化为工坊可用电量，1 日折算 8 小时生产。
technology.push({id:'power',name:'水力发电',requires:['metal','irrigation','education'],cost:68,effect:'水轮接入电网，为工坊和住宅供电'},
 {id:'rail',name:'铁路运输',requires:['machinery'],cost:96,effect:'道路通勤和军需集散提速'});
branches[1][1]+=' power rail';
function utilities(t,m){
 const s=ensureStock(t);
 const wheels=buildings.filter(b=>b.type==='waterwheel'&&territory[tileKey(b.x,b.y)]===t.id).length;
 const q=(drought?.014:.065)*wheels;
 const kwh=t.knowledge.includes('power')?gridProduction16(t,1000*gravity*q*2*.7*8/1000):0;
 const demand=m.length*.25+economy.firms.filter(f=>f.tribe===t.id).length*2;
 t.grid={kwh,demand,ratio:demand?Math.min(1,kwh/demand):0};
 // Construction and household benefits settle after distribution in v10AllocatePower.
 domestic164(t,m);
 const war=warCampaigns.filter(c=>c.phase!=='ended'&&[c.attacker,c.defender].includes(t.id));
 const unit=m.filter(p=>p.serviceDay12===day&&p.serviceTown164===t.id);
 const bill=totalOf(unit,p=>p.serviceDue164||0);
 for(const p of m){
  if(p.debtTown164&&p.debtTown164!==t.id){
   const book=p.serviceBalances164??={};book[p.debtTown164]=p.unpaid12||0;
   p.unpaid12=book[t.id]||0;delete book[t.id];p.debtTown164=t.id;
  }
 }
 const due=m.filter(p=>p.unpaid12>0);
 const arrears=totalOf(due,p=>Math.min(.25,p.unpaid12));
 const budget=Math.min(s.money*.35,Math.max(0,s.money-2));
 const rate=bill?Math.min(1,budget/bill):0;
 const catchup=arrears?Math.min(1,Math.max(0,budget-bill)/arrears):0;
 let wages=0;
 const payDuty=(p,n)=>{
  const paid=moveCash(s,p,n);wages+=paid;
  if(paid){recordCash(p,paid,'军饷');finance(p).paid+=paid;finance(p).earned+=paid;}
  return paid;
 };
 for(const p of due)p.unpaid12-=payDuty(p,Math.min(.25,p.unpaid12)*catchup);
 for(const p of unit){
  const owed=p.serviceDue164||0;
  p.unpaid12=(p.unpaid12||0)+(owed-payDuty(p,owed*rate));p.debtTown164=t.id;
  p.serviceDue164=0;
  if(p.unpaid12>=1){p.trust=Math.max(0,p.trust-.035);p.grievance11=Math.min(1,(p.grievance11||0)+.12);}
 }
 fiscalNote161(t,'军饷及补欠',-wages);
 const backlog=bill*(1-rate);
 t.soldiers={paid:wages,short:backlog,units:unit.length,arrears:totalOf(m,p=>p.unpaid12||0)};
 if(war.length){
  t.warFatigue+=backlog*.035;
  for(const c of war)c.supplyCost=(c.supplyCost||0)+wages/war.length;
 }
 const voters=m.filter(p=>p.age>=30),n=voters.length;
 const approval=n?totalOf(voters,p=>clamp(p.mood*.7+(preference(p)===(t.budget??1)?.28:.06)+p.trust*.2-(p.loan?.late?.1:0)-Math.min(.25,t.warFatigue*.016),0,1))/n:.5;
 t.approval=approval;t.unpopular=approval<.42?(t.unpopular||0)+1:0;
 if(t.unpopular>=5&&day-t.lastElection>=6&&n>=3){
  t.unpopular=0;t.lastElection=day-termOf(t);
  civilizationEvent('问责',t.name+' 连续五日支持率低于 42%，触发提前改选');
 }
}
function setStudy(id){
 const t=tribes.find(t=>t.id===+$('researchDistrict').value);if(!t)return;
 t.labFocus=t.labFocus===id?null:id;renderResearch();saveWorld(true);
}
let openedLaw='';
function labRecords(t,id){
 const rows=t.trials?.[id]||[],d=t.laws?.[id];
 if(!rows.length)return '';
 const key=t.id+'-'+id;
 const log=openedLaw===key;
 return `<button class="link" onclick="openedLaw='${log?'':key}';renderResearch()">${log?'收起':'查看'} ${rows.length} 次观测 ${log?'⌃':'⌄'}</button>`+
 (log?`<div class="readings"><small>反算${quantities[id]} ${d?' · 均值 '+d.avg.toPrecision(4)+' · 最大相对偏差 '+pct(d.spread*100):''}</small>`+
 rows.map(r=>`<div>第 ${r.day} 天 · ${personLink(r.id)} <button class="link" onclick="focusAt({x:${r.x},y:${r.y}},3);drawMap()">⌖ ${r.x}, ${r.y}</button><small>${escapeHTML(r.reading)} → ${r.value.toPrecision(4)}</small></div>`).join('')+'</div>':'');
}
function laboratory(t){
 const g=t.grid;
 const rows=Object.entries(principles).map(([id,[name,formula,method,mat]])=>{
  const d=t.laws?.[id],trials=t.trials?.[id]||[],missing=(prerequisites[id]||[]).filter(i=>!t.laws?.[i]);
  const can=!missing.length&&!d,latest=trials.at(-1);
  return `<div class="labRow"><div class="pair"><b>${name}</b>${d?personLink(d.discoverer):can?`<button class="link" onclick="setStudy('${id}')">${t.labFocus===id?'取消优先':'优先验证'}</button>`:`<small>需${missing.map(i=>principles[i][0]).join('、')}</small>`}</div>
  <small>${formula} · ${method} · ${mat}</small>
  <small>${d?'第 '+d.day+' 天 · '+escapeHTML(d.origin)+' · 已验证':trials.length?'待复验':'未观测'}　${latest?escapeHTML(latest.reading):''}</small>${labRecords(t,id)}
  <small>应用于 ${technology.filter(k=>needed(k).includes(id)).map(k=>k.name).join('、')||'后续基础研究'}</small></div>`;
 }).join('');
 return box('科学档案 · '+Object.keys(t.laws||{}).length+' / '+Object.keys(principles).length,
 '<small>居民需跨日至少观测三次，最大相对偏差 ≤ 4.5%，均值误差 ≤ 2.2%。</small>'+rows)+
 box('城市电网',pair('水电 / 需求',moneyText(g?.kwh)+' / '+moneyText(g?.demand)+' kWh')+pair('供电率',pct(100*(g?.ratio||0)))+'<small>掌握水力发电后，由水车供电。干旱会降低发电量。</small>');
}

function seedDistrict(r,n){
 // 桥西老街、河东工区，功能建筑在地块系统中有真实占地。
 const layout=[
  ['council',-5,-3],['academy',2,-4],['market',-5,1],['workshop',2,1],
  ['farm',-10,1],['farm',-10,-4],['farm',2,5],['wood',6,-4],
  ['house',-3,-6],['house',-6,-6],['house',-8,5],['house',-5,5],
  ['house',2,-7],['house',5,-7],['house',7,1],['house',7,4],['house',-12,-2],
  ['clinic',-7,-2],['watchtower',-2,2],['market',-11,6]
 ];
 for(const [type,dx,dy] of layout)makeBuilding(type,r+dx,n+dy,true);
}

