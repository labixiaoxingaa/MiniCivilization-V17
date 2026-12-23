"""G/H compatible, only change two implementations. Never overwrite play entry."""
def apply(src):
 out=dict(src)
 def once(k,old,new):
  a=old.encode('utf8'); assert out[k].count(a)==1,(k,'upstream changed');out[k]=out[k].replace(a,new.encode('utf8'),1)
 once('agency12.js',"const h=lifeBook().houses[p.home],b=buildings.find(x=>x.id===p.home);if(!h||!b||p.age<12)return;",
     "const h=lifeBook().houses[p.home],b=buildingById182(p.home);if(!h||!b||p.age<12)return;")
 once('origins11.js',"const others=company.slice().sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,5);","""// Keep the existing encounter order at equal distance, and use the original metric.
  // We only need the first five: do not sort all candidates or recompute each distance.
  const others=[],scores=[];
  for(const member of company){const score=dist(member,p);let i=others.length;
   while(i>0&&scores[i-1]>score)i--;if(i>=5)continue;
   others.splice(i,0,member);scores.splice(i,0,score);
   if(others.length>5){others.pop();scores.pop();}
  }""")
 return out
