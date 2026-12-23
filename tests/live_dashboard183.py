"""Embedded offline live state for the project research start page. Makes no simulation decisions."""
from pathlib import Path
import json,html,gzip
def render(a):
 d=a/'万人自然阶梯/G-s2026-w192-i120'
 if not (d/'当前进度.json').is_file():return ''
 try:
  x=json.loads((d/'当前进度.json').read_text('utf8'));rows=[]
  for l in (d/'自然经济指标.jsonl').read_text('utf8').splitlines():
   try:rows.append(json.loads(l))
   except ValueError:pass
  raw=json.loads(gzip.decompress((d/'最近世界.json.gz').read_bytes()))['world']
 except (ValueError,OSError,EOFError):return '<p>正在轮转研究存档，请重新生成导航。</p>'
 if not rows:return ''
 last=rows[-1];towns=x.get('financeByTown',[]);num=lambda n:f'{n:,.2f}'.rstrip('0').rstrip('.');escape=html.escape
 house=[b for b in raw['buildings'] if b.get('type')=='house'];tiers=[8,8,9,10,12,15,20,26]
 def size(b):
  n=tiers[b.get('stage',0)]
  apt=b.get('apartment142') or {};u=b.get('urban') or {}
  if apt.get('beds') in (24,32,48,64) and u.get('proposal')==apt.get('project'):return max(n,apt['beds'])
  for item,(need,wood,beds) in zip(b.get('roomDone26',[]),[(3,3,2),(4,5,2),(5,7,4),(6,9,5)]):
   if item and item.get('done')==need and item.get('delivered')==wood:n+=beds
  return n
 ids={j['id'] for j in house};active=set(raw['peopleIds']);rg=raw['registry'];rg=[v[1] for v in rg] if rg and type(rg[0]) is list else rg;occ=[p for p in rg if p.get('alive') and p['id'] in active and p.get('home') in ids]
 rect=lambda title,val,detail:f'<article><small>{title}</small><strong>{val}</strong><span>{detail}</span></article>'
 stats=''.join([rect('同世界登记人口',str(x['pop']),f"由120人开始，生{x['births']}、死{x['deaths']}、迁{x['newcomers']}"),rect('最大同一主权',str(x.get('largestSovereign','未测')),'不能把全世界各国的人数相加'),rect('最大连续实住建成片',str(x.get('largestBuilt','未测')),f"实名跨中心覆盖达标的最大都会{x.get('largestProvenMetro',0)}"),rect('连续全球≥500',str(x['milestones'].get('world:world:500',0))+'天','500/1000/10000各档还需逐实体全年'),rect('可居住床位 · D'+str(raw['day']),str(sum(map(size,house))),f"{len(house)}栋实房，{len(occ)}人居住；空床不等于整户可出租")])
 data=[];c0='#137352';c1='#2169a8';c2='#b06122'
 for r in rows:
  z=r.get('development',{});data.append((r['day'],r['population'],z.get('largestSovereign') or 0,z.get('largestBuilt') or 0))
 data.append((x['day'],x['pop'],x.get('largestSovereign') or 0,x.get('largestBuilt') or 0));data.sort();xmin=0;xmax=max(r[0] for r in data);ymax=max(600,((max(r[1] for r in data)+99)//100)*100)
 xx=lambda v:45+670*v/max(1,xmax);yy=lambda v:170-(143*v/ymax)
 plot='<svg role="img" aria-label="G荒地开局至今：全球人口、最大主权人口、最大连续建成区实住人口" viewBox="0 0 740 196" style="max-width:100%;width:750px;height:auto">'
 for y in (0,250,500,ymax):
  plot+=f'<path d="M45,{yy(y):.1f} h670" stroke="#d8dfd9"/><text x="39" y="{yy(y)+4:.1f}" text-anchor="end" font-size="11">{y}</text>'
 for col,color in ((1,c0),(2,c1),(3,c2)):
  points=' '.join(f'{xx(r[0]):.2f},{yy(r[col]):.2f}' for r in data if r[col]>0);plot+=f'<polyline points="{points}" fill="none" stroke="{color}" stroke-width="3.3" stroke-linejoin="round"/>'
 plot+=f'<text x="45" y="189" font-size="12">第0天</text><text x="714" y="189" text-anchor="end" font-size="12">第{xmax}天</text></svg>'
 def tab(c,values):return '<table><tr>'+''.join('<th>'+escape(str(y))+'</th>' for y in c)+'</tr>'+''.join('<tr>'+''.join('<td>'+escape(str(y))+'</td>' for y in row)+'</tr>' for row in values)+'</table>'
 fin=tab(['地方主体','居民','期初→期末现金','财政保留线','近30日个税＋企业税'],[(f"{v['town']}号",v['residents'],num(v['cashStart'])+' → '+num(v['cashClose']),num(v['floor']),num(v['taxPersonal30'])+' ＋ '+num(v['taxFirm30'])) for v in sorted(towns,key=lambda t:-t['residents'])])
 sector={'food':'粮食企业','wood':'木材企业','tools':'工具企业'};products=tab(['行业','实存企业','存货实物','企业现金','账上当日利润'],[(sector.get(k,k),t['count'],num(t['stock']),num(t['money']),num(t['profit'])) for k,t in last['industry'].items()]);gm=last['grain']
 return f'''<style>.evdash .cards{{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px}}.evdash article{{background:#f2f6f3;padding:10px 12px;border-radius:7px}}.evdash article strong,.evdash article span{{display:block}}.evdash article strong{{font:700 25px/1.55 system-ui}}.evdash article span,.evdash small{{font-size:12px}}.evdash table{{border-collapse:collapse;min-width:85%;font-variant-numeric:tabular-nums}}.evdash td,.evdash th{{text-align:left;border-bottom:1px solid #e0e6df;padding:3px 7px}}.evdash .sc{{overflow-x:auto}}.evdash summary{{cursor:pointer;font-weight:600}}</style><section class="evdash"><h2>当前自然文明：世界、国家与城市不是同一个人数</h2><p>冻结推荐G · 种子2026 · 192×128 · 120人荒地开局 · 无人工注入 · 第{x['day']}日</p><div class="cards">{stats}</div><p style="margin-bottom:0"><b style="color:{c0}">● 世界居民</b>　<b style="color:{c1}">● 最大同国</b>　<b style="color:{c2}">● 最大连续城区</b></p>{plot}
 <details open><summary>为什么有税却不一定有钱？按主体看现金（第{x['day']}日）</summary><div class="sc">{fin}</div><small>税是30日流量，期末钱是余额；还需扣实际工资、采购、救济、施工等。一个国有盈余不能弥补另一个国的赤字。</small></details>
 <details><summary>真实粮食和企业（第{last['day']}日独立经济快照）</summary><div class="sc">{products}</div><p>居民身上粮 {num(gm['householdGrain'])}；家仓 {num(gm['pantryGrain'])}；粮商库存 {num(gm['sellerGrain'])}；当日饥饿 {gm['hungryToday']}。粮仓、企业、工资、税各是不同的账，不能把库存全算成可吃到的口粮。普通农具累计增粮 {num(last['agTools'])}；直接向住户／企业供电 {num(last['power'])}，不等于工业工班用电。</p></details>
 <p><b>跨版本对照：</b>G保留为推荐。H另从两个真实成熟世界验证货运铁路：同源120天23趟128粮；第二世界96天5趟14粮。两组是真实国内入库，不是销售额或客运。真人通勤、多中心扩张、单国万人尚未证实。</p></section>'''
