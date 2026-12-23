from pathlib import Path
import sys,json,gzip,hashlib,tempfile,threading,argparse
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;ROOT=next(p for p in D.parents if (p/'server.py').exists());sys.path[:0]=[str(ROOT),str(ROOT/'tests')];import server
from build_candidate_h183 import buildH
src,manifest=buildH();assert manifest['bundle']=='a34efa04dc0936308e314f6399492d00c5485e166dc75d4c6f9c1d7833259ccc'
ap=argparse.ArgumentParser();ap.add_argument('--days',type=int,default=36);ap.add_argument('--select',choices=['frozen','mature','G','D'],default='mature');ap.add_argument('--capacity',action='store_true');args=ap.parse_args()
base=ROOT/'系统审计-20261222'/'万人自然阶梯';Dfile=lambda n:next(base.rglob('*%04d*.gz'%n))
files={'frozen':[Dfile(1830),Dfile(2190)],'mature':[next(base.glob('G-*/最近世界.json.gz')),next(base.glob('D-*/最近世界.json.gz'))],'G':[next(base.glob('G-*/最近世界.json.gz'))],'D':[next(base.glob('D-*/最近世界.json.gz'))]}[args.select]
class Quiet(server.Handler):
 def log_message(self,*a):pass
out={'scope':'只读完整H的原生客运与工资。在同一人在两个不同辖区的真实居住地/工作地点、近期确从家出现、真实付薪现场、实际买票/到站间明示区分。户籍不同不等于跨城乘车；未来工地不同于既有车站。','bundle':manifest['bundle'],'runs':[]}
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',headless=True)
 for file in files:
  raw=file.read_bytes()
  if args.select=='G' or args.capacity and file.name=='最近世界.json.gz':
   expected='75123a4f5be4710a90ecf13ff240251441aa27d6729e517a7e5ee15a4d002cc6'
   if file.parent.name.startswith('D-'):expected='ca1da70733798ea3e2f4bcd1fd1e0126a18210d30453ac43f9daa985f5d16941'
   if hashlib.sha256(raw).hexdigest()!=expected:
    alt=file.parent/'上一世界.json.gz';other=alt.read_bytes();assert hashlib.sha256(other).hexdigest()==expected,'原G3270已滚走；不要冒用新快照';file,raw=alt,other
  world=json.loads(gzip.decompress(raw))['world'];payload=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode();del world
  ctx=b.new_context();p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def hook(r):
   k=urlparse(r.request.url).path.lstrip('/') or 'index.html'
   if k=='qa-world.json':r.fulfill(body=payload,content_type='application/json');return
   if k in src:r.fulfill(body=src[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8');return
   r.continue_()
  p.route('**/*',hook);p.goto('http://127.0.0.1:%d/'%http.server_port);p.wait_for_function('!restoring');p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await (await fetch('/qa-world.json')).json());running=false;cancelPendingSave();}")
  p.add_script_tag(content=(D/'passenger_readonly217.js').read_text('utf8'));start=p.evaluate('day');res={'profile':file.parent.name,'source':str(file.relative_to(ROOT)),'sha256':hashlib.sha256(raw).hexdigest(),'origin':start,'snaps':[],'errors':errors}
  out['runs'].append(res)
  for dt in sorted(set([0,*range(6,args.days+1,6),args.days])):
   if dt:p.evaluate('n=>{while(day<n&&people.length)step();cancelPendingSave();}',start+dt)
   snap=p.evaluate('paxSample217()');res['snaps'].append(snap);res['events']=p.evaluate('({board:paxEvidence217.board,done:paxEvidence217.done,cross:paxEvidence217.cross})');(D/('自然客运-'+args.select+'.json')).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),'utf8') if args.select!='G' and not args.capacity else None
   print(snap['day'],len(snap['cases']),sum(t['activeEnoughOffers'] for t in snap['ts']),len(res['events']['board']),len(res['events']['done']),len(res['events']['cross']),flush=True)
  if args.capacity:
   dest=D/'司机与运营预算.json';db=json.loads(dest.read_text('utf8')) if dest.exists() else {'bundle':manifest['bundle'],'rows':{}}
   s=res['snaps'][0];db['rows'][str(s['day'])]={'day':s['day'],'sha':res['sha256'],'town':[{'town':t['town'],'publicCash':t['publicCash'],'freeCash':t['FreeCash']} for t in s['ts']],'fitted':[r for r in s['cases'] if r.get('trainVal')]};dest.write_text(json.dumps(db,ensure_ascii=False,indent=2),'utf8')
  if args.select=='G':
   short={'bundle':manifest['bundle'],'source':res['source'],'sha256':res['sha256'],'start':start,'end':res['snaps'][-1]['day'],'sixDayFreight':[{'day':s['day'],'rail':s['railSize'],'towns':[x for x in s['freightReal'] if x['signed'] or x['loads'] or x['lastProposal']]} for s in res['snaps']],'passenger':{'boardings':len(res['events']['board']),'completed':sum(1 for e in res['events']['done'] if e['ok']),'passengerTrainTrips':sum(1 for e in res['events']['done'] if e['ok'] and e['mode']=='train'),'strongestMunicipalFinanceSurvey':max(t['activeEnoughOffers'] for s in res['snaps'] for t in s['ts'])}}
   (D/'第二成熟世界-货铁与客铁.json').write_text(json.dumps(short,ensure_ascii=False,indent=2),'utf8')
  assert not errors,errors;ctx.close()
 b.close();http.shutdown()
