"""Regenerate the read-only source index to stdout. No game or test execution."""
from pathlib import Path
import hashlib,json,re
R=Path(__file__).resolve().parents[2]
A=R/'系统审计-20261222'
W=R/'Evolution/web'
E=R/'Evolution/evidence'
def original(p):
    q=R/'_backup/20261223-1507-i-freight/Evolution/web'/p.name
    return q if p.parent==W and q.is_file() else p
def read(p):return original(p).read_text('utf-8-sig')
def data(p):return json.loads(read(p))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
m=data(E/'I-map.json')
assert m['sourceHashes']=={k:sha(original(W/k)) for k in m["sourceHashes"]}
F=m['files']
html=read(W/'index.html')
scripts=re.findall(r'<script[^>]*?src="([^"]+)"',html)
assert set(F)==set(scripts)|{'index.html','metricsWorker16.js'}
out=['# I 模块清册和调用拓扑','','按运行入口编排。卡片与《审计》同名领域表联读，后者给出责任归属建议、现实依据、资源与反馈、未解决问题。源自已核对哈希的 Evolution/evidence/I-map.json。R1 限启动、重置和前 60 日出现的具名函数。仅列前三项。R0 表示此跟踪无命中，不推断不可达。入边、出边列为全部已解析直接调用的文件和静态位置数，不能推算业务次数。写入与周期列各举两项语法线索，不能据此判定唯一所有者。详细函数行号在原图 decl、calls、replace。','','|顺序与文件|领域|运行证据|写入线索|周期条件|','|---|---|---|---|---|']
def fmt(x):return str(x).replace('|','&#124;').replace('\n',' ') or '—'
def short(d):return fmt('、'.join(list(d)[:2]))
edges=[]
for k,v in F.items():
    num=scripts.index(k)+1 if k in scripts else '内联×7' if k=='index.html' else '异步'
    hit=sorted(v['hit'].items(),key=lambda t:-t[1])[:3]
    e='R1 '+' '.join(a+'×'+str(n) for a,n in hit) if hit else 'R0'
    out.append(f"|{num} [{k}](../../Evolution/web/{k})|{v['domain']}|{fmt(e)}|{short(v['writes'])}|{short(v['periods'])}|")
    def listing(key):return '、'.join(a+'×'+str(n) for a,n in v[key].items()) or '—'
    edges.append('|'+k+'|'+listing('in')+'|'+listing('out')+'|')
out+=['','## 静态文件邻接表','','对象方法、动态覆盖、Worker、回调不由本表保证。I 新接口的确定接点见下节。','','|模块|输入方向 · 谁调用它|输出方向 · 它调用谁|','|---|---|---|',*edges,'','## 关键方法与实际接点','','包含源码中显式的对象调用与 Worker 引用。','','|位置|方法|','|---|---|']
for k in F:
    if k=='three.min.js':continue
    for i,line in enumerate(read(W/k).splitlines(),1):
        calls=re.findall(r'\b(?:WorldI|LedgerI|ProductionI)\.\w+(?=\()|metricsWorker16\.js',line)
        if calls:out.append(f"|{k} L{i}|{', '.join(calls)}|")
out+=['','## 独立候选源码比对','','比较去除文件首尾空白后的整段文本。未整段命中不等于不存在功能相近的实现。','','|候选|I 命中|冻结 H 入口命中|','|---|---|---|']
for pat in ['06*/passengerRail211.js','07*/voluntaryAccession25.js','08*/charterUnion212.js','09*/fieldExtension213.js','09*/urbanFootprint213.js','设施*/民*/infraCivic211.js','设施*/民*/phase_service212.js','设施*/民*/*/field_grid215.js','高*/industrialScale214.js','设施*/民*/*/freight_rail216.js','11*/laborMobility214.js','12*/leaseAnnex216.js','14*/cellarBuy217.js','14*/wholeHouseLease217.js','14*/registeredLease218.js','15*/annex218.js','高*/equipmentAdvance216.js','高*/districtBranch217.js']:
    p=next(A.glob(pat));s=read(p).strip()
    match=', '.join(k for k in F if s in read(W/k)) or '—'
    out.append('|'+p.name+'|'+match+'|'+('是' if s in read(A/'冻结H变更文件/index.html') else '—')+'|')
print('\n'.join(out))
