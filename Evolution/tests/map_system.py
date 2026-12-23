"""Generate a conservative, navigable inventory from the same inputs as the real launchers."""
from baseline import *
from collections import defaultdict,Counter
sys.path.append(str(Path(tempfile.gettempdir())/'mcv17-ast-tools'))
import tree_sitter,tree_sitter_javascript
parser=tree_sitter.Parser(tree_sitter.Language(tree_sitter_javascript.language()))

# Responsibility, approximate main period, authoritative objects, economic feedback and open question
domains=[
('世界与空间','初始化 / 开日 / 居民时段 / 日结','世界日、地块、气候、聚落与随机状态','气象和可达性限制可采存量与迁居。需核对旧历换算。','index civilization civilClock169 ecologyWorld hazards169 origins11 eras evolution14'),
('家庭与农业','季节 / 在场工班 / 日结','宅田、作物、畜栏、种质、家仓与租约','种粮、地力、工时影响收获及留种。副田规模和饥荒恢复待长跑。','farmland cropResearch20 soilCycle21 farmInputs22 fencedPasture170 meatMarket170 tenancyWorld commonsWorld valleyLife'),
('人口与家庭','居民时段 / 日结','居民、亲缘、住址、营养债、迁入登记','住宅容量、实际进食和生育共同影响人口。需观察本地二代再育。','agency12 lineageWorld crossKin24 crossHousehold24 continuity28 homeRoom26 residency26 externalMigration27 householdGoods170'),
('企业与产业','岗位到达 / 采购 / 日结','企业、贷款、订单、厂址和本地材料仓','实付工资及交付改变库存、收入和再投资。全口径成本和退出清算待核。','society commonwealth11 commerce16 industry15 industry16 materials12 facilities16 supply15 supply163 economy15 urbanEconomy9 recovery141 recovery162 services16 operations16'),
('交通与物流','日初推进 / 班次 / 收货','道路、寻路、通勤、运单和载具','线路、载量与拥堵影响履约。长期滞留与撤回责任待核。','transport streets12 trafficCapacity commuteDemand freight142 publicTransit10 roadWorks roadNetwork10'),
('财政与治理','日初开账 / 项目 / 日结','公库、预算、公共工程与协会','税、工资和预算约束公共服务。需排查省际归集与跨日重复。','fiscal161 stateGovernance23 stateServices23 governanceWorld institutions associations'),
('教育与科研','授课和实验 / 晚班关门 / 日结','学习记录、资格、课题、实验和技术采用','实到课程、投入和研究改变资格和生产条件。需跨代跟踪技能扩散。','educationProgress145 educationExam166 academyProjects164 talentMobility145 adoptionWorld physics development16'),
('能源与设施','开日 / 值班 / 分配','管网、电源、馈线、设施、地块与城市统计','付费运维和实际输送限制企业作业。建成数量不能证明服务。','urbanLand urbanServices cityPlanning9 urbanUtilities10 civilPowerSupply22 gridDistrict16 networks16 metropolis17'),
('国家与外交','决策 / 合同 / 日结','主权、辖区、冲突和联邦契约','行政关系改变交易权限、征收和联合服务。需验证跨年同一实体。','polityContinuity24 polityPressure25 politicalAccession25 provinceAdministration25 voluntaryAccession25 armyRoles169'),
('文化与数字','居民选择 / 值班 / 日结','传统、活动、网络接入和付费服务','消费、连接、终端和算力约束服务。真实用户与产业反馈仍需追踪。','culturalLegacy cultureLife148 traditions11 leisureEconomy13 recreation29 cinemaEconomy149 lifeEconomy148 digitalServices146 internet148'),
('观测与存档','页面交互 / 渲染 / 存读','历史、快照、图表、视图和渲染缓存','快照影响恢复。核对界面读取副作用和 worker 异步结果。','three.min album atlas chronicle11 cityAtlas10 cityDesk9 dashboard16 districtArt16 facilityDesk16 history14 industryDesk15 metricsWorker16 observerWorld runtime16 screen storage serviceArt16 trafficView warVisual169 weatherVisual169 world3d worldDesk12'),
('I 版共享核算','时段边界 / 交易提交 / 日结','日程、分录、复核、回执和历史摘要','由领域真实结果驱动。覆盖范围见机制规范，未对全社会记账。','kernelI ledgerI productionI accountsI')]
mapping={item:d[:-1] for d in domains for item in d[-1].split()}
def scan(key,data,line=0):
    tree=parser.parse(data)
    assert not tree.root_node.has_error,key
    out={'decl':{},'calls':[],'replace':[],'writes':Counter(),'periods':Counter()}
    def walk(node,parent):
        t=node.type
        def field(name):
            c=node.child_by_field_name(name)
            return c.text.decode() if c else ''
        row=line+node.start_point.row+1
        if t=='function_declaration':
            parent=field('name')
            if node.parent.type=='program': out['decl'][parent]=row
        if t=='call_expression':
            target=field('function')
            if re.fullmatch(r'[\w$]+',target):out['calls'].append((parent,target,row))
        if t in ('assignment_expression','augmented_assignment_expression','update_expression'):
            target=field('left') or field('argument')
            if re.fullmatch(r'[\w$]+',target) and node.child_by_field_name('right') and node.child_by_field_name('right').type in ('function_expression','arrow_function'):
                out['replace'].append((target,row))
            if re.fullmatch(r'[\w$]+(?:\.[\w$]+){1,3}',target):out['writes'][target]+=1
        if t=='binary_expression' and len(node.text)<52 and re.search(rb'\bday\s*%',node.text):
            out['periods'][node.text.decode()]+=1
        for c in node.named_children:walk(c,parent)
    walk(tree.root_node,'(script)')
    return out

def run(profile):
    if profile=='I':
        src={p.name:p.read_bytes() for p in (APP/'web').iterdir() if p.is_file()}
        key=digest(json.dumps({k:digest(v) for k,v in src.items()},sort_keys=True).encode())
    else:key,src=sources(profile)
    text=src['index.html'].decode('utf-8-sig')
    pieces=defaultdict(list)
    for m in re.finditer(r'<script\b([^>]*)>(.*?)</script>',text,re.S|re.I):
        external=re.search(r'\bsrc="([^"]+)"',m[1])
        if external:
            k=external[1];pieces[k].append((src[k],0))
        else:pieces['index.html'].append((m[2].encode(),text[:m.start(2)].count('\n')))
    pieces['metricsWorker16.js'].append((src['metricsWorker16.js'],0))
    records={};owners=defaultdict(list)
    record=json.loads((APP/'evidence'/f'{profile}-trace.json').read_text('utf8'))
    assert record['version']==key
    trace=record['calls']
    for k,parts in pieces.items():
        info=records[k]={'sha256':digest(src[k]),'domain':mapping[Path(k).stem][0],'decl':{},'replace':[],
                         'writes':Counter(),'periods':Counter(),'calls':[],'in':Counter(),'out':Counter(),'hit':trace.get(k,{})}
        if k=='three.min.js':continue
        for b,offset in parts:
            values=scan(k,b,offset)
            for field,v in values.items():
                if isinstance(v,list):info[field].extend(v)
                else:info[field].update(v)
        for fn in info['decl']:owners[fn].append(k)
    for k,r in records.items():
        for parent,target,row in r['calls']:
            for q in owners[target]:
                if k!=q:
                    records[q]['in'][k]+=1
                    r['out'][q]+=1
    return {'profile':profile,'bundle':key,'inline':len(pieces['index.html']),'files':records,
            'sourceHashes':{k:digest(v) for k,v in src.items()},
            'duplicates':{f:v for f,v in owners.items() if len(v)>1}}

def main():
    runs=[run(p) for p in 'GHI']
    g,h,i=runs
    docs=APP/'docs';docs.mkdir(exist_ok=True)
    def top(c,n=3):return '、'.join(str(x[0]).replace('|','∣') for x in c.most_common(n)) or '—'
    lines=['# 实际入口、调用与状态清册','',
        'G、H 从各自桌面启动器的覆盖顺序还原，并逐项验证官方清单。I 直接读取独立 web 目录。'+
        '主脚本使用 HTML 里的真实行号。另列按需加载的 Worker。第三方渲染库只验指纹。','',
        '|版本|外部脚本|内联块|具名函数执行过的文件|跨文件静态调用点|指纹|','|---|---:|---:|---:|---:|---|']
    for r in runs:
        profile,files=r['profile'],r['files']
        observed=sum(bool(f['hit']) for f in files.values())
        lines.append(f"|{profile}|{len(files)-2}|{r['inline']}|{observed}|{sum(x['out'].total() for x in files.values())}|{r['bundle']}|")
        # Compact identical call graphs. Each override history is kept in full.
        (APP/'evidence'/f'{profile}-map.json').write_text(json.dumps(r,ensure_ascii=False,separators=(',',':')),'utf8')
    lines+=['','G → H 文件差异为 '+', '.join(k for k,v in h['sourceHashes'].items() if g['sourceHashes'].get(k)!=v)+'。G → I 变化为 '+
        ', '.join(k for k,v in i['sourceHashes'].items() if g['sourceHashes'].get(k)!=v)+'。','',
        '前 60 日 V8 取样包含启动、显示、初始化和步进。R1 只证明列出的函数实际执行，不能推出业务成功。R0 表示本次没有具名执行证据。'+
        '调用方向按 JavaScript 语法树中直接调用的同名顶层函数推断，包含条件分支和可能的局部遮蔽。回调、对象方法、动态替换、字符串事件和 Worker 消息需单独核对。'+
        '写入列是待审核的左值样本，含局部变量，不能由此判定所有权。完整声明、调用方、被调目标、行号、替换和周期表达式在 evidence 下各版本的 map.json。','',
        '## 高风险重绑定','','同名函数被包装或替换时需沿实际加载顺序复查。只列与顶层声明同名的直接函数赋值。','']
    for k,r in g['files'].items():
        matches=[f'{a}@{b}' for a,b in r['replace'] if any(a in x['decl'] for x in g['files'].values())]
        if matches:lines.append('- '+k+'　'+'、'.join(matches))
    lines+=['','## 按领域查阅','',
        '每组标明责任边界、主要时点、资源影响及待验证问题。输入列列出本文件直接调用的模块，输出列列出调用本文件的模块，按调用点数取前三。完整入口见 JSON。现实机制与证据边界见机制规范。']
    for d,period,objects,risk,modules in domains:
        lines+=['','### '+d,'',f'{period}。领域责任涵盖{objects}。{risk}','','|模块|G / H / I 证据|实跑函数示例|依赖|被谁调用|写入样本|','|---|---|---|---|---|---|']
        for n in modules.split():
            k='index.html' if n=='index' else n+'.js'
            f=i['files'][k] if k not in g['files'] else g['files'][k]
            grade=' / '.join('—' if k not in r['files'] else 'R1' if r['files'][k]['hit'] else 'R0' for r in runs)
            examples=top(Counter({a:b for a,b in f['hit'].items() if a in f['decl']}),2)
            if examples=='—':examples=top(Counter(f['hit']),2)
            lines.append(f"|{k}|{grade}|{examples}|{top(f['out'])}|{top(f['in'])}|{top(f['writes'],4)}|")
    (docs/'系统清册.md').write_text('\n'.join(lines)+'\n','utf8')
    print('\n'.join(lines[:10]))

if __name__=='__main__':main()
