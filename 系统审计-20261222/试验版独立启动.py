"""Isolated, local, temporary play session for a frozen audit profile.
Use --check for HTTP asset/fingerprint smoke only. Never opens the real save origin."""
import argparse, ast, hashlib, json, shutil, sys, tempfile, threading, urllib.request, webbrowser
from pathlib import Path
from urllib.parse import urlsplit
BASE=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(BASE));import server
AUD=Path(__file__).resolve().parent
def run():
 ap=argparse.ArgumentParser();ap.add_argument('--profile',choices=['C','D','E','F','safe'],default='C');ap.add_argument('--check',action='store_true');args=ap.parse_args()
 qa=AUD/'独立验收';meta=json.loads((qa/'候选C入口指纹.json').read_text(encoding='utf8'));names=set(meta['before'])
 overlay=qa/'冻结C变更文件' if args.profile=='C' else AUD/'保守默认变更文件'
 manifest=json.loads((AUD/'放行档案指纹.json').read_text(encoding='utf8'));valid='C' if args.profile=='C' else 'safe'
 extra={}
 if args.profile in ('D','E','F'):
  if args.profile=='D':
   full=json.loads((AUD/'120人灾年-隔离提前订粮试验.json').read_text(encoding='utf8'))['source_files']
  else:full=json.loads((AUD/('候选'+args.profile+'指纹.json')).read_text(encoding='utf8'))[args.profile]
  overlay=AUD/('冻结'+args.profile+'变更文件');valid=args.profile
  manifest={name:{valid:h} for name,h in full.items()}
 if False:
  cap=AUD/'设施修复候选'/'已验证清单.json'
  if not cap.is_file():raise SystemExit('Physical repair profile has not been verified. Nothing launched.')
  extra=json.loads(cap.read_text(encoding='utf8'))
 def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
 with tempfile.TemporaryDirectory(prefix='MiniCivilization-audit-') as tmp:
  tmp=Path(tmp);src=tmp/'app';src.mkdir()
  for block in ast.walk(ast.parse((BASE/'server.py').read_text(encoding='utf8'))):
   if not isinstance(block,ast.Constant) or not isinstance(block.value,str):continue
   path=block.value
   if path.startswith('/') and '/' not in path[1:] and path.endswith(('.html','.js','.css','.jpg','.jpeg','.png','.webp','.svg','.ico')):names.add(path[1:])
  names.add('index.html')
  for name in sorted(names):
   if name in ('Start.cmd','LaunchDesktop.pyw','server.py'):continue
   srcfile=BASE/name
   if (overlay/name).is_file():
    srcfile=overlay/name;assert sha(srcfile)==manifest[name][valid],name
   elif name in meta['before']:
    old=BASE/'_backup-before-causal-audit-20261222'/name
    if sha(srcfile)!=meta['before'][name] and old.is_file():srcfile=old
    assert sha(srcfile)==meta['before'][name],name
   if name in extra:
    o=extra[name];assert sha(srcfile)==o['base'], name;srcfile=AUD/'设施修复候选'/name;assert sha(srcfile)==o['after'],name
   if srcfile.is_file():shutil.copyfile(srcfile,src/name)
  server.ROOT=src;server.OBSERVATION_ROOT=tmp/'observations'
  with server.WorldServer(('127.0.0.1',0),server.Handler) as http:
   host=f'http://127.0.0.1:{http.server_port}/'
   if args.check:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    try:
     with urllib.request.urlopen(host,timeout=5) as resp:body=resp.read()
     assert hashlib.sha256(body).hexdigest()==sha(src/'index.html')
     import re
     scripts=re.findall(r'<script src="([^"]+)"',body.decode('utf8'));assert len(scripts)==105
     for f in scripts:
      with urllib.request.urlopen(host+f,timeout=5) as resp:assert resp.read()==(src/f).read_bytes(),f
     print('ok:',args.profile,'index +',len(scripts),'scripts; temporary origin, real saves untouched')
    finally:http.shutdown()
   else:
    print('独立试验局，不接入正常游戏进度或观察目录。关闭本窗口即停止。');print(host);webbrowser.open(host);http.serve_forever()
if __name__=='__main__':run()

