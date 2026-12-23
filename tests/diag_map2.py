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
 const near=[];
 for(let y=29;y<=35;y++){const row=[];for(let x=44;x<=52;x++){const c=cellAt(x,y);row.push({x,y,water:c.water,ford:c.ford,bridge:c.bridge,bld:c.building||0,road:roads.has(tileKey(x,y)),h:+groundHeight(x,y).toFixed(2),steep:groundHeight(x,y)>.45,walk:(c.walk12||0),visit:c.visit12||null});}near.push(row);}
 const gp=(x1,y1,x2,y2)=>{const p=travelPath(tileKey(x1,y1),tileKey(x2,y2),1);return p.length;};
 const tests={crossBank:gp(47,32,49,32),leftToFord:gp(41,34,47,32),rightToFord:gp(49,32,61,24),leftToRight:gp(41,34,61,24),upFromFord:gp(47,32,47,30)};
 // BFS ignoring steep to see geographic connectivity
 const q=[[47,32]],seen=new Set([tileKey(47,32)]);while(q.length){const [x,y]=q.shift();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const c=cellAt(nx,ny),k=tileKey(nx,ny);if(seen.has(k)||c.water||c.building)continue;seen.add(k);q.push([nx,ny]);}}
 const reach={towns:tribes.map(t=>({id:t.id,in:seen.has(tileKey(t.x,t.y))})),left:seen.has(tileKey(41,34)),right:seen.has(tileKey(61,24))};
 const edges47=walkingEdges[tileKey(47,32)]?.map(e=>e.key), edges48=walkingEdges[tileKey(48,32)]?.map(e=>e.key), edges49=walkingEdges[tileKey(49,32)]?.map(e=>e.key);
 return {near,tests,reach,edges47,edges48,edges49,fords:cells.filter(c=>c.ford).map(c=>[c.x,c.y])};
}"""
with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
    server.OBSERVATION_ROOT=Path(tmp)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
    pg=b.new_page()
    pg.goto('http://127.0.0.1:%d/'%http.server_port); pg.wait_for_timeout(800)
    pg.evaluate('running=false;valley3D?.enable(false);cancelPendingSave()')
    pg.evaluate("()=>{$('seed').value=2027;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}")
    print(json.dumps(pg.evaluate(JS),ensure_ascii=False,indent=1))
    b.close(); http.shutdown()
