"""Independent, read-only Python consumer of an I ledger export. No simulation code is imported."""
import json, math, sys
from pathlib import Path
from collections import Counter

def verify(data):
    def require(condition,label):
        if not condition:raise ValueError(label)
    def same(a,b,label):
        require(math.isclose(a,b,rel_tol=1e-12,abs_tol=1e-7),f'{label}: {a} != {b}')
    require(data['protocol']=='miniciv.ledger.v1','协议版本不符')
    w=data['ledger']
    require(w['schema']==1 and w['date']==data['day']==w['lastClosed'] and w['phase']=='settled','需要已结算快照')
    x=w.get('latest')
    if x:same(w['base']+x['births']+x['incoming']-x['deaths'],x['pop'],'人口')
    s=Counter(w['sums'])
    loads=Counter()
    for ref,ticket in w['pending'].items():
        require(ticket['ref']==ref and ticket['status']=='dispatched','公粮状态')
        for key,n in ticket['lots'].items():loads[key]+=n
    require(len(loads)==len(data['loads'])==len({j['id'] for j in data['loads']}),'公粮运单数量')
    for j in data['loads']:
        same(loads[j['id']],j['amount'],'载量')
        expected=sorted(ref for ref,o in w['pending'].items() if j['id'] in o['lots'] and o['town']==j['town'])
        require(expected==sorted(j['refs']),'公粮归属')
    same(sum(loads.values()),s['grainBought']-s['grainReceived'],'公粮在途')
    escrow=0;goods=Counter();active={}
    for o in data['materials']:
        t=o['ticketI']
        require(t['status']=='dispatched' and t['ref'] not in active,'托管状态')
        require(t['goods']==o['goods'] and t['town']==o['to'] and t['peer']=='town:'+str(o['from']),'托管主体')
        same(o['n'],t['n'],'数量');same(o['money'],t['price'],'托管单价合计')
        escrow+=o['money'];goods[o['goods']]+=o['n'];active[t['ref']]=o['id']
    require(active==w['consignments'],'托管登记')
    same(escrow,s['escrowIn']-s['materialPaid']-s['refunded']-s['unclaimed'],'托管总额')
    for k in set(goods)|{k[5:] for k in s if k.startswith('sent.')}:
        same(goods[k],s['sent.'+k]-s['received.'+k]-s['cancelled.'+k],k)
    events=w['events']
    require(len(events)==min(400,w['serial']) and sum(w['counts'].values())==w['serial'],'事件数量')
    prior={};contracts={};last_day=-1
    legal={'accepted':{'funded'},'funded':{'dispatched','delivered'},'opening':{'delivered','refunded','unclaimed'},
           'dispatched':{'delivered','partial','refunded','unclaimed'},'partial':{'partial','delivered'},'delivered':{'settled'}}
    for i,e in enumerate(events,start=w['serial']-len(events)+1):
        require(e['id']==i and last_day<=e['day']<=data['day'],'事件编号或日期')
        last_day=e['day']
        for resource,src,dst,n in e['flows']:
            require(resource in data['catalog'] and src!=dst and math.isfinite(n) and n>0,'非法分录')
        kind,action=e['type'].split('.')
        if kind=='industry':
            for k,n in e['inputs'].items():
                same(sum(q for g,a,b,q in e['flows'] if g==k and b.startswith('site:')),n,'工艺投入')
            for k,n in e['outputs'].items():
                same(sum(q for g,a,b,q in e['flows'] if g==k and b.startswith('town:')),n,'实产')
            same(sum(q for g,a,b,q in e['flows'] if g=='money'),e['wage'],'班薪')
            same(sum(q for g,a,b,q in e['flows'] if g=='power'),e['energy'],'电耗')
            continue
        ref=e['ref']
        require(kind in ('grain','material'),'未知订单类别')
        # The retained window can start mid-order. Partial receipts carry only
        # the town, load and delivered amount. Legacy opening events omit peer.
        terms=contracts.setdefault(ref,{'kind':kind})
        require(terms['kind']==kind,'订单类别改变 '+ref)
        fields=['town'] if action=='partial' else ['town','goods','n','price']
        if action not in ('partial','opening'):fields.append('peer')
        for key in fields:
            require(key in e and terms.setdefault(key,e[key])==e[key],'合同字段不一致 '+ref+' '+key)
        buyer='town:'+str(e['town'])
        if action in ('delivered','partial'):
            delivered_item='food' if kind=='grain' else e['goods']
            origin=('cargo:'+ref if kind=='material' else
                    'load:'+str(e['load']) if 'load' in e else e.get('peer'))
            require(len(e['flows'])==1 and e['flows'][0][:3]==[delivered_item,origin,buyer],
                    '签收主体或货物不符 '+ref)
            same(e['flows'][0][3],e['received'] if 'received' in e else e['n'],'签收数量')
        if action=='funded':
            dest=e['peer'] if kind=='grain' else 'escrow:'+ref
            require(len(e['flows'])==1 and e['flows'][0][:3]==['money',buyer,dest],'付款主体不符 '+ref)
        if action=='settled':
            if kind=='material':
                require(len(e['flows'])==1 and e['flows'][0][:3]==['money','escrow:'+ref,e['peer']],
                        '放款主体不符 '+ref)
            else:
                require(not e['flows'],'公粮不得二次结款 '+ref)
        if ref in prior:
            pid,prev=prior[ref]
            require(e.get('previous')==pid and action in legal.get(prev,set()),'履约顺序 '+ref)
        elif action not in ('accepted','opening'):
            require(0<e['previous']<events[0]['id'],'前序事件丢失')
        prior[ref]=(i,action)
        if action=='funded' or action in ('refunded','unclaimed') or (kind=='material' and action=='settled'):
            same(sum(n for k,a,b,n in e['flows'] if k=='money'),e['price'],'合同金额')
        if action in ('delivered','dispatched','refunded','unclaimed'):
            same(sum(n for k,a,b,n in e['flows'] if k==e['goods'] and b!='use:transport'),e.get('received',e['n']),'合同数量')
    return dict(day=w['date'],retained=len(events),total=w['serial'],escrow=escrow,inTransit=dict(goods),
                grainInTransit=sum(loads.values()),reportedIssues=w['errors'])

if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('python verify.py <演化账本.json>')
    print(json.dumps(verify(json.loads(Path(sys.argv[1]).read_text('utf8'))),ensure_ascii=False,indent=2))
