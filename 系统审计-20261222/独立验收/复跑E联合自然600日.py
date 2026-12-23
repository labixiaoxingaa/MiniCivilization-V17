import pathlib,sys,tempfile,shutil,json,hashlib,datetime
root=pathlib.Path.cwd();au=root/'系统审计-20261222';qa=au/'独立验收'; pr=json.loads((au/'候选E指纹.json').read_text(encoding='utf8'))['E'];snap=pathlib.Path(tempfile.mkdtemp(prefix='MiniCivV17_QA_frozenE_'));sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
shutil.copy2(root/'metricsWorker16.js',snap/'metricsWorker16.js');print('worker sha256',sha(snap/'metricsWorker16.js'),flush=True)
for p in root.glob('*.css'):shutil.copy2(p,snap/p.name)
for k,v in pr.items():
 x=next((p for p in (au/'冻结E变更文件'/k,root/k) if p.is_file()and sha(p)==v),None);assert x,k;shutil.copy2(x,snap/k)
qa.joinpath('隔离E验收指纹.json').write_text(json.dumps({'E':pr,'frozen_at_utc':datetime.datetime.now(datetime.timezone.utc).isoformat()},ensure_ascii=False,indent=2),encoding='utf8')
sys.path.insert(0,'tests');import diag_evolution as d;d.server.ROOT=snap
d.INJECT='()=>{('+d.INJECT+')();window.__qaE={daily:0,firms:{},woodUsed:0,processCount:0,trace:{}};const dd=window.sampleCivilDay;window.sampleCivilDay=function(){const v=dd.apply(this,arguments),q=window.__qaE;q.daily++;for(const f of economy.firms){const r=q.firms[f.sector]??={firmDays:0,shifts:0,output:0,sales:0,producingFirmDays:0,inputsEnd:0};r.firmDays++;r.shifts+=f.shifts||0;r.output+=f.output||0;r.sales+=f.sales||0;r.producingFirmDays+=Number(f.output>0);r.inputsEnd+=f.inputs||0;}return v;};const fo=window.life148RecordFirmOutput;if(typeof fo===\'function\')window.life148RecordFirmOutput=function(f,t,n,used){const q=window.__qaE,r=fo.apply(this,arguments);q.woodUsed+=Number(used)||0;q.processCount+=Number(n>0);return r;};}'
d.SNAP='()=>{const o=('+d.SNAP+')(),u=window.__qaE,trans=economy.transit10||{},fd=civilFreightSummary();o.qaE={observedDays:u.daily,firmSectors:u.firms,processWoodUsed:u.woodUsed,positiveOutputCalls:u.processCount,homePreorder:lifeBook().seasonPreorder183||null,sector_wood:sumQA(\'wood\'),sector_tools:sumQA(\'tools\'),publicTransit:{boarded:trans.boarded||0,completed:trans.completed||0,failed:trans.failed||0,lines:Object.values(trans.lines||{}).map(l=>({town:l.town,mode:l.mode,boarded:l.boarded||0,completed:l.completed||0}))},rail:{tiles:railways.size,trips:fd.trainTrips||0,built:fd.trainsBuilt||0,freight:fd},power:o.utilities.powerDelivered,byTown:activeTribes().map(t=>({id:t.id,metro:t.modern16?.metro17?.month||null}))};return o;function sumQA(k){return economy.firms.filter(f=>f.sector===k).reduce((a,f)=>a+(f.stock||0),0)}}'
print('E verified files',len(pr),flush=True)
sys.argv=['diag','2026','600',str(qa/'E_2026_600复跑.json')];d.main()
from check_prerequisites import audit
print('all checks',audit(qa/'E_2026_600复跑.json')['snapshots'])
