'use strict';
let historyTab14='局势',historyTown14=0,historyPerson14=null,historyIndex14=-1,historyRunning14=false;
function openHistory14(){
 const d=$('chronicle14');
 if(!d.open){historyRunning14=running;running=false;historyIndex14=-1;d.showModal();}
 paintHistory14();
}
function closeHistory14(){$('chronicle14').close();}
function resume14(){running=historyRunning14;historyRunning14=false;render();}
function title14(p){return p?escapeHTML(p.name)+' · '+Math.floor(p.age/2)+' 岁'+(p.alive?'':' †'):'未登记';}
function link14(p){
 return p?'<button class="person14" onclick="historyPerson14='+p.id+';historyTab14=\'家族\';paintHistory14()">'+title14(p)+'</button>':'—';
}
function card14(title,html,wide=false){return '<section class="'+(wide?'wide14':'')+'"><h3>'+title+'</h3>'+html+'</section>';}
function row14(k,v){return '<div class="row14"><span>'+k+'</span><b>'+v+'</b></div>';}
function line14(rows,key,color,label){
 if(rows.length<2)return '<p>'+label+'将在取得两期记录后绘制。</p>';
 const nums=rows.map(r=>Number(r[key])||0),max=Math.max(1,...nums),min=Math.min(...nums);
 const xy=nums.map((v,i)=>(6+i*468/(nums.length-1)).toFixed(1)+','+(104-92*(v-min)/Math.max(.01,max-min)).toFixed(1)).join(' ');
 return '<div class="chart14">'+row14(label,moneyText(nums.at(-1)))+'<svg viewBox="0 0 480 115" role="img" aria-label="'+label+'"><path d="M6 12H474 M6 58H474 M6 104H474" stroke="#365052" fill="none"/><polyline points="'+xy+'" stroke="'+color+'" fill="none" stroke-width="3" stroke-linejoin="round"/></svg>'+row14('第 '+rows[0].day+'—'+rows.at(-1).day+' 天',moneyText(min)+' ~ '+moneyText(max))+'</div>';
}
function front14(t,m,w){
 const bands=Array.from({length:9},()=>0);
 for(const p of m)bands[Math.min(8,Math.floor(p.age/20))]++;
 const pyramid=bands.map((n,i)=>'<div class="band14"><small>'+(i===8?'80+':i*10+'–'+(i*10+9))+'</small><i><em style="width:'+100*n/Math.max(1,...bands)+'%"></em></i><b>'+n+'</b></div>').reverse().join('');
 const groups={};for(const p of m){const key=p.age<30?'儿童':p.group14||'未分化';groups[key]=(groups[key]||0)+1;}
 return card14('年龄结构 · 人',pyramid)+card14('生计分布',Object.entries(groups).sort((a,b)=>b[1]-a[1]).map(([k,n])=>row14(k,n)).join(''))+
 card14('人口与缺餐 · 全境',line14(w.series,'n','#75deba','人口')+line14(w.series,'hungry','#ffb276','缺餐人数'))+
 card14('地区分工',activeTribes().filter(x=>!t||x===t).map(x=>'<h4>'+escapeHTML(x.name)+'</h4>'+(x.evo14?.districts||[]).sort((a,b)=>b.n-a.n).slice(0,10).map(d=>row14(d.type+' '+d.key+' · '+d.n+' 人',d.work+' 岗 · 地价指数 '+moneyText(d.land))).join('')).join('')||'尚未形成聚落');
}
function powerPanel14(t){
 const s=t.evo14;if(!s)return '';
 const sovereign=tribes.find(x=>x.id===politicalSovereign25(t));
 const status=s.form||(t.nation?(tribes.some(x=>x!==t&&politicalSovereign25(x)===t.id)?'多地区国家':'独立国家'):polityStatus24(t).label);
 return card14(escapeHTML(t.name)+' · '+status,row14('当前制度',constitutions[t.system]?.[0]||'自治')+row14('首领',link14(registry.get(t.leader)))+
 row14('主权归属',escapeHTML(sovereign?.name||t.name))+row14('施政重点',s.law)+row14('地方汇缴 / 向下拨款',moneyText(s.remitted)+' / '+moneyText(s.aid))+row14('社区传统',Object.entries(s.rites||{}).map(([k,n])=>escapeHTML(k)+' '+n).join(' · '))+row14('信任 / 长期不满',Math.round(100*s.trust)+'% / '+Math.round(100*s.stress)+'%')+
 row14('审计查处 / 挪用',s.solved+' / '+s.crime)+row14('公债余额 / 逾期',moneyText(totalOf(s.debt,b=>b.left))+' / '+moneyText(s.arrears))+
 row14('累计养老及失业支出',moneyText(s.pensions))+(s.ballot?'<p>最近表决 · '+s.ballot.winner+' '+s.ballot.yes+'/'+s.ballot.all+' '+(s.ballot.passed?'通过':'未通过')+'</p>':''))+
 card14('利益集团 · '+escapeHTML(t.name),Object.entries(s.blocs).sort((a,b)=>b[1].power-a[1].power).map(([k,g])=>row14(k+' '+g.size+' 人 · '+g.cause,g.formed?'影响力 '+moneyText(g.power):'正在联络')+(g.formed?'<small>代表 '+link14(registry.get(g.chair))+'　群体净资产 '+moneyText(g.cash)+'</small>':'')).join('')||'尚无成年成员');
}
function markets14(m,w,t){
 const firms=Object.entries(w.firms).filter(([id,x])=>!t||x.town===t.id).sort((a,b)=>b[1].profit-a[1].profit);
 return card14('财富排名 · 在世居民',m.slice().sort((a,b)=>netAssets(b)-netAssets(a)).slice(0,12).map(p=>row14(link14(p),moneyText(netAssets(p)))).join(''))+
 card14('企业档案 · 累计利润',firms.slice(0,18).map(([id,x])=>row14(escapeHTML(x.name)+' #'+id,moneyText(x.profit))+'<small>第 '+x.opened+' 天起 · '+(business(+id)?'经营中':'已停业')+' · 销售 '+moneyText(x.sales)+' · '+link14(registry.get(x.owner))+'</small>').join('')||'尚无注册企业')+
 card14('金融周期 · 全境',line14(w.series,'credit','#f5bb66','贷款本金')+line14(w.series,'price','#78c9ff','消费价格指数'))+
 card14('劳动市场 · 全境',line14(w.series,'jobs','#70d3bc','受雇人数')+row14('存款余额',moneyText(bankSheet().deposits))+row14('银行净值',moneyText(bankSheet().equity)));
}
function familyPanel14(m,w){
 const p=registry.get(historyPerson14)||m.find(x=>x.id===selected)||m[0];
 if(!p)return '暂无居民';
 const family=ids=>[...new Set(ids||[])].map(id=>link14(registry.get(id))).join(' ')||'暂无记录';
 return card14('居民档案','<form onsubmit="event.preventDefault();historyPerson14=Number(this.elements.pid.value);paintHistory14()"><input type="number" min="1" name="pid" value="'+p.id+'"><button>按编号查阅</button></form><h4>'+title14(p)+'</h4>'+
 row14('生计',p.group14||class11(p))+row14('身份变化',p.mobility14||0)+row14('倾向',escapeHTML(p.goal||'未形成'))+row14('健康',moneyText(p.health))+
 '<p>'+escapeHTML(p.last||'')+'</p><p>'+escapeHTML(p.reason||'')+'</p>')+
 card14('家族关系 · 点击姓名追溯','<h4>父母</h4>'+family(p.parents)+'<h4>伴侣记录</h4>'+family(p.partners)+'<h4>子女</h4>'+family(p.children)+'<h4>孙辈</h4>'+family((p.children||[]).flatMap(id=>registry.get(id)?.children||[])))+
 card14('个人经历',(p.memories||[]).map(x=>'<p>第 '+x.day+' 天　'+escapeHTML(x.text||'')+'</p>').join('')||'尚无记录')+
 card14('相关事件',events14(w.events.filter(e=>e.links.person===p.id)));
}
function events14(events){
 return events.slice(0,100).map(e=>'<article><small>第 '+e.day+' 天　'+escapeHTML(e.name)+'　'+escapeHTML(e.type)+'</small><h4>'+escapeHTML(e.result)+'</h4><p>'+escapeHTML(e.reason)+'</p></article>').join('')||'尚无相关事件';
}
function map14(w){
 if(!w.maps.length)return '等待首次疆域记录';
 const index=historyIndex14<0?w.maps.length-1:Math.min(historyIndex14,w.maps.length-1),snap=w.maps[index];
 const colors=new Map(snap.towns.map(t=>[t.id,t.color]));
 let svg='<svg viewBox="0 0 '+snap.w+' '+snap.h+'" style="width:100%;max-height:47vh;background:#414c41">';
 for(let i=0;i<snap.data.length;){
  const id=snap.data[i],x=i%snap.w,y=Math.floor(i/snap.w);let n=1;
  while(x+n<snap.w&&snap.data[i+n]===id)n++;
  svg+='<rect x="'+x+'" y="'+y+'" width="'+(n+.04)+'" height="1.04" fill="'+(id===-1?'#285675':colors.get(id)||'#47594c')+'"/>';i+=n;
 }
 for(const t of snap.towns)svg+='<circle cx="'+t.x+'" cy="'+t.y+'" r=".85" fill="white" stroke="#172321" stroke-width=".25"/>';
 return card14('疆域快照 · 第 '+snap.day+' 天',svg+'</svg><input aria-label="历史时点" type="range" style="width:100%" min="0" max="'+(w.maps.length-1)+'" value="'+index+'" onchange="historyIndex14=+this.value;paintHistory14()">'+snap.towns.map(t=>'<span style="border-left:8px solid '+t.color+';padding:0 12px 0 5px">'+escapeHTML(t.name)+' '+t.n+'</span>').join(''),true);
}
function paintHistory14(){
 const w=world14(),all=activeTribes(),t=all.find(x=>x.id===historyTown14),m=t?livingMembers(t):people,scope=t?[t]:all;
 const views={'局势':()=>front14(t,m,w),'权力':()=>scope.map(powerPanel14).join(''),'经济':()=>markets14(m,w,t),'家族':()=>familyPanel14(m,w),
 '交通':()=>card14('枢纽与车流',mobilityPanel28()+row14('本日变道 / 快车道通行',(transport.slots12?.changes14||0)+' / '+(transport.slots12?.passes14||0))+row14('待售旧车 / 累计拆解',w.used.length+' / '+w.lost),true)+scope.map(q=>card14(escapeHTML(q.name),(q.evo14?.hubs||[]).map(h=>row14(h.kind+' · '+cells[h.at]?.x+','+cells[h.at]?.y,'经手 '+moneyText(h.handled))).join('')+(q.evo14?.hubWork?'<p>'+q.evo14.hubWork.kind+' 在建 '+q.evo14.hubWork.used+'/'+q.evo14.hubWork.need+'</p>':''))).join(''),
 '疆域':()=>map14(w),'纪事':()=>card14('近期事件与成因',events14(w.events.filter(e=>!t||e.town===t.id||e.links.other===t.id)),true)};
 $('tabs14').innerHTML=Object.keys(views).map(k=>'<button class="'+(historyTab14===k?'on14':'')+'" onclick="historyTab14=this.textContent;paintHistory14()">'+k+'</button>').join('')+'<select aria-label="篩选地区" onchange="historyTown14=+this.value;historyPerson14=null;paintHistory14()"><option value="0">全境</option>'+all.map(x=>'<option value="'+x.id+'" '+(x===t?'selected':'')+'>'+escapeHTML(x.name)+'</option>').join('')+'</select>';
 $('body14').innerHTML=views[historyTab14]()||'聚落正在形成，尚无记录。';$('body14').scrollTop=0;
}

