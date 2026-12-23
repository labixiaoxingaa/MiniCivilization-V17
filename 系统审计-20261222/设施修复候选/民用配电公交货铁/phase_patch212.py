"""Opt-in shared-clock service closing; strict anchors so unrelated files are never overwritten."""
def patch_phase(src):
 out=src.copy()
 def once(fn,before,after):
  orig=out[fn];b=before.encode();assert orig.count(b)==1,(fn,before);out[fn]=orig.replace(b,after.encode(),1)
 once('index.html','for(const turn of turns)residentPhase182(turn,phase,cfg);','for(const turn of turns)residentPhase182(turn,phase,cfg); if(typeof infraAfterPhase212==="function")infraAfterPhase212(phase);')
 once('publicTransit10.js','if(l.active===false||l.dormant143)continue;','if(l.active===false||l.dormant143||l.lastMove143===day)continue;')
 once('networks16.js','worker?.alive&&commuteOnSite(worker,b)&&Number.isFinite(v10ConnectedUtility(b,plant,22))','worker?.alive&&(typeof infraGridOnSite212==="function"?infraGridOnSite212(worker,b,s):commuteOnSite(worker,b))&&Number.isFinite(v10ConnectedUtility(b,plant,22))')
 once('urbanUtilities10.js','s.day!==day||!commuteOnSite(staff,station)||!plants.some','s.day!==day||!(typeof infraGridOnSite212==="function"?infraGridOnSite212(staff,station,s):commuteOnSite(staff,station))||!plants.some')
 return out
