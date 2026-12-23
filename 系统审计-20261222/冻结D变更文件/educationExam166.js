'use strict';
// Structured, deterministic player-authored papers for local schools.
const EXAM_TITLES_166=Object.freeze(['中考','高考']);
const EXAM_TOPICS_166=Object.freeze({arithmetic:'整数运算',fractions:'分数加减',logic:'逻辑判断'});
function educationExamBank166(){
 const b=educationBook145();
 return b.custom166??={papers:{},serial:0};
}
function educationExamFinite166(x,lo,hi){
 return (typeof x==='number'||typeof x==='string'&&x.trim()!=='')&&Number.isInteger(+x)&&+x>=lo&&+x<=hi;
}
function educationExamClean166(q){
 if(!q||!Object.prototype.hasOwnProperty.call(EXAM_TOPICS_166,q.topic))throw Error('请选择已开设的课程');
 const topic=q.topic, op=q.op, title=String(q.title??'').trim();
 if(title.length>60)throw Error('题目标题最多60字');
 if(topic==='arithmetic'){
  if(!['+','-','×'].includes(op)||![q.a,q.b].every(x=>educationExamFinite166(x,-99,99)))throw Error('整数题：输入 -99 到 99 的整数，并选择加、减或乘');
  return {topic,op,title,a:+q.a,b:+q.b};
 }
 if(topic==='fractions'){
  if(!['+','-'].includes(op)||![q.a,q.b].every(x=>educationExamFinite166(x,-20,20))||
    ![q.c,q.d].every(x=>educationExamFinite166(x,1,20)))throw Error('分数题：分子 -20 到 20，分母 1 到 20');
  return {topic,op,title,a:+q.a,b:+q.b,c:+q.c,d:+q.d};
 }
 if(!['且','或'].includes(op)||![q.a,q.b,q.c].every(x=>educationExamFinite166(x,-99,99)))throw Error('判断题：选择且或，并输入三个整数');
 return {topic,op,title,a:+q.a,b:+q.b,c:+q.c};
}
function educationExamProblem166(q){
 return q.topic==='arithmetic'?q.a+' '+q.op+' '+q.b+' = ?':
  q.topic==='fractions'?q.a+'/'+q.c+' '+q.op+' '+q.b+'/'+q.d+' = ?':
  '（'+q.a+' < '+q.b+'）'+q.op+'（'+q.b+' < '+q.c+'）是否成立？ A.成立 B.不成立';
}
function educationExamFraction166(n,d){
 let a=Math.abs(n),b=d;
 while(b){const t=a%b;a=b;b=t;}
 return [n/a,d/a];
}
function educationExamSolve166(q){
 if(q.topic==='arithmetic')return q.op==='+'?q.a+q.b:q.op==='-'?q.a-q.b:q.a*q.b;
 if(q.topic==='fractions')return educationExamFraction166(q.a*q.d+(q.op==='+'?1:-1)*q.b*q.c,q.c*q.d);
 const one=q.a<q.b,two=q.b<q.c;
 return (q.op==='且'?one&&two:one||two)?'A':'B';
}
function educationExamText166(v){
 return Array.isArray(v)?v[0]+'/'+v[1]:v==null?'未作答':String(v);
}
function educationExamPaper166(id,exam){
 return economy.education145?.custom166?.papers?.[+id]?.[exam]||null;
}
// Standard school papers are a fallback for formal classes only. They use the same
// deterministic grading rules and the pupil's actual subject attendance as custom papers.
function educationExamIsManual166(id){return economy.education145?.custom166?.manualByTown?.[id]===true;}
function educationExamStandard166(exam){
 if(!EXAM_TITLES_166.includes(exam))return null;
 const senior=exam==='高考';
 const raw=senior?[{topic:'arithmetic',op:'×',a:12,b:14},{topic:'fractions',op:'-',a:3,c:4,b:1,d:3},{topic:'logic',op:'或',a:3,b:1,c:2}]
  :[{topic:'arithmetic',op:'+',a:7,b:12},{topic:'fractions',op:'+',a:1,c:4,b:2,d:4},{topic:'logic',op:'且',a:1,b:2,c:3}];
 return {name:exam+'课程标准卷',exam,pass:senior?3:2,revision:senior?-2:-1,questions:raw.map(educationExamClean166)};
}
function educationExamPublish166(t,exam,title,pass,raw){
 if(!t?.knowledge?.includes('education')||!EXAM_TITLES_166.includes(exam))throw Error('该政体现阶段不能发布试卷');
 if(!Array.isArray(raw)||raw.length<1||raw.length>8)throw Error('请编写1到8道题');
 const cleaned=raw.map(educationExamClean166);
 if(!educationExamFinite166(pass,1,cleaned.length))throw Error('及格题数须介于1和总题数');
 const name=String(title??'').trim();
 if(!name||name.length>50)throw Error('请填写1到50字的试卷标题');
 const b=educationExamBank166(), papers=b.papers[t.id]??={};
 const paper={name,exam,pass:+pass,questions:cleaned,day,revision:++b.serial};
 papers[exam]=paper;
 return paper;
}
function educationExamGrade166(p,t,s,site,exam){
 const paper=educationExamPaper166(t?.id,exam)||(s?.class166!=null&&!educationExamIsManual166(t?.id)?educationExamStandard166(exam):null);
 if(!paper)return null;
 // The current lesson record is the only mastery source. Exam grading never
 // consumes the world's RNG, discovers technology, or writes a credential.
 const responses=paper.questions.map((q,i)=>{
  const mastery=Math.max(0,Math.min(50,Number(s?.mastery166?.[q.topic])||0));
  const expected=educationExamSolve166(q);
  // With one lesson, a student may confuse signs/operators. A second in-person
  // lesson consolidates basic skills; multi-digit multiplication/fractions ask for more.
  const required=q.topic==='arithmetic'&&q.op==='×'&&Math.abs(q.a)>9&&Math.abs(q.b)>9||
   q.topic==='fractions'&&q.c!==q.d?3:2;
  const salt=((Math.imul(+p.id||0,73)+Math.imul(paper.revision,37)+i*19)>>>0)%4;
  let answer=null;
  if(mastery>=required||mastery>0&&salt<mastery)answer=expected;
  else if(mastery>0){
   if(q.topic==='logic')answer=expected==='A'?'B':'A';
   else if(q.topic==='arithmetic')answer=q.op==='×'?q.a+q.b:q.op==='-'?q.a+q.b:q.a-q.b;
   else answer=educationExamFraction166(q.a+(q.op==='+'?1:-1)*q.b,q.c+q.d);
   if(educationExamText166(answer)===educationExamText166(expected)){
    if(q.topic==='arithmetic')answer=expected+1;
    else if(q.topic==='fractions')answer=educationExamFraction166(expected[0]+1,expected[1]);
   }
  }
  const answered=educationExamText166(answer), key=educationExamText166(expected);
  return {topic:q.topic,question:(q.title?q.title+' · ':'')+educationExamProblem166(q),answer:answered,correct:answer!==null&&answered===key,mastery};
 });
 const score=responses.reduce((n,r)=>n+(r.correct?1:0),0);
 return {passed:score>=paper.pass,score,total:responses.length,required:paper.pass,responses,revision:paper.revision,paper:paper.name};
}
function educationExamPanel166(t){
 if(!Number.isSafeInteger(t?.id)||!t.knowledge?.includes('education'))return '';
 const count=EXAM_TITLES_166.filter(e=>educationExamPaper166(t.id,e)).length;
 return '<p><button type="button" onclick="educationExamOpen166('+t.id+')">出题与答卷</button> · 已发布 '+count+'/2 套自定义升学卷；未发布时'+(educationExamIsManual166(t.id)?'等待自定义卷':'固定班使用课程标准卷')+'。</p>';
}
function educationExamOpen166(id){
 const t=tribes.find(q=>q.id===+id);
 if(!t?.knowledge?.includes('education'))return false;
 document.getElementById('educationExam166')?.remove();
 const dialog=document.createElement('dialog');
 dialog.id='educationExam166';
 dialog.style.cssText='width:min(720px,92vw);max-height:85vh;padding:18px;overflow:auto;color:#e5eef6;background:#15242f;border:1px solid #627989;border-radius:8px;z-index:90';
 const node=(tag,text,parent=dialog)=>{
  const e=document.createElement(tag);if(text)e.textContent=text;parent.appendChild(e);return e;
 };
 const button=(label,fn,parent=dialog)=>{
  const e=node('button',label,parent);e.type='button';e.addEventListener('click',fn);return e;
 };
 const field=(label,el,parent)=>{
  const e=node('label',label,parent);e.style.margin='4px';e.appendChild(el);return el;
 };
 const input=(type,value,limit)=>{
  const e=document.createElement('input');e.type=type;e.value=value;
  if(limit)e.maxLength=limit; if(type==='number')e.style.width='75px';
  return e;
 };
 const select=options=>{
  const e=document.createElement('select');
  for(const [key,label] of options){const o=node('option',label,e);o.value=key;}
  return e;
 };
 node('h2',t.name+' · 出题与答卷');
 node('p','编写1–8题。居民只有到校参加考试才答卷；实际学过相关课程才能作答。数字与运算符决定题目和标准答案。');
 const strict=input('checkbox','');strict.checked=educationExamIsManual166(t.id);
 field('仅用自定义卷（开启后固定班没有试卷不升学） ',strict);
 strict.addEventListener('change',()=>{const bank=educationExamBank166();(bank.manualByTown??={})[t.id]=strict.checked;if(typeof saveWorld==='function')saveWorld(false,true);});
 const head=node('div');
 const exam=field('考试 ',select(EXAM_TITLES_166.map(e=>[e,e])),head);
 const title=field('卷名 ',input('text','',50),head);
 const pass=field('及格题数 ',input('number',1),head);
 const list=node('div'), foot=node('p'), msg=node('p'), records=node('div');
 let rows=[];
 function add(q={topic:'arithmetic',op:'+',a:7,b:12,c:2,d:3,title:''}){
  if(rows.length>=8){msg.textContent='最多8题';return;}
  const row=node('fieldset','',list);node('legend','题目',row);
  const topic=field('课程 ',select(Object.entries(EXAM_TOPICS_166)),row);topic.value=q.topic;
  const heading=field('题目标题（可空） ',input('text',q.title||'',60),row);
  const first=field('A ',input('number',q.a),row);
  const second=field('B ',input('number',q.b),row);
  const third=field('C ',input('number',q.c??2),row);
  const fourth=field('D ',input('number',q.d??3),row);
  const operators=field('运算 ',select([]),row), preview=node('p','',row);
  const values=()=>({topic:topic.value,op:operators.value,title:heading.value,a:first.value,b:second.value,c:third.value,d:fourth.value});
  function display(){try{preview.textContent=educationExamProblem166(educationExamClean166(values()));}catch(e){preview.textContent=e.message;}}
  function switchTopic(op){
   const k=topic.value, ops=k==='logic'?['且','或']:k==='fractions'?['+','-']:['+','-','×'];
   operators.replaceChildren();for(const o of ops){const x=node('option',o,operators);x.value=o;}
   operators.value=ops.includes(op)?op:ops[0];
   third.parentElement.hidden=k==='arithmetic';fourth.parentElement.hidden=k!=='fractions';
   display();
  }
  topic.addEventListener('change',()=>switchTopic(''));
  for(const f of [first,second,third,fourth,operators])f.addEventListener('input',display);
  const record={row,values};rows.push(record);
  button('删除此题',()=>{row.remove();rows=rows.filter(r=>r!==record);},row);
  switchTopic(q.op);
 }
 function listRecords(){
  records.replaceChildren();
  node('h3','近期真实答卷',records);
  const pupils=educationBook145().pupils||{};
  const sat=Object.entries(pupils).flatMap(([pid,s])=>{
   const a=s.exams?.[exam.value]?.paper166;
   return a?.town===t.id&&Array.isArray(a.responses)?[{pid,...a}]:[];
  }).sort((a,b)=>b.day-a.day).slice(0,12);
  if(!sat.length){node('p','此政体尚无实考答卷。',records);return;}
  for(const a of sat){
   const d=node('details','',records);
   const who=registry.get(+a.pid)?.name||('居民 #'+a.pid);
   node('summary','第 '+a.day+' 天 · '+who+' · '+a.score+'/'+a.total+' · '+(a.passed?'通过':'未通过'),d);
   const l=node('ol','',d);for(const r of a.responses)node('li',r.question+' ｜答：'+r.answer+' ｜'+(r.correct?'正确':'未得分'),l);
  }
 }
 function load(){
  rows=[];list.replaceChildren();msg.textContent='';
  const paper=educationExamPaper166(t.id,exam.value);
  title.value=paper?.name||exam.value+'自定义试卷';pass.value=paper?.pass||1;
  if(paper)for(const q of paper.questions)add(q);
  else add();
  listRecords();
 }
 exam.addEventListener('change',load);
 button('添加题目',()=>add(),foot);
 button('发布试卷',()=>{
  try{
   const p=educationExamPublish166(t,exam.value,title.value,pass.value,rows.map(r=>r.values()));
   if(typeof saveWorld==='function')saveWorld(false,true);
   msg.textContent='已发布第 '+p.revision+' 版。适用于之后到校应考的学生。';
  }catch(e){msg.textContent=e.message;}
 },foot);
 button('刷新答卷',listRecords,foot);
 button('关闭',()=>dialog.close(),foot);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.appendChild(dialog);
 load();
 dialog.showModal();
 return true;
}
