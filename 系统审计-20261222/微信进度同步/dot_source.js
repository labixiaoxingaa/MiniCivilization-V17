// 用于已授权的 functions.exec 工具会话；不在普通 Node 伪造连接器或用户凭据。
// 用法：将脚本定义载入受权工具调度器，await collectProgress(绝对队列脚本路径, 明确新授权的非编号消息ID数组)
async function collectProgress(queueScript, approvedExtraIds = [], since = '2026-12-22T15:58:20.234939+00:00'){
 const room='6b2a95aedb4883e8b090484f3ac85259',user='91fcc6857ff1911ca2e11fe5cae64663660e06f59bdc8f492470d5cdb6f0f61b~6b2a95b0110883eab8d239e69d422276';
 const approved=new Set(['Sentinel_342c6d4187748191b4aaf165ccdae7ad','Sentinel_330412404e548191a0cb38e53dc2e1ee','Sentinel_bab606784d648191ac7b831e76a706d2',...approvedExtraIds]);
 let first,seen=new Set(),rows=[],review=[],complete=false;
 for(let page=0;page<100;page++){
  let res=await tools.mcp__codex_apps__user_message_read_read_messages({room_id:room,...(first?{message_id:first}:{}),before:50});
  if(res.isError) throw Error('来源不可读；未推进');
  let data=JSON.parse(res.content[0].text),list=[...data.before,data.message].filter(Boolean);
  if(!list.length){if(data.partial)throw Error('来源不完整');complete=true;break}
  for(const m of list){
   if(seen.has(m.message_id))continue;seen.add(m.message_id);
   if(Date.parse(m.sent_at)<=Date.parse(since)||m.author!=='aeon'||m.author_id!==user||m.channel!=='chatgpt'||m.deleted_at||m.message_metadata?.elicitation_delivery)continue;
   const t=m.content?.text;if(!t)continue;if(/^(?:第\s*\d+\s*次进展[：:]|更正第\s*\d+\s*次进展)/.test(t)||approved.has(m.message_id)) rows.push({id:m.message_id,sent:m.sent_at,text:t});
   else review.push({id:m.message_id,sent:m.sent_at}); // 不明消息仅列ID，不进入微信发送队列；先核对是否项目进展。
  }
  let earliest=list[0];if(Date.parse(earliest.sent_at)<=Date.parse(since)||!data.partial){complete=true;break}
  if(earliest.message_id===first)throw Error('来源未推进；请重新核对水位');
  first=earliest.message_id;
 }
 if(!complete)throw Error('超过页数安全上限；未推进');
 rows.sort((a,b)=>Date.parse(a.sent)-Date.parse(b.sent));
 // ASCII only: user text is not shell source; never interpolate raw content into a command.
 const enc=encodeURIComponent(JSON.stringify(rows)).replace(/%([0-9a-f]{2})/gi,(_,x)=>String.fromCharCode(parseInt(x,16)));
 const b64chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let ascii='';
 for(let n=0;n<enc.length;n+=3){const v=enc.charCodeAt(n)<<16|((enc.charCodeAt(n+1)||0)<<8)|(enc.charCodeAt(n+2)||0);ascii+=b64chars[v>>18&63]+b64chars[v>>12&63]+(n+1<enc.length?b64chars[v>>6&63]:'=')+(n+2<enc.length?b64chars[v&63]:'=');}
 if(!queueScript||!queueScript.endsWith('sync_queue.py'))throw Error('missing local queue path');
 const path="'"+queueScript.replaceAll("'","''")+"'";
 if(rows.length){const r=await tools.exec_command({cmd:"'"+ascii+"' | python "+path+" enqueue64",sandbox_permissions:"require_escalated",justification:"允许将此项目已授权的进展原文去重入队吗？"});if(r.exit_code!==0)throw Error('入队失败；不更新水位');}
 return {enqueuedOrKnown:rows.length,review};
}