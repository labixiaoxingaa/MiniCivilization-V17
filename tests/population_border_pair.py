"""Open vs. paused external migration: same cold-start seed and frozen entry bundle.
Usage: python -B tests/population_border_pair.py --seed 2026 --days 600 --output tests/population_border_pair.json
The closed arm sets the game's border-policy flag before Day 1 (observer UI remains read-only).
This is a short policy control, not proof of multigenerational self-sufficiency.
"""
from pathlib import Path
import argparse, hashlib, json, tempfile, threading
from population_causal_audit import server, sync_playwright, Quiet, TRACK, root

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--days',type=int,default=600);ap.add_argument('--seed',type=int,default=2026);ap.add_argument('--output',type=Path);args=ap.parse_args()
 report={'seed':args.seed,'target':args.days,'initial':80,'arms':{}}
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  # Prevent a source edit during a comparison from changing the second arm.
  dst=Path(tmp)/'source';dst.mkdir();digest=hashlib.sha256()
  for f in sorted(root.iterdir()):
   if not f.is_file() or f.suffix.lower() not in {'.html','.css','.js'}:continue
   raw=f.read_bytes();(dst/f.name).write_bytes(raw)
   digest.update(f.name.encode()+b'\0'+hashlib.sha256(raw).digest())
  report['sourceSHA256']=digest.hexdigest();server.ROOT=dst;server.OBSERVATION_ROOT=Path(tmp)/'logs'
  threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
  for closed in [False,True]:
   context=browser.new_context();page=context.new_page();errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_timeout(700)
   start=page.evaluate("""([seed,closed])=>{running=false;valley3D?.enable(false);cancelPendingSave();$('seed').value=seed;$('initial').value=80;$('worldSize').value='96';init();running=false;if(closed)lifeBook().closed=true;cancelPendingSave();return {pop:people.length,closed:!!lifeBook().closed};}""",[args.seed,closed])
   assert start=={'pop':80,'closed':closed},start
   page.evaluate(TRACK);snaps=[]
   for target in sorted({0, min(250,args.days),min(500,args.days),args.days}):
    while page.evaluate('day')<target and page.evaluate('people.length'):
     page.evaluate('end=>{for(let i=0;i<25&&day<end&&people.length;i++)step();cancelPendingSave();}', target)
    s=page.evaluate('window.__populationEvidence()');snaps.append(s)
    assert s['population']==80+s['births']-s['deaths']+s['immigrants'] and s['births']==s['locallyRegistered'],s
    if closed: assert s['immigrants']==0,s
    print(('closed' if closed else 'open'),*[s[k] for k in ('day','population','births','deaths','immigrants')],flush=True)
   assert not errors,errors
   report['arms']['closed' if closed else 'open']={'snaps':snaps,'errors':errors};context.close()
  browser.close();http.shutdown()
 if args.output:args.output.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':main()
