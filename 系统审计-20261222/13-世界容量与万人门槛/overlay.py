"""Guard-only regional size opt-in, no initial people/money/food/technology grants. Preserve frozen G."""
def apply(d):
 d=dict(d)
 def one(k,a,b):
  a=a.encode();b=b.encode();assert d[k].count(a)==1,(k,a[:90]);d[k]=d[k].replace(a,b)
 one('index.html','let W=96,H=64;const MAX_POP=10000;','''let W=96,H=64;const MAX_POP=10000;
function technicalLimit217(){return W===192&&typeof economy==="object"&&economy?.regionalCapacity217===20000?20000:MAX_POP;}
function roomForPopulation217(n,awaiting=0,actual=people.length){return Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(awaiting)&&awaiting>=0&&Number.isSafeInteger(actual)&&actual>=0&&actual+n+awaiting<=technicalLimit217();}
function optRegional217(){if(W!==192||!economy||document.getElementById("regionalCapacity217")?.value!=="20000")return false;if(economy.regionalCapacity217===20000)return true;economy.regionalCapacity217=20000;record("世界容量","巨型区域技术上限设为20000；没有增加或移动居民、粮、钱、住房或科技。");return true;}''')
 one('index.html','<label>地图尺寸<select id="worldSize">','<label>新世界容量保护<select id="regionalCapacity217"><option value="10000">标准 · 全球上限10000</option><option value="20000">巨型区域 · 全球上限20000（非增加人口）</option></select></label><button type="button" id="applyRegional217" onclick="optRegional217()">明确应用至当前巨型世界</button><label>地图尺寸<select id="worldSize">')
 one('index.html',"H=W*2/3;economy.map=$('landscape').value", "H=W*2/3;if(W===192&&$('regionalCapacity217')?.value==='20000')economy.regionalCapacity217=20000;economy.map=$('landscape').value")
 one('index.html','if(people.length>=MAX_POP)break;','if(!roomForPopulation217(1))break;')
 one('externalMigration27.js','people.length+(externalRoutes17(b).length+1)*EXTERNAL_SIZE27>MAX_POP','!roomForPopulation217(EXTERNAL_SIZE27,externalRoutes17(b).length*EXTERNAL_SIZE27)')
 one('externalMigration27.js','people.length+EXTERNAL_SIZE27>MAX_POP','!roomForPopulation217(EXTERNAL_SIZE27)')
 one('valleyLife.js','Math.min(MAX_POP,housing())','Math.min(technicalLimit217(),housing())')
 return d

