"""Development H: original Win32/WebView2 desktop, separate stable origin and profile; --smoke is hidden/disposable."""
from pathlib import Path
import hashlib,json,shutil,sys,threading,time,tempfile,ctypes,os,ast
A=Path(__file__).resolve().parent;ROOT=A.parent;SMOKE='--smoke' in sys.argv
sys.path.insert(0,str(ROOT/'.desktop-runtime'));sys.path.insert(0,str(ROOT));sys.dont_write_bytecode=True
def main():
 import webview,server
 manifest=json.loads((A/'候选H指纹.json').read_text('utf8'));files=manifest['H'];overlay=A/'冻结H变更文件'
 with tempfile.TemporaryDirectory(prefix='minicivil-H-') as temp:
  base=Path(temp);web=base/'app';web.mkdir();assets=set(files)|{'metricsWorker16.js'}
  for node in ast.walk(ast.parse((ROOT/'server.py').read_text('utf8'))):
   if isinstance(node,ast.Constant) and isinstance(node.value,str) and node.value.startswith('/') and '/' not in node.value[1:] and node.value.endswith(('.js','.css','.html','.png','.jpg','.webp','.svg','.ico')):assets.add(node.value[1:])
  for k in assets:
   assert Path(k).name==k and '..' not in k,k
   f=next(x for x in [overlay/k,A/'冻结G变更文件'/k,ROOT/k] if x.is_file()) if any(x.is_file() for x in [overlay/k,A/'冻结G变更文件'/k,ROOT/k]) else ROOT/k
   if k in files:assert hashlib.sha256(f.read_bytes()).hexdigest()==files[k],k
   if f.is_file():shutil.copyfile(f,web/k)
  dest=(base/'smoke-data') if SMOKE else (A/'H独立游戏进度')
  dest.mkdir(exist_ok=True);server.ROOT=web;server.OBSERVATION_ROOT=dest/'观察记录'
  if hasattr(webview,'settings'):
   webview.settings['OPEN_EXTERNAL_LINKS_IN_BROWSER']=False;webview.settings['ALLOW_DOWNLOADS']=True
  with server.WorldServer(('127.0.0.1',0 if SMOKE else 49274),server.Handler) as svc:
   threading.Thread(target=svc.serve_forever,daemon=True).start()
   window=webview.create_window('微型文明 · 货运铁路H（独立进度）','http://127.0.0.1:'+str(svc.server_port)+'/',width=1400,height=900,min_size=(960,630),hidden=SMOKE)
   out={}
   def check():
    if not SMOKE:return
    try:
     for i in range(120):
      result=window.evaluate_js("""(()=>{if(typeof day!=='number'||typeof railProject216!=='object'||typeof fieldExtension213!=='object'||typeof industrialScale214!=='object'||typeof infraAfterPhase212!=='function'||typeof fieldWireOffer215!=='function'||typeof charterReport212!=='function'||typeof urbanSpatial213!=='function'||restoring)return null;running=false;step();cancelPendingSave();return {freight:typeof railProject216,title:document.title,day,pop:people.length,calendar:civilYearDays169(),grid:typeof fieldWireOffer215,industry:typeof industrialScale214,city:typeof urbanSpatial213,constitution:typeof charterReport212,farm:typeof fieldExtension213}})()""")
      if result:out.update(result);break
      time.sleep(.5)
    except Exception as e:out['error']=str(e)
    finally:window.destroy()
   window.events.loaded+=check
   try:webview.start(gui='edgechromium',private_mode=False,storage_path=str(dest/'WebView2'))
   finally:svc.shutdown()
   if SMOKE:
    assert out.get('day',-1)>=1 and out.get('calendar')==360 and 'V17.0.0' in out['title'],out
    out.update(profile='H',frozenBundle=manifest['bundle'],stableUserPort=49274,playerOriginalUntouched=True,smokeStorage='disposable');(A/'独立验收/H_原生桌面验收.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8');print(json.dumps(out,ensure_ascii=False))
if __name__=='__main__':
 try:main()
 except Exception as ex:
  if not SMOKE:ctypes.windll.user32.MessageBoxW(0,'无法打开货运铁路H：'+str(ex)+'。若49274端口已被使用，请先关闭已开的同版本窗口。','微型文明 · 货运铁路H',0x10)
  raise

