"""Overlay ONLY frozen G, verify precise hooks. No edits to G source or default game."""
def overlay(src,plugin):
 def one(a,b):
  nonlocal src
  a=a.encode('utf8');b=b.encode('utf8');assert src.count(a)==1,('mismatched G anchor',a[:80]);src=src.replace(a,b)
 one("const k=tileKey(c.x,c.y);for(const pl of Object.values(economy.fieldExpansion213?.plots||{}))","const k=tileKey(c.x,c.y);if(window.leaseAnnex216?.reserved(k,home.id))return false;for(const pl of Object.values(economy.fieldExpansion213?.plots||{}))")
 one("if(p.food+sharedGrain<4.000001)return false;", "const need=Math.max(0,4.01-p.food);if(need>0&&!(window.leaseAnnex216?leaseAnnex216.pantryCanIssue(p,h,need):p.food+sharedGrain>=4.000001))return false;")
 one("if(h.store-g<3*(people.filter(q=>q.alive&&q.home===h.id).length||1)&&g>0)return false;", "if(g>0&&!(window.leaseAnnex216?leaseAnnex216.pantryCanIssue(p,h,g):h.store-g>=3*(people.filter(q=>q.alive&&q.home===h.id).length||1)))return false;")
 one("if(Math.abs(c.x-home.x)+Math.abs(c.y-home.y)>5)return false;", "const remote=Math.abs(c.x-home.x)+Math.abs(c.y-home.y)>5;if(remote&&!window.leaseAnnex216?.countryRoad(t,home,c))return false;")
 one("return transportLocalReachable(home,c,7);","return remote?true:transportLocalReachable(home,c,7);")
 one("function own(p,h){return h?.owner===p.id&&p.home===h.id; }","function own(p,h,mode='work'){return h?.owner===p.id&&p.home===h.id||!!window.leaseAnnex216?.access(p,h,mode); }")
 one("if(!can(p)||!own(p,h))return false;const b=book()", "if(!can(p)||!own(p,h,method))return false;const b=book()")
 one("if(!own(p,h)||!t)return;","if(!t||(!own(p,h)&&!window.leaseAnnex216?.access(p,h,'pick')))return;")
 one("if(!x&&d>calendarEnd169(72)&&day%9===p.id%9)","if(!x&&d>calendarEnd169(72)&&day%9===p.id%9)")
 one("const home=buildings.find(b=>b.id===h.id);if(!home||(!(p.wood", "const amendment=p.id!==h.owner&&economy.landLeaseAnnex216?.agreements?.[h.id];const home=buildings.find(b=>b.id===h.id);if(amendment&&home){const c=cells[amendment.tile];return c&&space(t,c,null,home)?c:null;}if(!home||(!(p.wood")
 one("if(!home||!space(t,c,x,home)||x?.invalid)return false;","if(!home||!space(t,c,x,home)||x?.invalid)return false;if(p.id!==h.owner&&(!window.leaseAnnex216?.access(p,h,method)||tile!==economy.landLeaseAnnex216.agreements[h.id].tile))return false;")
 one("x.harvested=true;x.lastGross=gross;","x.harvested=true;x.lastGross=gross;window.leaseAnnex216?.after(p,h,x,gross);")
 one("if(d%10===0){const loss=(x.foodBin+x.taxBin)*.055;", "if(d%10===0){for(const id of Object.keys(x.rentBins216||{})){const n=x.rentBins216[id]*.055;x.rentBins216[id]-=n;b.audit.rentSpoilage=(b.audit.rentSpoilage||0)+n;flow11('spoil12',n);}const loss=(x.foodBin+x.taxBin)*.055;")
 assert src.count(b'</body>')==1 and b'</script' not in plugin.lower()
 return src.replace(b'</body>',b'<script>\n'+plugin+b'\n</script>\n</body>')

