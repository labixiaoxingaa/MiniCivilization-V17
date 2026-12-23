// Paste definitions into an already authorized cua_repl. Normal Node has no cua authority.
// No default coordinates: supply controls from the most recent screenshot only.
globalThis.sync = {
 async inspect(app){await app.getAXStateAndScreenshot()},
 async draft(app,row,recipientReadOnScreen){
  if(recipientReadOnScreen!=='蜡笔小星'||row.status!=='inflight'||!row.id.startsWith('Sentinel_')||!row.text||!row.token)throw Error('未确认本人会话或未持有队列租约');
  await app.paste(row.text,{format:'text'});await app.getAXStateAndScreenshot()
 },
 async submit(app,row,recipientReadOnScreen,verifiedDraft,sendButton){
  if(recipientReadOnScreen!=='蜡笔小星'||row.text!==verifiedDraft||!Array.isArray(sendButton))throw Error('收件人或草稿核验不通过');
  await app.click(sendButton);await app.getAXStateAndScreenshot()
 }
};