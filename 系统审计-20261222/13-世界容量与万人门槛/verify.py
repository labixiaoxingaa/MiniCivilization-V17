from pathlib import Path
import sys,random,tempfile,threading,json,hashlib,re
from urllib.parse import urlsplit
D=Path(__file__).resolve().parent;A=D.parent;R=A.parent;sys.path.insert(0,str(R/'tests'))
from diag_evolution import server,Quiet,sync_playwright
from overlay import apply
def main():
 m=json.loads((A/'候选G指纹.json').read_text('utf8'));raw={}
 for k,h in m['G'].items():
  p=A/'冻结G变更文件'/k;p=p if p.is_file() else R/k;raw[k]=p.read_bytes();assert hashlib.sha256(raw[k]).hexdigest()==h
 out={'source':m['bundle'],'checks':{},'stress':'Threshold and same-seed preservation only. No 10000-person natural run and no 20000-person load certification.'};states={}
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);ori=f'http://127.0.0.1:{http.server_port}/'
  for kind,d in [('G',raw),('regional',apply(raw))]:
   ctx=b.new_context();p=ctx.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)))
   def inline(m):return '<script'+m.group(1)+'>'+d[urlsplit(m.group(2)).path.lstrip('/')].decode('utf-8-sig').replace('</script','<\\/script')+'\n</script>'
   html,n=re.subn(r'<script([^<>]*?)\s+src="([^"]+)"\s*>\s*</script>',inline,d['index.html'].decode('utf-8-sig'));assert n==105;p.route(ori,lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));p.goto(ori,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000)
   if kind=='G':initial=p.evaluate("()=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('initial').value=80;$('worldSize').value=96;init();running=false;cancelPendingSave();return worldSnapshot()}")
   states[kind]=p.evaluate("w=>{running=false;valley3D?.enable(false);restoreWorld(w);running=false;while(day<30)step();cancelPendingSave();return worldSnapshot()}",initial)
   if kind=='regional':
    out['checks']=p.evaluate("""()=>{const q=[],ok=(v,s)=>{if(!v)throw Error(s);q.push(s)};ok(technicalLimit217()===10000,'default stays 10000');ok(roomForPopulation217(1,0,9999)&&!roomForPopulation217(1,0,10000),'legacy tight birth boundary');ok(roomForPopulation217(3,3,9994)&&!roomForPopulation217(3,3,9995),'registered inbound households counted exactly, before entry');$('regionalCapacity217').value='20000';ok(!optRegional217(),'standard/small map cannot be raised');$('worldSize').value=192;$('initial').value=120;init();running=false;cancelPendingSave();ok(people.length===120&&technicalLimit217()===20000,'large opt-in new game still has exactly 120 real founders');const w=worldSnapshot(),snap=[people.length,births,deaths,nextId,totals().treasury,random.state()];delete economy.regionalCapacity217;ok(technicalLimit217()===10000,'old giant worlds retain standard cap by default');ok(optRegional217(),'explicit opt-in allowed without migration');ok(JSON.stringify(snap)===JSON.stringify([people.length,births,deaths,nextId,totals().treasury,random.state()]),'changing guard does not create residents, cash or alter RNG');ok(roomForPopulation217(1,0,10000)&&roomForPopulation217(1,0,19999)&&!roomForPopulation217(1,0,20000),'extra headroom and precise hard maximum');ok(!roomForPopulation217(3,3,19995)&&roomForPopulation217(3,3,19994),'cannot overbook a second inbound household');ok(!roomForPopulation217(NaN)&&!roomForPopulation217(-1)&&!roomForPopulation217(1,-3),'invalid and negative reservations rejected');restoreWorld(w);running=false;cancelPendingSave();ok(technicalLimit217()===20000&&people.length===120,'native save snapshot retains opt-in without granting any population');const old=structuredClone(w);delete old.economy.regionalCapacity217;restoreWorld(old);running=false;cancelPendingSave();ok(technicalLimit217()===10000&&people.length===120,'legacy giant save without field retains old ceiling');return q}""")
   assert not err,err;ctx.close()
  b.close();http.shutdown()
 keys=[k for k in (states['G'].keys()|states['regional'].keys()) if states['G'].get(k)!=states['regional'].get(k)];assert not keys,keys;out['smallWorldNativeStateDiffKeys']=keys;out['regionBoundaryCases']=len(out['checks']);(D/'容量边界与无注入验收.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8');print('PASS',len(out['checks']),'same-seed state exact')
if __name__=='__main__':main()

