"""Keep every still-available natural-ladder native world by simulation day. No deletions."""
import argparse,datetime,gzip,hashlib,json,os,shutil,time
from pathlib import Path
R=Path(__file__).resolve().parents[1];A=R/'系统审计-20261222'
def snap(p):
 with gzip.open(p,'rt',encoding='utf8') as f:z=json.load(f)
 w=z['world'];return w['day'],len(w['peopleIds']),w.get('W'),w.get('settings',{}).get('seed'),w['randomState']
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def one(home):
 dst=home/'逐期完整世界';dst.mkdir(exist_ok=True);m=dst/'存档时间线.json';history=json.loads(m.read_text(encoding='utf8')) if m.exists() else {'world':home.name,'checkpoints':[],'notes':'较早只轮换两份；未列明的旧日号仅有指标或专项快照，不宣称全部可精确续跑。新档按日留存，不覆盖。'}
 for p in (home/'上一世界.json.gz',home/'最近世界.json.gz'):
  if not p.is_file():continue
  sig=sha(p)
  if any(x['sha256']==sig for x in history['checkpoints']):continue
  # Link/copy the exact file first: the running engine may rotate the two names while we read them.
  temp=dst/('归档中-'+str(os.getpid())+'.gz')
  if temp.exists():return
  try:os.link(p,temp)
  except OSError:
   if shutil.disk_usage(home).free<max(1_500_000_000,p.stat().st_size*3):raise SystemExit('Insufficient space. Nothing removed; preserve current world.')
   shutil.copyfile(p,temp)
  signature=sha(temp);d,n,w,seed,rng=snap(temp)
  target=dst/('世界-D%07d-%s.json.gz'%(d,signature[:9]))
  if not target.exists():temp.replace(target)
  elif sha(target)==signature:temp.unlink()
  else:raise SystemExit('Conflicting immutable checkpoint: '+str(target))
  if not any(x['sha256']==signature for x in history['checkpoints']):history['checkpoints'].append({'day':d,'people':n,'width':w,'seed':seed,'rng':rng,'bytes':target.stat().st_size,'file':target.name,'sha256':signature,'archived':datetime.datetime.now().astimezone().isoformat(timespec='seconds')})
 history['checkpoints'].sort(key=lambda x:x['day']);q=dst/'时间线写入中.json';q.write_text(json.dumps(history,ensure_ascii=False,indent=2),encoding='utf8');q.replace(m);return [x['day'] for x in history['checkpoints']]
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--watch-seconds',type=int,default=0);args=a.parse_args()
 seen={}
 while True:
  active=False
  for home in (A/'万人自然阶梯').glob('*/'):
   if not (home/'当前进度.json').is_file():continue
   files=[p for p in (home/'最近世界.json.gz',home/'上一世界.json.gz') if p.exists()]
   stamp=tuple((p.stat().st_mtime_ns,p.stat().st_size) for p in files)
   if seen.get(home)!=stamp:
    print(home.name,one(home),flush=True);seen[home]=stamp
   active=active or (home/'运行中.lock').exists()
  if not (active and args.watch_seconds):break
  time.sleep(max(20,args.watch_seconds))

