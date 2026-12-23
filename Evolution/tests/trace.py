"""Read-only V8 function counts on isolated baseline copies. Script load does not earn R1."""
from baseline import *

def trace(profile):
    if profile=='I':
        key=digest(json.dumps({p.name:digest(p.read_bytes()) for p in (APP/'web').iterdir() if p.is_file()},sort_keys=True).encode())
    else:
        key,_=sources(profile)
    with browser_world(profile) as (b,url):
        p=open_page(b,url,60,coverage=True)
        result=p.session.send('Profiler.takePreciseCoverage')['result']
        hits={}
        for code in result:
            if not code['url'].startswith(url): continue
            name=code['url'][len(url):] or 'index.html'
            if name=='three.min.js': continue
            for f in code['functions']:
                n=f['functionName']
                count=f['ranges'][0]['count']
                if n and count:
                    m=hits.setdefault(name,{})
                    m[n]=m.get(n,0)+count
        run={'version':key,'seed':2026,'initial':80,'width':96,'days':60,'scope':'启动、重置与前60日，含界面，非业务成功次数',
             'snapshot':p.evaluate('()=>({day,pop:people.length,random:random.state(),births,deaths,trades})'),
             'calls':hits,'errors':p.errors}
        run['repeatProbe']=materials_probe(p)
        file=APP/'evidence'/f'{profile}-trace.json'
        file.parent.mkdir(exist_ok=True)
        file.write_text(json.dumps(run,ensure_ascii=False,separators=(',',':')),'utf8')
        print(profile,len(hits),run['snapshot'],run['repeatProbe']['afterRepeat'],flush=True)
if __name__=='__main__':
    for profile in 'GHI':
        trace(profile)
