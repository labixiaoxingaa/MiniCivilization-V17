'use strict';
let worker16=null,workerSerial16=0;
const pendingWorker16=new Map();
// Worker results are presentation-only, but an outstanding payroll sample must
// not disappear solely because a native save split the two event loops.
let pendingIncome183=null;
function applyIncomeRows183(world,snapshot,rows){
 if(world!==economy)return;
 for(const item of rows){const a=provinceAdministrationTown25(item.town)?.modern16;
  if(a&&!(a.inequality?.day>snapshot))a.inequality={...item,day:snapshot};
 }
}
function settlePendingIncome183(){
 const j=pendingIncome183;if(!j)return;if(j.world!==economy){pendingIncome183=null;return;}
 const rows=j.data.map(row=>{const sorted=row.values.slice().sort((a,b)=>a-b),n=sorted.length;
  const sum=sorted.reduce((acc,x)=>acc+x,0),weighted=sorted.reduce((acc,x,i)=>acc+(i+1)*x,0);
  return {town:row.town,gini:n&&sum>0?2*weighted/(n*sum)-(n+1)/n:0,median:sorted[Math.floor(n/2)]||0};
 });
 applyIncomeRows183(j.world,j.snapshot,rows);if(pendingIncome183===j)pendingIncome183=null;
}
function workerRequest16(action,payload){
 return new Promise((resolve,reject)=>{
  if(!worker16){
   worker16=new Worker('metricsWorker16.js');
   worker16.onmessage=({data})=>{
    const item=pendingWorker16.get(data.id);
    if(!item)return;
    pendingWorker16.delete(data.id);
    if(data.error)item.reject(Error(data.error));else item.resolve(data.result);
   };
   worker16.onerror=e=>{
    for(const item of pendingWorker16.values())item.reject(Error(e.message));
    pendingWorker16.clear();worker16?.terminate();worker16=null;
   };
  }
  const id=++workerSerial16;
  pendingWorker16.set(id,{resolve,reject});
  try{worker16.postMessage({id,action,payload});}
  catch(err){pendingWorker16.delete(id);reject(err);}
 });
}
function analyzeIncome16(residents){
 if(day%30||typeof Worker==='undefined')return;
 const data=Array.from(residents,([town,m])=>({town,values:m.map(p=>Math.max(0,p.finance?.paid||0))}));
 const snapshot=day,world=economy;
 const job=pendingIncome183={world,snapshot,data};
 workerRequest16('stats',data).then(rows=>{
  applyIncomeRows183(world,snapshot,rows);if(pendingIncome183===job)pendingIncome183=null;
 }).catch(()=>{});
}
async function storeChunks16(raw){
 const db=await largeStore();
 const data=raw?await workerRequest16('pack',raw).catch(()=>new Blob([raw])):null;
 const block=1024*1024;
 const saved=await new Promise((resolve,reject)=>{
  const tx=db.transaction('saves',data?'readwrite':'readonly'),os=tx.objectStore('saves');
  const request=os.get('active');
  let result;
  request.onsuccess=()=>{
   const prior=request.result;
   if(data){
    const count=Math.ceil(data.size/block);
    for(let i=0;i<count;i++)os.put(data.slice(i*block,(i+1)*block),'chunk16:'+i);
    for(let i=count;i<(prior?.chunks16||0);i++)os.delete('chunk16:'+i);
    os.put({chunks16:count,mime:data.type},'active');
   }else if(prior?.chunks16){
    const pieces=new Array(prior.chunks16);
    for(let i=0;i<pieces.length;i++){
     const part=os.get('chunk16:'+i);
     part.onsuccess=()=>{
      if(!part.result){tx.abort();return;}
      pieces[i]=part.result;
     };
    }
    result={pieces,mime:prior.mime};
   }else result=prior;
  };
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(tx.error||Error('世界分块缺失或读写中断'));
 });
 if(!saved?.pieces)return saved;
 const blob=new Blob(saved.pieces,{type:saved.mime});
 if(blob.type!=='application/gzip')return blob.text();
 return workerRequest16('unpack',blob).catch(()=>new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
const modernIndex16={day:-1,revision:-1,world:null,count:-1};
function districtIndex16(){
 const ix=modernIndex16;
 if(ix.world===economy&&ix.day===day&&ix.revision===networkRevision&&ix.count===buildings.length)return ix;
 Object.assign(ix,{world:economy,day,revision:networkRevision,count:buildings.length,
  buildings:new Map(),plants:[],towns:new Map(),paths:new Map()});
 for(const b of buildings){
  ix.buildings.set(b.id,b);
  if(b.facility16)ix.plants.push(b);
  const id=cellTribe(cellAt(b.x,b.y))?.id;
  if(!ix.towns.has(id))ix.towns.set(id,[]);
  ix.towns.get(id).push(b);
 }
 return ix;
}
function tradePath16(from,to){
 const ix=districtIndex16(),key=tileKey(from.x,from.y)+'/'+tileKey(to.x,to.y);
 if(!ix.paths.has(key))ix.paths.set(key,retailRoute(from,to));
 return [...ix.paths.get(key)];
}
