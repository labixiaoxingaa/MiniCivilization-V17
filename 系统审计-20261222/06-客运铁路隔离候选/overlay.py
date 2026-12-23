"""Apply the isolated passenger-rail candidate to a TEMP or explicit review copy, not to the live game."""
from pathlib import Path
def materialize(root,dst):
 if Path(dst).resolve()==Path(root).resolve():raise ValueError('Use an isolated candidate folder, never overwrite the live project')
 dst.mkdir(exist_ok=True,parents=True)
 for f in root.iterdir():
  if f.is_file() and f.suffix.lower() in {'.js','.html','.css'}:(dst/f.name).write_bytes(f.read_bytes())
 (dst/'passengerRail211.js').write_bytes((Path(__file__).parent/'passengerRail211.js').read_bytes())
 def apply(f,edits):
  p=dst/f;raw=p.read_bytes();crlf=b'\r\n' in raw;s=raw.decode('utf-8').replace('\r\n','\n')
  for old,new in edits:
   if s.count(old)!=1:raise RuntimeError((f,old[:120],s.count(old)))
   s=s.replace(old,new)
  p.write_bytes((s.replace('\n','\r\n') if crlf else s).encode('utf-8'))
 apply('index.html',[('registerFacilities16(buildingTypes);',"buildingTypes.passengerStop211={name:'铁路客运站台',cost:4,w:1,h:1,unlock:'rail'};\nregisterFacilities16(buildingTypes);")])
 apply('publicTransit10.js',[
 ("function v10TransitWant143(t,l,records){","function v10TransitWant143(t,l,records,survey211=null){"),
 ("const fwd=v10TransitPath(u,v,l.mode),back=v10TransitPath(v,u,l.mode);","const fwd=survey211?.forward||v10TransitPath(u,v,l.mode),back=survey211?.back||v10TransitPath(v,u,l.mode);"),
 ("const rows=commuters28(t);","const rows=commuters28(t);\n const platforms=passengerPlatformOffer211(t,rows);if(platforms)return platforms;"),
 ("function v10TransitProjectValid(t,j){","function v10TransitProjectValid(t,j){\n if(j.line?.mode===PAX211.mode)return passengerPlatformValid211(t,j);"),
 ("const key=tileKey(p.x,p.y),stop=j.used<Math.ceil(j.labor/2)?j.line.a:j.line.b;","const isPlatform=j.line.mode===PAX211.mode;\n if(isPlatform&&(!p.alive||p.tribeId!==t.id||p.age<30||p.health<44||p.hunger||p.transit10||lineageInTransit(p)))return false;\n const key=tileKey(p.x,p.y),stop=isPlatform?j.line.builds[Math.floor(j.used/PAX211.labor)]?.stop:j.used<Math.ceil(j.labor/2)?j.line.a:j.line.b;"),
 ("const book=v10TransitBook(),l=j.line,id='pt'","if(j.line?.mode===PAX211.mode)return passengerPlatformFinish211(t,j);\n const book=v10TransitBook(),l=j.line,id='pt'")])
 apply('publicTransit10.js',[("  if(!line.dormant143&&v10Primary143(line)","""  if(line.mode==='train'&&(!railStation210(t,line.stops[0],true)||!railStation210(t,line.stops[1],true))){
   for(const rider of line.passengers.map(id=>registry.get(id)).filter(Boolean))v10DropPassenger(line,rider,false);
   line.dormant143=true;line.driver=null;line.dutyDay=-1;line.crew17=null;line.standby17=null;line.call17=false;line.waiting142={};
   line.status='实名客站失效，暂停列车并等待修复';trafficReleaseTrip(line);continue;
  }
  if(!line.dormant143&&v10Primary143(line)""")])
 apply('streets12.js',[
 ("function railStation210(t,k,passenger=false){","function railStation210(t,k,passenger=false){\n if(passenger){const registered=passengerStationRef211(t,k);if(registered)return registered;}"),
 ("const ends=railEnds210(t,offer.path,offer.from,offer.to,railRecent210(t));","const ends=offer.passenger211?passengerRailEnds211(t,offer,true):railEnds210(t,offer.path,offer.from,offer.to,railRecent210(t));"),
 ("const endpoints=railEnds210(t,c.path,c.from,c.to,railRecent210(t));","const endpoints=c.passenger211?passengerRailEnds211(t,c,false):railEnds210(t,c.path,c.from,c.to,railRecent210(t));"),
 ("const list=railDemands210(t),pending=","const list=[...railDemands210(t),...passengerRailOffers211(t)],pending="),
 ("+'；近期实签 '+offer.receipts.length+' 单。锁定整段实际材料与工薪，不是已铺或已发车。'","+(offer.passenger211?'；近期实名通勤记录 ':'；近期货物实签 ')+offer.receipts.length+' 条。锁定整段实际材料与工薪，不是已铺或已发车。'"),
 ("reason:'已核真实签收与合法双端，实际工地 '","reason:(j.cert210.passenger211?'已核实名通勤与双客站，实际工地 ':'已核真实签收与合法双端，实际工地 ')")])

 # Desktop server only serves registered JS names. Bundle the authored module in the existing transit asset.
 with (dst/'publicTransit10.js').open('ab') as supplied:supplied.write(b'\n'+(Path(__file__).parent/'passengerRail211.js').read_bytes()+b'\n')
