#!/usr/bin/env python3
# 제목트렌드 예측 — 백테스트로 선정한 EWMA 모델로 '내일 각 기호·장르 비율' 1-step 예측.
# 사용: python3 -I tools/titletrend_forecast.py data/제목트렌드/제목트렌드-원본.csv
#
# 왜 EWMA인가(백테스트 결론, 73일):
#   지속(naive)/MA/EWMA/선형/마르코프를 walk-forward 1-step으로 비교 → EWMA(α≈0.25)가 MAE 최소(지속 대비 +~10%),
#   방향정확도 ~68%. 선형추세는 꼴찌(-11%, 노이즈 과적합). 적응형 앙상블도 소표본 과적합으로 EWMA 단일에 패배.
#   → 결론: 소표본에선 '단순·강건'이 이긴다. 복잡화는 데이터 커진 뒤 재검증. α는 백테스트로 자가튜닝(아래).
import sys, csv, re, datetime, statistics as st

def pdate(s):
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})',s.strip()); return datetime.date(*map(int,m.groups())) if m else None
def load(path):
    rows=[]
    with open(path,encoding='utf-8') as f:
        r=csv.reader(f,delimiter='|')
        try: next(r)
        except StopIteration: return rows
        for x in r:
            if len(x)>=3 and x[2].strip(): rows.append((pdate(x[0]),x[2]))
    return rows
dq=lambda t:('"' in t)or('“' in t)or('”' in t); sq=lambda t:("'" in t)or('‘' in t)or('’' in t)
d2=lambda t:bool(re.search(r'(?<!\.)\.\.(?!\.)',t)); qq=lambda t:'?' in t; nm=lambda t:bool(re.search(r'\d',t))
def gen(t):
    if re.search(r'주가|주식|코인|비트코인|증시|반도체|하이닉스|삼성전자|엔비디아|목표주가|배당|실적|두산|셀트리온|알테오젠|국민연금|연금|정년|종부세|부동산|아파트|청약|분양|재건축|환율|금값|금시세|KIA|LG |감독|투수|포수|FA|야구|선수|드라마|시청률|넷플|예능|나는솔로',t): return 0
    return 1
FE={'큰따옴표':dq,'작은따옴표':sq,'..끊음':d2,'물음표':qq,'숫자':nm,'연예뷰티':gen}
def ewma(h,a):
    m=h[0]
    for v in h[1:]: m=a*v+(1-a)*m
    return m

def series(rows,dates):
    S={f:[] for f in FE}
    for d in dates:
        ts=[t for dd,t in rows if dd==d]; n=len(ts)
        for f,fn in FE.items(): S[f].append(sum(fn(t) for t in ts)/n if n else 0)
    return S

def backtest_alpha(S, grid, W=14):
    best=None
    for a in grid:
        errs=[]
        for f in FE:
            s=S[f]
            for t in range(W,len(s)-1): errs.append(abs(ewma(s[:t+1],a)-s[t+1]))
        m=st.mean(errs)
        if best is None or m<best[1]: best=(a,m)
    # naive 기준
    ne=[]
    for f in FE:
        s=S[f]
        for t in range(W,len(s)-1): ne.append(abs(s[t]-s[t+1]))
    return best[0], best[1], st.mean(ne)

def resid_std(S,a,W=14):
    out={}
    for f in FE:
        s=S[f]; e=[ewma(s[:t+1],a)-s[t+1] for t in range(W,len(s)-1)]
        out[f]=st.pstdev(e) if len(e)>1 else 0.15
    return out

def dir_acc(S,a,W=14):
    c=tn=0
    for f in FE:
        s=S[f]
        for t in range(W,len(s)-1):
            p=ewma(s[:t+1],a);
            if s[t+1]!=s[t]:
                tn+=1
                if (p>s[t])==(s[t+1]>s[t]): c+=1
    return c/tn if tn else 0, tn

def main():
    rows=load(sys.argv[1]); dates=sorted(set(d for d,_ in rows if d))
    if len(dates)<20: print("데이터 부족"); return
    S=series(rows,dates)
    a,mae,nmae=backtest_alpha(S,[round(x*0.05,2) for x in range(2,9)])  # α 0.1~0.4 자가튜닝
    rs=resid_std(S,a); dacc,dn=dir_acc(S,a)
    print(f"[모델] EWMA α={a} (백테스트 자가튜닝) · 수집일 {len(dates)} ({dates[0]}~{dates[-1]})")
    print(f"[검증] 1-step MAE {mae:.3f} vs 지속 {nmae:.3f} (스킬 {(nmae-mae)/nmae*100:+.1f}%) · 방향정확도 {dacc*100:.0f}% (n={dn})")
    last=dates[-1]; nxt=last+datetime.timedelta(days=1)
    print(f"\n[내일({nxt}) 예측]  현재({last}) → 예측 ±95%대 · 방향")
    for f in FE:
        s=S[f]; cur=s[-1]; p=ewma(s,a); band=1.96*rs[f]
        lo=max(0,p-band); hi=min(1,p+band)
        arrow='↑' if p>cur+0.02 else '↓' if p<cur-0.02 else '→'
        print(f"  {f:7}: {round(cur*100):3}% → {round(p*100):3}% [{round(lo*100)}-{round(hi*100)}] {arrow}")
    print("\n주의: 73일 소표본. 밴드 넓음=불확실. 방향(↑↓)이 값보다 신뢰도 높음(~68%). 데이터 쌓이면 α 재튜닝·복잡모델 재검증.")

if __name__=='__main__': main()
