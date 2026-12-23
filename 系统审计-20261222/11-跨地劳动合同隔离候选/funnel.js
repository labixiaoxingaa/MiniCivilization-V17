()=>{const n={contracts:0,aged:0,unprotected:0,withFundedOther:0,withReachableOther:0,withNetBenefit:0,wantsBetter:0,renewOnsite:0,existingSameOccupation:0,existingDifferentOccupation:0,dueReachableOriginalPaidDuty:0},rows=[];
 for(const p of people){const o=laborOld214(p);if(!o)continue;n.contracts++;const roleMatch=p.role===['food','wood','tools'].indexOf(o.sector);
 if(roleMatch)n.existingSameOccupation++;else n.existingDifferentOccupation++;
 if(laborReturnProof214(p,o))n.dueReachableOriginalPaidDuty++;
 const age=laborAge214(p,p.finance.contract25);if(age<40)continue;n.aged++;
 const protectedNow=laborProtected214(p,o);const ready=laborReadyOld214(p,o);if(ready)n.unprotected++;
 const free=economy.firms.filter(f=>f!==o&&laborCapacity214(p,f,o)),paths=free.filter(f=>dist(p,f)<=18&&laborRoute214(p,f).length),opts=laborOptions214(p,o);
 if(ready&&free.length)n.withFundedOther++;if(ready&&paths.length)n.withReachableOther++;if(opts.length)n.withNetBenefit++;
 const oldPath=laborRoute214(p,o),oldScore=oldPath.length&&o.money>=o.wage&&laborDeliverable214(o)?o.wage-.04*(oldPath.length-1):0;
 if(opts[0]&&opts[0].net>=Math.max(.8,oldScore+.15))n.wantsBetter++;if(ready&&oldScore>0&&commuteOnSite(p,o))n.renewOnsite++;
 rows.push({person:p.id,old:o.id,since:p.finance.contract25.since,lastOther:p.finance.lastShift17||null,daysWithoutRecordedPerformance:age,role:p.role,sector:o.sector,matching:roleMatch,returnProof:!!laborReturnProof214(p,o),protection:{formalWaiting:p.finance.contract25.state==='待岗',shortFood:p.food<2||!!p.hunger,ill:!!p.ill11,pregnant:!!p.expecting169,recentBirth:p.lastBirth>=0&&day-p.lastBirth<12,health:p.health<65,energy:p.energy<.35,publicDuty:!!publicDutyOf156(p),householdCare:(p.children||[]).some(id=>{const q=registry.get(id);return q?.alive&&q.age<30&&q.home===p.home&&(q.hunger||q.ill11);}),transit:!!(p.transit10||p.urbanMove||lineageInTransit(p)||campaignAssignment(p))},protectedNow,health:Math.round(p.health),food:Math.round(p.food*10)/10,energy:Math.round(p.energy*10)/10,otherFunded:free.length,otherReachable:paths.length,offeredNet:opts[0]?.net??null,postedOldNet:oldScore});
 }return {day,n,rows}}