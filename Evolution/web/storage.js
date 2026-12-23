'use strict';
// 小世界沿用旧存档。超出容量时，先提交数据库事务，再更换本地指针。
let database=null,saveQueue=Promise.resolve(),saveSerial=0,restoring=false,saveTimer=null;
const BIG_WORLD='idb:valley-v17';
function largeStore(){
 if(database)return database;
 const opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open('valley-world-v17',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('saves');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||Error('IndexedDB 打开失败'));
  req.onblocked=()=>reject(Error('请关闭其他游戏窗口'));
 });
 database=opening;
 opening.catch(()=>{if(database===opening)database=null;});
 return database;
}
async function largeWorld(raw){
 return storeChunks16(raw);
}
function cancelPendingSave(){if(saveTimer){clearTimeout(saveTimer);saveTimer=null;}}
function saveWorld(manual=false,force=false){
 if(!browserGame||restoring)return false;
 // 手动存档、暂停补存、关闭前落盘：立即同步写入，不排队。
 if(manual||force){cancelPendingSave();return writeSave(manual);}
 // 常规自动存档：大地图/高速每 3 天写一次；其余情况节流。
 if(running&&day%3&&(W>96||+$('speed').value>=10))return true;
 // 已有待写任务就让它到点写“最新状态”，不重复排队、也不打断换天节奏。
 if(saveTimer)return true;
 saveTimer=setTimeout(()=>{saveTimer=null;writeSave(false);},1500);
 return true;
}
function writeSave(manual=false){
 if(!WorldI.canSave())return false;
 if(!browserGame||restoring)return false;
 try{
  const state=worldSnapshot();
  archiveWorld(state);
  const raw=JSON.stringify(state),serial=++saveSerial;
  const done=()=>{
   if(serial!==saveSerial)return;
   $('saveStatus').textContent='已保存 · 第 '+state.day+' 天';
   if(manual)record('存档','文明进度已保存');
  };
  if(raw.length<4300000){
   try{localStorage.setItem(SAVE_KEY,raw);done();return true;}
   catch(e){if(e.name!=='QuotaExceededError')throw e;}
  }
  $('saveStatus').textContent='写入大世界…';
  saveQueue=saveQueue.then(async()=>{
   if(serial!==saveSerial)return;
   await largeWorld(raw);
   if(serial!==saveSerial)return;
   if(localStorage.getItem(SAVE_KEY)!==BIG_WORLD)localStorage.setItem(SAVE_KEY,BIG_WORLD);done();
  }).catch(e=>{$('saveStatus').textContent='保存失败 · '+e.message;});
  return true;
 }catch(e){$('saveStatus').textContent='保存失败 · '+e.message;return false;}
}
async function loadWorld(automatic=false){
 if(!browserGame||restoring)return false;
 running=false;restoring=true;cancelPendingSave();
 try{
  await saveQueue;
  let raw=localStorage.getItem(SAVE_KEY);
  if(!raw){if(!automatic)$('saveStatus').textContent='暂无存档';return false;}
  if(raw===BIG_WORLD){
   let readError=null;
   try{raw=await largeWorld();}catch(e){readError=e;}
   if(!raw)throw Error(readError?.message||'大世界存档分块缺失');
  }
  const state=JSON.parse(raw);
  if(state?.version!==1||state.cells?.length!==(state.W||96)*(state.H||64)||!Array.isArray(state.registry)||!Array.isArray(state.tribes))throw Error('存档版本无效');
  restoreWorld(state);
  return true;
 }catch(e){
  // 多个窗口占用数据库时保留原指针；存档损坏/分块缺失时先备份指针再允许开新世界，避免停在空世界无法操作。
  if(/请关闭其他游戏窗口/.test(e?.message||'')){
   $('saveStatus').textContent='读取失败 · '+e.message;
   restoring='failed';return true;
  }
  try{
   const current=localStorage.getItem(SAVE_KEY);
   if(current!==null){localStorage.setItem(SAVE_KEY+'@损坏备份',current);localStorage.removeItem(SAVE_KEY);}
  }catch(_){}
  $('saveStatus').textContent='读取失败 · '+e.message+'（旧存档指针已备份，可直接开始新世界）';
  return false;
 }finally{if(restoring!=='failed')restoring=false;}
}
async function bootWorld(){
 if(!browserGame)return;
 running=false;startScreen();
 $('stage').inert=true;document.querySelector('.hud17').inert=true;
 if(!await loadWorld(true)){step();step();motions.clear();}
 launch3D();
 $('stage').inert=false;document.querySelector('.hud17').inert=false;
 if(observerMode&&!restoring&&people.length)running=true;
 render();
}
