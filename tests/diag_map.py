# -*- coding: utf-8 -*-
from pathlib import Path
import sys, threading, tempfile, json
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*a): pass
JS = r"""()=>{
 const out={W,H,riverColumns:[...riverColumns],towns:[],fords:[],waterways:typeof waterways==='function'?[...waterways()]:null};
 for(const t of tribes){out.towns.push({id:t.id,name:t.name,x:t.x,y:t.y,pop:livingMembers(t).length});}
 for(const c of cells){if(c.ford)out.fords.push([c.x,c.y]);}
 out.paths=[];
 for(const a of tribes)for(const b of tribes)if(a.id<b.id){
  const p=travelPath(tileKey(a.x,a.y),tileKey(b.x,b.y),1);
  const s=streetFreight(a,b)||[];
  out.paths.push({a:a.id,b:b.id,len:p.length,street:s.length,start:cellAt(a.x,a.y).water,end:cellAt(b.x,b.y).water});
 }
 // terrain map coarse: print row 48 chars
 let rows=[];
 for(let y=0;y<H;y+=4){let s='';for(let x=0;x<W;x+=2){const c=cellAt(x,y);s+=c.water?(c.ford?'F':'~'):c.bridge?'B':c.building?'#':groundHeight(x,y)>.45?'^':'.';}rows.push(s);}
 out.rows=rows;
 return out;
}"""
with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
    server.OBSERVATION_ROOT=Path(tmp)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
    pg=b.new_page()
    pg.goto('http://127.0.0.1:%d/'%http.server_port); pg.wait_for_timeout(800)
    pg.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
    pg.evaluate("()=>{$('seed').value=2027;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}")
    print(json.dumps(pg.evaluate(JS),ensure_ascii=False))
    b.close(); http.shutdown()
