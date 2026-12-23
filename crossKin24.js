'use strict';
// Mixed families retain both roots; civic registration describes the home, not a parent's worth.
function crossKinOrigins24(a,b){
 const ids=[a?.tribeId,b?.tribeId];
 return ids.every(id=>Number.isInteger(id))&&ids[0]!==ids[1]?[...new Set(ids)].sort((x,y)=>x-y):[];
}
function crossKinTownAtHome24(home){
 const site=buildings.find(b=>b.id===home&&b.type==='house'),cell=site&&cellAt(site.x,site.y);
 if(!cell||cell.water)return null;
 const here=cellTribe(cell);
 if(here&&livingMembers(here).length)return here;
 return null;
}
function crossKinRegisterBirth24(child,a,b){
 const origins=crossKinOrigins24(a,b);
 if(origins.length!==2||!child.home||a.home!==child.home)return false;
 const t=crossKinTownAtHome24(child.home);
 // At a politically neutral home there is no invented national affiliation.
 const local=t&&origins.includes(t.id)?t.id:null;
 child.tribeId=local;child.crossOrigins24=origins;
 child.birthResidence24={day,home:child.home,town:local,parents:[a.id,b.id]};
 const e=economy.crossKin24??={births:0,homeRegistered:0,neutral:0,last:[]};
 e.births++;if(local!=null)e.homeRegistered++;else e.neutral++;
 e.last.unshift({day,child:child.id,parent1:a.id,parent2:b.id,home:child.home,town:local,origins:origins.slice()});
 if(e.last.length>36)e.last.length=36;
 worldTrace('家庭',{subject:child.name,action:'跨部落家庭新生儿登记',
  reason:local!=null?'按新生儿实住地登记，不改父母部落；保存双亲来源及家系。':'新生儿住所没有可确认的双亲所属辖地；保留双亲来源，暂不虚填部落。',
  links:{person:child.id,parent1:a.id,parent2:b.id,house:child.home,...(local!=null?{town:local}:{})}});
 return true;
}
function crossKinCount24(){
 const b=economy.crossKin24;
 let couples=0,cohabiting=0,separate=0,oldChildren=0;
 for(const p of people){
  const q=registry.get(p.partner);
  if(!p.alive||!q?.alive||q.partner!==p.id||p.id>q.id||crossKinOrigins24(p,q).length!==2)continue;
  couples++;if(p.home&&p.home===q.home)cohabiting++;else separate++;
 }
 // Old births are reported separately and their historic citizenship is not rewritten.
 for(const p of people){
  if(p.birthResidence24||p.age>=30||!p.parents?.length)continue;
  const [a,b]=p.parents.map(id=>registry.get(id));
  if(crossKinOrigins24(a,b).length===2)oldChildren++;
 }
 return {couples,cohabiting,separate,childrenNow:people.filter(p=>p.birthResidence24).length,oldChildren,
  newBirths:b?.births||0,registered:b?.homeRegistered||0,neutral:b?.neutral||0,last:b?.last||[]};
}
function crossKinTownName24(id){return tribes.find(t=>t.id===id)?.name||'已离开或未登记的聚落';}
function crossKinIdentityPanel24(p){
 const z=p.birthResidence24;if(!z)return '';
 const parents=z.parents.map(id=>registry.get(id)?.name).filter(Boolean).map(escapeHTML).join('、');
 const towns=(p.crossOrigins24||[]).map(crossKinTownName24).map(escapeHTML).join('、');
 return '<p>出生住所 '+z.home+' 号院 · '+(z.town==null?'出生时未登记部落':escapeHTML(crossKinTownName24(z.town)))+
  '<br>双亲 '+parents+' · 家庭来源 '+towns+'。出生来源保留，不限制之后迁居。</p>';
}
function survivingCaption24(t,n=livingMembers(t).length){
 if(typeof politicalSovereign25==='function'){
  const sovereign=politicalSovereign25(t);
  if(sovereign!=null&&sovereign!==t.id)return t.name.replace(/(?:部落|国)$/,'')+' · '+crossKinTownName24(sovereign)+'辖省';
 }
 if(t.affiliate25?.until>=day)return t.name.replace(/(?:部落|国)$/,'')+' · 自治协作区';
 if(typeof polityCaption24==='function')return polityCaption24(t);
 if(n<3)return t.name.replace(/(?:部落|国)$/,'')+'幸存户';
 if(n<10)return t.name.replace(/(?:部落|国)$/,'')+'旧聚落';
 return t.name;
}
function crossKinHomePanel24(m){
 const ids=new Set(m.map(p=>p.id)),count=m.filter(p=>p.id<(p.partner??-1)&&ids.has(p.partner)&&
    crossKinOrigins24(p,registry.get(p.partner)).length===2).length;
 const children=m.filter(p=>p.birthResidence24).length;
 if(!count&&!children)return '';
 return '<p>同住跨部落伴侣 '+count+' 对 · 本院居住的跨部落家庭后代 '+children+' 人。双亲的部落身份不随结合自动改变。</p>';
}
