// In an authorized hosted tools session load dot_source.js first. This scheduler does not authorize WeChat input.
// Deliberately finite. Restart only for an ongoing user-authorized project. Stop on any error.
async function pollProgress(queueScript,{cycles=20,intervalMs=30000,extraIds=[]}={}){
 if(!Number.isInteger(cycles)||cycles<1||cycles>120||intervalMs<30000)throw Error('invalid schedule');
 let since='2026-12-22T15:58:20.234939+00:00',done=[];
 for(let n=0;n<cycles;n++){
  const start=Date.now(),result=await collectProgress(queueScript,extraIds,since);
  done.push({at:new Date(start).toISOString(),...result});
  // Keep overlapping by 5 minutes to tolerate a late history insert. SQLite ensures no duplicate.
  since=new Date(Math.max(Date.parse(since),start-300000)).toISOString();
  if(n+1<cycles)await new Promise(ok=>setTimeout(ok,Math.max(0,start+intervalMs-Date.now())));
 }
 return done;
}