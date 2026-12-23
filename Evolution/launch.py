"""MiniCivilization I. Same Win32 host as G with isolated origin, WebView and observation files."""
from pathlib import Path
import ctypes, json, sys, tempfile, threading, time, webbrowser

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT/'.desktop-runtime'),str(ROOT)]
import server

PORT = 49275
EXTRA = {'/freightRailI.js','/kernelI.js','/productionI.js','/ledgerI.js','/accountsI.js','/accountsI.css'}

class Handler(server.Handler):
    def do_GET(self):
        if self.path not in EXTRA:
            return super().do_GET()
        if not self.safe_host():
            return self.send_json(403,{'error':'仅允许本机访问'})
        data = (server.ROOT/self.path[1:]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', ('text/css' if self.path.endswith('.css') else 'application/javascript')+'; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)

def main():
    smoke='--smoke' in sys.argv
    with tempfile.TemporaryDirectory(prefix='miniciv-i-',ignore_cleanup_errors=True) as tmp:
        data=Path(tmp) if smoke else HERE/'I独立游戏进度'
        data.mkdir(exist_ok=True)
        server.ROOT=HERE/'web'
        server.OBSERVATION_ROOT=data/'观察记录'
        with server.WorldServer(('127.0.0.1',0 if smoke else PORT),Handler) as svc:
            url=f'http://127.0.0.1:{svc.server_port}/'
            if '--browser' in sys.argv:
                print(url,'关闭本窗口可停止服务',flush=True)
                webbrowser.open(url)
                svc.serve_forever()
                return
            import webview
            threading.Thread(target=svc.serve_forever,daemon=True).start()
            if hasattr(webview,'settings'):
                webview.settings.update({'OPEN_EXTERNAL_LINKS_IN_BROWSER':False,'ALLOW_DOWNLOADS':True})
            window=webview.create_window('微型文明 · 演化研究 I',url,width=1440,height=920,min_size=(960,630),hidden=smoke)
            result={}
            def check():
                try:
                    for _ in range(100):
                        got=window.evaluate_js("""(()=>{
                          if(typeof WorldI==='undefined'||restoring||!economy.evolutionI)return null;
                          running=false;step();cancelPendingSave();document.getElementById('accountsButtonI').click();
                          return {day,phase:WorldI.state().phase,pop:people.length,open:document.getElementById('accountsI').open}
                        })()""")
                        if got:
                            result.update(got)
                            break
                        time.sleep(.4)
                finally:
                    window.destroy()
            if smoke: window.events.loaded+=check
            try:
                webview.start(gui='edgechromium',private_mode=False,storage_path=str(data/'WebView2'))
            finally:
                svc.shutdown()
            if smoke:
                time.sleep(1)  # WebView2 releases its profile after the window exits.
                assert result.get('open') and result['day']>=3 and result['phase']=='settled',result
                print(json.dumps(result))

if __name__=='__main__':
    try: main()
    except Exception as exc:
        if not sys.stdout:
            ctypes.windll.user32.MessageBoxW(0,f'无法启动 I 版。请检查是否已经打开 I 版。\n{exc}','微型文明 I',16)
        raise

