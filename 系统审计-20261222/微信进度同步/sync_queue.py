"""Owner-only progress mirror queue. UTF-8 JSONL inbox; SQLite durable receipts. Python 3 stdlib."""
import sys,os,json,sqlite3,time,uuid,hashlib,argparse,base64
from pathlib import Path
from datetime import datetime,timezone
from contextlib import closing
BASE=Path(__file__).resolve().parent
DB=BASE/'进度队列.sqlite3'
INBOX=BASE/'批准的进展.jsonl'
TO='蜡笔小星'
def now():return datetime.now(timezone.utc).isoformat()
def emit(v):print(json.dumps(v,ensure_ascii=False),flush=True)
def digest(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
def enqueue(c,data):
 for m in data:
  i,s,t=m['id'],m['sent'],m['text']
  if not i.startswith('Sentinel_') or not t or datetime.fromisoformat(s)<=datetime.fromisoformat('2026-12-22T23:58:20+08:00'):raise ValueError('invalid source or cutoff')
  s=datetime.fromisoformat(s).astimezone(timezone.utc).isoformat()
  hit=c.execute('select sha,src from q where id=?',(i,)).fetchone()
  if hit and (hit[0]!=digest(t) or hit[1]!=s):raise ValueError('same ID changed: STOP')
  if not hit:c.execute('insert into q(id,src,body,sha,status) values (?,?,?,?,?)',(i,s,t,digest(t),'queued'))
def one(c,op,args):
 c.execute('begin immediate')
 try:
  if op in ('enqueue','enqueue64'):
   payload=json.load(sys.stdin) if op=='enqueue' else json.loads(base64.b64decode(sys.stdin.read().strip(),validate=True).decode('utf-8'));enqueue(c,payload);ret={'ok':True}
  elif op in ('next','claim','watch'):
   if op=='watch' and INBOX.exists():enqueue(c,(json.loads(x) for x in INBOX.read_text(encoding='utf-8-sig').splitlines() if x.strip()))
   r=c.execute("select id,src,body,sha,status,token from q where status<>'verified' order by src,id limit 1").fetchone()
   ret=None if r is None else dict(zip(('id','sent','text','sha','status','token'),r))
   if ret and op=='claim':
    if ret['status']!='queued':raise ValueError('STOP: oldest message unresolved, verify UI manually; never auto-resend')
    token=uuid.uuid4().hex;c.execute("update q set status='inflight',token=? where id=?",(token,ret['id']));ret.update(status='inflight',token=token)
  elif op in ('verify','hold'):
   i,k=args[:2];r=c.execute('select status,token,sha from q where id=?',(i,)).fetchone()
   if not r or r[0] not in ('inflight','hold') or r[1]!=k:raise ValueError('claim ID/token mismatch')
   if op=='verify' and (len(args)!=4 or args[2]!=TO or args[3]!=r[2]):raise ValueError('recipient or content digest mismatch')
   c.execute('update q set status=?,updated=? where id=?',('verified' if op=='verify' else 'hold',now(),i));ret={'id':i,'status':op,'time':now()}
  elif op=='status':ret=[dict(zip(('id','sent','status','updated','sha'),r)) for r in c.execute('select id,src,status,updated,sha from q order by src,id')]
  c.commit();return ret
 except BaseException:c.rollback();raise
def main():
 sys.stdout.reconfigure(encoding='utf-8');sys.stdin.reconfigure(encoding='utf-8-sig')
 op=sys.argv[1];args=sys.argv[2:]
 if op not in ('enqueue','enqueue64','next','claim','verify','hold','watch','status'):raise ValueError('unknown command')
 with closing(sqlite3.connect(DB,timeout=15)) as c:
  c.execute('create table if not exists q(id text primary key,src text not null,body text not null,sha text not null,status text not null,token text,updated text)')
  while True:
   result=one(c,op,args);emit(result)
   if op!='watch' or (result and result.get('status')!='queued'):break
   time.sleep(30)
if __name__=='__main__':main()
