# coding: utf-8
import ctypes
import json
import os
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SMOKE = '--smoke' in sys.argv
PORT = 18871 if SMOKE else 18791
sys.path.insert(0, str(ROOT / '.desktop-runtime'))
sys.dont_write_bytecode = True
os.environ['TOWN_PORT'] = str(PORT)

def main():
    import webview
    import server
    if hasattr(webview, 'settings'):
        webview.settings['OPEN_EXTERNAL_LINKS_IN_BROWSER'] = False
        webview.settings['ALLOW_DOWNLOADS'] = True
    with server.WorldServer(('127.0.0.1', PORT), server.Handler) as http:
        threading.Thread(target=http.serve_forever, daemon=True).start()
        window = webview.create_window('微型文明 V17.0.0', 'http://127.0.0.1:%d/' % PORT,
                                       width=1400, height=900, min_size=(960, 630), hidden=SMOKE)
        def check_loaded():
            try:
                for _ in range(30):
                    test = window.evaluate_js("typeof day==='number'&&day>=0&&document.title.includes('V17.0.0')&&civilYearDays169()===360&&typeof fiscalBrief161==='function'&&typeof freightSpurSummary161==='function'&&typeof civilScienceStatus159==='function'?{day:day,title:document.title}:null")
                    if test:
                        test.update(pid=os.getpid(), port=PORT)
                        (ROOT / '.desktop-session.json').write_text(json.dumps(test,ensure_ascii=False), encoding='utf-8')
                        if SMOKE:
                            window.destroy()
                        return
                    time.sleep(.5)
                if SMOKE:
                    window.destroy()
            except Exception:
                if SMOKE:
                    window.destroy()
        window.events.loaded += check_loaded
        try:
            webview.start(gui='edgechromium', private_mode=False, storage_path=str(ROOT / ('.desktop-smoke-v17' if SMOKE else '.desktop-storage-v17')))
        finally:
            http.shutdown()

if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        if SMOKE:
            raise
        ctypes.windll.user32.MessageBoxW(0, '无法启动桌面窗口：'+str(exc), '微型文明 V17.0.0', 0x10)
        raise
