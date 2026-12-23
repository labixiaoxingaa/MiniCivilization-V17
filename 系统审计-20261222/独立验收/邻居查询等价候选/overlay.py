"""Only change lookups/enumeration. Same 8-tile bins, day granularity and member order."""
def apply(src):
 out=dict(src)
 def once(k,old,new):
  a=old.encode('utf8');assert out[k].count(a)==1,(k,old);out[k]=out[k].replace(a,new.encode('utf8'))
 once('evolution14.js',"function bucket14(x,y){return (x>>3)+':'+(y>>3);}", """function binKey217(i,j){return i>=-32768&&i<=32767&&j>=-32768&&j<=32767?(i<<16)|(j&65535):i+':'+j;}
function bucket14(x,y){return binKey217(x>>3,y>>3);}
function visitNeighbors217(p,r,visit){
 if(spatial14?.world!==economy){for(const q of people)visit(q);return;}
 for(let i=(p.x-r)>>3;i<=((p.x+r)>>3);i++)for(let j=(p.y-r)>>3;j<=((p.y+r)>>3);j++){
  const bin=spatial14.grid.get(binKey217(i,j));if(bin)for(const q of bin)visit(q);
 }
}
function nearTurn217(p){const out=[];
 visitNeighbors217(p,6,q=>{if(q!==p&&q.alive&&q.hunger<4&&(q.x-p.x)**2+(q.y-p.y)**2<=36)out.push(q);});
 return out;
}""")
 once('evolution14.js',"spatial14.grid.get(i+':'+j)","spatial14.grid.get(binKey217(i,j))")
 once('index.html',"const near=neighbors14(p,6).filter(q=>q!==p&&q.alive&&q.hunger<4&&(q.x-p.x)**2+(q.y-p.y)**2<=36),family=","const near=nearTurn217(p),family=")
 once('index.html',"for(const q of neighbors14(p,radius))consider(q);","visitNeighbors217(p,radius,consider);")
 return out
