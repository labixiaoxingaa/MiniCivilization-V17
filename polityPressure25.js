'use strict';
// Abstract political pressure inside the fictional map; no change to movement,
// combat, damage, armaments or the requirements for recorded territorial control.
function polityPressure25(a,b,relation,na=livingMembers(a).length,nb=livingMembers(b).length){
 if(!relation||relation.state==='战争'||relation.state==='同盟'||relation.alliance||relation.truce>0||
  relation.contactDay==null||day-relation.contactDay>28||(relation.dispute||0)<5||
  (na>=10)===(nb>=10)||Math.min(na,nb)<1)return null;
 const weak=na<10?a:b,strong=weak===a?b:a,n=Math.min(na,nb),m=Math.max(na,nb);
 if(m<Math.max(10,n*1.6))return null;
 const ally=activeTribes().some(t=>t.id!==weak.id&&t.id!==strong.id&&livingMembers(t).length>=10&&
  relationOf(t.id,weak.id).state==='同盟'&&relationOf(t.id,weak.id).alliance);
 const bound=Math.min(.62,(10-n)*.062+(m/n-1.6)*.085);
 return {weak:weak.id,strong:strong.id,ally,tension:Math.max(0,bound*(ally?.25:1))};
}
function polityConflictActors25(a,b,am,bm,pressure){
 if(!am.length||!bm.length)return null;
 const sizeA=am.length,sizeB=bm.length;
 if(sizeA>=10&&sizeB>=10)return warMandate(a,b)?{from:a,to:b}:warMandate(b,a)?{from:b,to:a}:null;
 if(!pressure)return null;
 const from=pressure.strong===a.id?a:b,to=from===a?b:a;
 return warMandate(from,to)?{from,to}:null;
}
