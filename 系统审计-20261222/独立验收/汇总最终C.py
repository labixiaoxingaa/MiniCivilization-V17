"""读取可复核的仿真与启动结果；只有完整并通过全部核账的快照才进入表格。"""
from pathlib import Path
import json,sys,hashlib,datetime,importlib.util
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];p=HERE/'汇总独立验收.py';sp=importlib.util.spec_from_file_location('audit_ab',p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
def report():
    rows=[]
    for seed,days,versions in [(2026,600,'oABC'),(2027,2300,'oABC'),(2028,627,'oB'),(2029,627,'oB')]:
        for v in versions:
            if seed in [2026,2027]:name=f'{seed}_before.json' if v=='o' else (f'{seed}_after.json' if v=='A' else f'{v}_{seed}_after.json')
            else:name=f'{"original" if v=="o" else v}_{seed}_627days.json'
            path=HERE/name
            if path.is_file() and json.loads(path.read_text(encoding='utf-8')).get('complete'):
                rows.append(dict(version='原版' if v=='o' else v,**m.read(path)))
    cm=json.loads((HERE/'候选C入口指纹.json').read_text(encoding='utf-8'));drift=[k for k,v in cm['C'].items()if hashlib.sha256((ROOT/k).read_bytes()).hexdigest()!=v]
    ui=json.loads((HERE/'C_桌面及跨版存档.json').read_text(encoding='utf-8'));fx=json.loads((HERE/'C_五项机制实跑.json').read_text(encoding='utf-8'))if (HERE/'C_五项机制实跑.json').is_file() else {}
    lines=['# 独立验收结论：以 C 源码为准','',
           '本表严格分代：原版是改前的109文件快照；A 曾扩大供水收费、已撤回；B 保留原费率并修正公粮在途数量；C 在 B 基础上调整提前备房，不放宽受孕最低年龄。B 及 A 的长跑结果不能当作 C 的结果。',
           '',f'验收快照 C 冻结于 {cm["frozen_at_utc"]}（UTC）；核对当前工作树：{len(cm["C"])-len(drift)}/{len(cm["C"])} 个入口/脚本一致。差异：{", ".join(drift) if drift else "无"}。', '',
           '## 这次真正跑了什么','',
           '- 全部标准组：开局80人，96×64地图，游戏真实本地规则、浏览器入口和日结。每一个完整中间快照都核对人口账、死因、库存、工日、代谢、货运发/收/在途、课堂和医疗；短跑与长跑不能混为同一验收条件。没有改动玩家存档，没有给居民发资源。',
           f'- 目标12个带标签执行结果；下表已完成且通过逐快照核账 {len(rows)}/12。未完成的不列入。', '',
           '|种子/天|版本|人口|出生/死亡/迁入|自然净增|国库|缺餐/万居民日|饥饿死|签收|课堂席次|普通/动力农具增粮|','|---|---|---:|---|---:|---:|---:|---:|---:|---:|---|']
    for r in rows:lines.append(f"|{r['seed']}/{r['days']}|{r['version']}|{r['pop']}|{r['b']}/{r['d']}/{r['im']}|{r['net']}|{r['cash']}|{r['missR']}|{r['hun']}|{r['receipts']}|{r['seats']}|{r['agri']}/{r['powered']}|")
    lines+=['','## 判断','',
            '- **短期人口不能当作代际自持**：人口=80+出生−死亡+迁入。年龄从0到可孕至少2,880日，孕期再270日；标准2,300日窗口不能单独证明二代成家生育，专项更长轨迹应另列。早期没有饥荒也不能证明灾年安全。',
            '- **A 和 B 均未通过2027长期生存**：原版2300天自然净增86，A自然净减134，B自然净减51。B从第2127日至2227日死亡3→171、缺餐观察累计2883→6802；两个受灾聚落即使有公粮，也不能由库存倒推每户均能吃到。不能仅用这条轨迹把事件全部归因于单个政策。',
            '- **教育研发不等于已转化为全社会净增产**。课堂、资格、研究、解锁、实际应用、实际收成分开核算；普通耕具的增粮与动力农具的零增粮必须并列。受控同地块/同人员测试可验证机制，不是宏观自然效应的估计。',
            '- **国库不要求只涨不跌**：期末余额应同在途、支出、保护线及现金约束一起读。一次期末余额的变化不能证明广泛的财政改善。']
    for r in rows:
        if r['version']=='C':
            old=next(x for x in rows if x['version']=='原版' and x['seed']==r['seed'])
            lines.append(f"- **C / {r['seed']} / {r['days']}日**：自然净增长 {old['net']}→{r['net']}，死亡 {old['d']}→{r['d']}，缺餐每万居民日 {old['missR']}→{r['missR']}，期末 {r['low']}/{r['towns']} 个聚落低于财政缓冲线。紧急步行购粮实成{r['shop']}次，紧急捕鱼{r['fish']}次、{r['portions']:.2f}份。")
    lines+=['','## 原生启动、跨版本和受控实验','',
            f"- 原生桌面：`Start.cmd --smoke` + 随包 Python + WebView2 实际读到第{ui['desktop']['day']}日与正确标题，退出{ui['desktop']['exit']}。隔离测试，不使用个人存档。",
            f"- 原版第350日 IndexedDB 分块存档→C 读回103人/5名待产/4个国库/802次课堂席次，UI步进和百日启停后至360日再存再读。1280/960/390像素无横向溢出；实际检查退出{ui['browser']['exit']}。原文：`C_桌面及跨版存档.json`。",
            f"- 独立重跑C机制文件：{sum(x['exit']==0 for x in fx.values())}/{len(fx)}项通过（口粮、水务、公共粮、教育、生育；详见`C_五项机制实跑.json`）。居民购粮必须支付到货，鱼取自实际库存；供水原规则收费；公粮仅扣在途数量且不预记入库。受控地块灌溉增粮178→194不是全社会产量提升。",
            '', '## 证据和复跑','',
            '- 原始输出（本目录）：`2026_before.json`、`2027_before.json` 为改前；`2026_after.json` 和 `2027_after.json` 为A；`B_…`、`C_…` 与各自指纹配套。2028/2029只有原版和B的627天复测，不得列为C的通过项。',
            '- 可从项目根目录执行：`python -B -X utf8 "系统审计-20261222/独立验收/复跑自然对照.py" C 2027 2300 <新的输出文件.json>`；将C换成original或B可复测对照。需相同项目、原版备份、Python、Playwright和Edge。接口输出是累计观察而非玩家存档。',
            '- `候选C入口指纹.json`、`冻结C变更文件/`、`跨版存档与界面验收C.py` 可核验版本/重跑兼容性；`最终C验收数据.json` 提供表格的可计算源数据。',
            '- 本组未验证外部AI规划器、所有地图种子、所有历史版本存档或不存在于模拟中的新行业。']
    (HERE/'00-最终候选C独立验收.md').write_text('\n'.join(lines)+'\n',encoding='utf-8');(HERE/'最终C验收数据.json').write_text(json.dumps({'checked_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'C_frozen_utc':cm['frozen_at_utc'],'drift':drift,'results':rows},ensure_ascii=False,indent=2),encoding='utf-8')
    print('audited runs',len(rows),'drift',drift)
if __name__=='__main__':report()
