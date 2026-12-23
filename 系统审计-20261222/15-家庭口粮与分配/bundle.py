"""Compile one isolated research entry. All replacements must match frozen G once."""
from pathlib import Path
import hashlib,json
D=Path(__file__).resolve().parent
A=D.parent
R=A.parent
sha=lambda x:hashlib.sha256(x).hexdigest()
def sources():
    m=json.loads((A/'候选G指纹.json').read_text('utf8'))
    if sha(json.dumps(m['G'],sort_keys=True).encode())!=m['bundle'] or m['bundle']!='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520':
        raise ValueError('unexpected G profile')
    bs={}
    for k,v in m['G'].items():
        f=A/'冻结G变更文件'/k
        bs[k]=(f if f.is_file() else R/k).read_bytes()
        if sha(bs[k])!=v: raise ValueError(k)
    return bs,m
def overlay(data):
    def one(old,new):
        nonlocal data
        old=old.encode()
        if data.count(old)!=1: raise ValueError(old[:72])
        data=data.replace(old,new.encode())
    one('if(Math.abs(c.x-home.x)+Math.abs(c.y-home.y)>5)return false;',
        'const far=homestead218.remote(home,c);if(far&&!homestead218.road(t,home,c))return false;')
    one('return transportLocalReachable(home,c,7);','return far||transportLocalReachable(home,c,7);')
    one('if(p.food+sharedGrain<4.000001)return false;',
        'if(farmSowDay170("mixed")?p.food<4.01&&!homestead218.issue(p,h,4.01-p.food):p.food+sharedGrain<4.000001)return false;')
    one('if(h.store-g<3*(people.filter(q=>q.alive&&q.home===h.id).length||1)&&g>0)return false;',
        'if(g>0&&(farmSowDay170("mixed")?!homestead218.issue(p,h,g):h.store-g<3*residentsAtHome182(h.id).length))return false;')
    one('if(space(t,c,null,home))opts.push(c);}', 'if(c&&!homestead218.remote(home,c)&&space(t,c,null,home))opts.push(c);}'+
        'if(!opts.length&&!h.tenancy?.active)for(let y=Math.max(0,home.y-12);y<=Math.min(H-1,home.y+12);y++)for(let x=Math.max(0,home.x-12);x<=Math.min(W-1,home.x+12);x++){const c=cellAt(x,y);if(homestead218.remote(home,c)&&space(t,c,null,home))opts.push(c);}')
    one('if(!home||!space(t,c,x,home)||x?.invalid)return false;',
        'if(!home||!space(t,c,x,home)||x?.invalid||x&&x.tile!==tile)return false;'+
        'if((method==="prepare"||method==="clear")&&!x&&!homestead218.canStart(p,h,home,c))return false;')
    # A trip to the farm can span multiple days. G schedules a fresh decision
    # every nine days even if the worker already chose to leave yesterday.
    one('if(!x&&d>calendarEnd169(72)&&day%9===p.id%9)',
        'if(!x&&homestead218.season(h)&&(day%9===p.id%9||p.annexActionDay213===day-1||homestead218.atHome(p,h)))')
    one('if(x||p.annexKit213||d<=calendarEnd169(72)||!saturated(h)', 'if(x||p.annexKit213||!homestead218.season(h)||!saturated(h)')
    one('x.tile!==tile)||d<=calendarEnd169(72)||!saturated(h)', 'x.tile!==tile)||!homestead218.season(h)||!saturated(h)')
    one('(!x||!x.ready)&&d>calendarEnd169(72)', '(!x||!x.ready)&&homestead218.season(h)')
    one('if(!x.ready&&d>calendarEnd169(72)&&p.wood>=1', 'if(!x.ready&&homestead218.season(h)&&p.wood>=1')
    one('g=Math.max(0,4.01-p.food);','g=homestead218.provisions(p,h,home,c);')
    one("const q=candidate(p,h,t);if(q){method=", "const q=candidate(p,h,t);if(q&&homestead218.canStart(p,h,lineageDwelling(h.id),q)){method=")
    one("if(!can(p)||!own(p,h))return false;const b=book()", "if(!can(p)||!own(p,h)||p.strikeUntil>=day||h.tenancy?.active)return false;const b=book()")
    one("if(!own(p,h)||!t)return;", "if(!own(p,h)||!t||p.strikeUntil>=day||h.tenancy?.active)return;")
    one("if(method)ch.push({name:'副田·'+method,score,", 
        "if(method)ch.push({name:'副田·'+method,score:Math.max(score,method==='pick'||method==='tax'||method==='carryTax'?score:9.3),")
    one('if(g>0){h.store-=g;p.food+=g;}', 'if(g>0){h.store-=g;p.food+=g;}homestead218.pack(p,h,tile,g);')
    one('if(!can(p)||!own(p,h)||p.strikeUntil>=day||h.tenancy?.active)return false;', 'if(!can(p)||!own(p,h)||p.strikeUntil>=day||h.tenancy?.active||p.trip218&&p.trip218.tile!==tile)return false;')
    one('(!x.seedBin&&p.food<5)', '(!x.seedBin&&p.food<5&&!(p.trip218?.grain>=1&&p.food>=2*baselineFoodNeed(p)))')
    one('if(x.seedBin>=1)x.seedBin--;else p.food--;x.sown++;', 'if(x.seedBin>=1)x.seedBin--;else homestead218.seed(p);x.sown++;')
    one('(x.seedBin>0||p.food>=5)', '(x.seedBin>0||p.food>=5||p.trip218?.grain>=1&&p.food>=2*baselineFoodNeed(p))')
    one("score:Math.max(score,method==='pick'||method==='tax'||method==='carryTax'?score:9.3),",
        "fixedScore:!!p.trip218,score:p.trip218?13.5:Math.max(score,method==='pick'||method==='tax'||method==='carryTax'?score:9.3),")
    one('perform:()=>act(p,h,method,target)', 'perform:()=>{const result=act(p,h,method,target);if(p.trip218&&p.annexActionDay213===day)p.trip218.last=day;return result;}')
    js=(D/'annex218.js').read_text('utf8')
    if '</script' in js.lower():raise ValueError('script tag')
    one('</body>','<script>\n'+js+'\n</script>\n</body>')
    return data
def build():
    bs,m=sources()
    bs['index.html']=overlay(bs['index.html'])
    return bs,{'G':{k:sha(v) for k,v in bs.items()}}

