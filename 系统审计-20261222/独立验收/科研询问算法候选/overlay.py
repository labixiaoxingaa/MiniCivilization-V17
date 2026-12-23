"""G/H-compatible: per enquiry, not a cached choice. Does not weaken resident/site/resource checks."""
def apply(src):
 out=dict(src)
 def one(k,old,new):
  a=old.encode();assert out[k].count(a)==1,(k,old);out[k]=out[k].replace(a,new.encode(),1)
 k='physics.js'
 one(k,""" return technology.filter(k=>(!['satellite','moon'].includes(k.id)||spaceBase(t))&&!t.knowledge.includes(k.id)&&k.requires.every(r=>t.knowledge.includes(r))&&
  (!k.minPop||n>=k.minPop)&&(!k.minAcademy||academyCount(t)>=k.minAcademy));""",""" let academies,port;
 return technology.filter(k=>!t.knowledge.includes(k.id)&&k.requires.every(r=>t.knowledge.includes(r))&&
  (!k.minPop||n>=k.minPop)&&(!k.minAcademy||(academies??=academyCount(t))>=k.minAcademy)&&
  (k.id!=='satellite'&&k.id!=='moon'||(port??=!!spaceBase(t))));""")
 one(k,""" while(list.length){
  const k=nextInvention(t,list),law=missingLaw(t,k);
  if(law&&(!p||principles[law][4]==='wood'||fieldSite(t,p,law)))return law;
  list.splice(list.indexOf(k),1);
 }""",""" // nextInvention sorts by current town priorities. Site probes cannot mutate
 // these priorities. Keep per-resident stock, site reachability and evidence checks.
 if(!list.length)return;
 nextInvention(t,list);
 for(const k of list){const law=missingLaw(t,k);
  if(law&&(!p||principles[law][4]==='wood'||fieldSite(t,p,law)))return law;
 }""")
 # Static technology catalog is populated by push during module startup. Map follows
 # the first occurrence, as Array.find, and rebuilds on array/count change.
 t='institutions.js';one(t,'function nextInvention(t,list){',"""let techLookup218=null;
function techById218(id){
 if(!techLookup218||techLookup218.src!==technology||techLookup218.n!==technology.length){
  const byId=new Map();for(const k of technology)if(!byId.has(k.id))byId.set(k.id,k);
  techLookup218={src:technology,n:technology.length,byId};
 }
 return techLookup218.byId.get(id);
}
function nextInvention(t,list){""")
 one(t,"prefer(technology.find(j=>j.id===r),v-.5)","prefer(techById218(r),v-.5)")
 one(t,"prefer(technology.find(k=>k.id===id),Math.min(18,6+n))","prefer(techById218(id),Math.min(18,6+n))")
 one(t,"const tech=id=>technology.find(k=>k.id===id);","const tech=techById218;")
 return out
