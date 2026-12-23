'use strict';
self.onmessage=async({data})=>{
 const {id,action,payload}=data;
 try{
  if(action==='stats'){
   const rows=payload.map(row=>{
    const sorted=row.values.sort((a,b)=>a-b);
    const n=sorted.length;
    const sum=sorted.reduce((acc,x)=>acc+x,0);
    const weighted=sorted.reduce((acc,x,i)=>acc+(i+1)*x,0);
    return {town:row.town,gini:n&&sum>0?2*weighted/(n*sum)-(n+1)/n:0,median:sorted[Math.floor(n/2)]||0};
   });
   self.postMessage({id,result:rows});return;
  }
  if(action==='pack'){
   const raw=new Blob([payload]);
   if(typeof CompressionStream==='undefined'){self.postMessage({id,result:raw});return;}
   const stream=raw.stream().pipeThrough(new CompressionStream('gzip'));
   const packed=await new Response(stream).blob();
   self.postMessage({id,result:new Blob([packed],{type:'application/gzip'})});return;
  }
  const stream=payload.stream().pipeThrough(new DecompressionStream('gzip'));
  self.postMessage({id,result:await new Response(stream).text()});
 }catch(e){self.postMessage({id,error:String(e)});}
};
