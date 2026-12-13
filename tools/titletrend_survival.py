import sys, csv, re, math, datetime, statistics as st
from collections import Counter, defaultdict
path=sys.argv[1]
def pdate(s):
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})',s.strip()); return datetime.date(*map(int,m.groups())) if m else None
rows=[]
with open(path,encoding='utf-8') as f:
    r=csv.reader(f,delimiter='|'); next(r)
    for x in r:
        if len(x)>=3 and x[2].strip(): rows.append((pdate(x[0]),x[2]))
dates=sorted(set(d for d,_ in rows if d))
dq=lambda t:('"' in t)or('“' in t)or('”' in t); sq=lambda t:("'" in t)or('‘' in t)or('’' in t)
d2=lambda t:bool(re.search(r'(?<!\.)\.\.(?!\.)',t)); qq=lambda t:'?' in t; nm=lambda t:bool(re.search(r'\d',t))
def gen(t):
    if re.search(r'주가|주식|코인|비트코인|증시|반도체|하이닉스|삼성전자|엔비디아|국민연금|연금|정년|종부세|부동산|아파트|청약|분양|재건축|환율|금값|금시세|KIA|LG |감독|투수|포수|FA|야구|선수|드라마|시청률|넷플|예능|나는솔로',t): return 0
    return 1
FE={'큰':dq,'작':sq,'..':d2,'물':qq,'숫':nm,'연예뷰':gen}
S={f:[] for f in FE}
for d in dates:
    ts=[t for dd,t in rows if dd==d]; n=len(ts)
    for f,fn in FE.items(): S[f].append(sum(fn(t) for t in ts)/n if n else 0)
def regime(s):
    med=st.median(s); return [1 if v>=med else 0 for v in s]
# 런 추출 (마지막 런은 censored)
def runs(binseq):
    out=[]; cur=binseq[0]; L=1
    for v in binseq[1:]:
        if v==cur: L+=1
        else: out.append((L,False)); cur=v; L=1  # 완결
    out.append((L,True))  # 마지막=censored(진행중)
    return out
allruns=[]  # (길이, censored)
for f in FE: allruns+=runs(regime(S[f]))
comp=[L for L,c in allruns if not c]
cens=[L for L,c in allruns if c]
print(f"[런(패턴 지속구간)] 완결 {len(comp)}개 · 진행중(censored) {len(cens)}개 · 지표6개 풀링")
print(f"  완결 런 길이: 평균 {st.mean(comp):.1f}일 중앙값 {st.median(comp)}일 (분포 {sorted(Counter(comp).items())})")

# Kaplan-Meier (censoring 반영) 생존함수 S(t)=P(지속>t)
maxt=max(L for L,_ in allruns)
Sv=1.0; print("\n[Kaplan-Meier 생존곡선 — '패턴이 t일보다 오래갈 확률']")
for t in range(1,maxt+1):
    at_risk=sum(1 for L,_ in allruns if L>=t)          # t일 시점 생존중
    died=sum(1 for L,c in allruns if (not c) and L==t) # t일에 끝남
    if at_risk==0: break
    Sv*= (1-died/at_risk)
    if t<=10 or died: print(f"  t={t}일: 생존확률 {Sv*100:4.0f}%  (해저드 h({t})={died}/{at_risk}={died/at_risk*100:.0f}%)")

# 메모리리스 검정: 해저드가 나이(t)에 따라 오르나? (스피어만 느낌 — 초반 vs 후반 해저드)
hz={}
for t in range(1,maxt+1):
    ar=sum(1 for L,_ in allruns if L>=t); d=sum(1 for L,c in allruns if (not c) and L==t)
    if ar>=5: hz[t]=d/ar
early=[hz[t] for t in hz if t<=2]; late=[hz[t] for t in hz if t>=4]
print(f"\n[메모리 검정] 해저드 평균: 초반(1~2일) {st.mean(early)*100:.0f}% vs 후반(4일+) {st.mean(late)*100 if late else 0:.0f}%")
print("  → 후반이 뚜렷이 높으면 '나이 들수록 끝난다(예측가능)', 비슷하면 '메모리리스(기대수명만)'.")

# 백테스트: '내일 패턴이 끝나나(flip)' 예측. age기반 해저드 vs Markov상수 vs naive(안끝남). Brier.
def brier_backtest():
    import math
    res={'age해저드':[], 'Markov상수':[], 'naive(안끝남)':[]}
    acc={'age해저드':[0,0],'Markov상수':[0,0]}
    W=20
    for f in FE:
        seq=regime(S[f])
        for t in range(W,len(seq)-1):
            hist=seq[:t+1]
            # 현재 런 나이
            a=1
            for v in reversed(hist[:-1]):
                if v==hist[-1]: a+=1
                else: break
            # 과거 완결 런으로 해저드 추정
            hr=runs(hist)
            compr=[L for L,c in hr if not c]
            ar=sum(1 for L in compr if L>=a); d=sum(1 for L in compr if L==a)
            p_age=d/ar if ar>=3 else None
            # Markov 상수 flip율
            flips=sum(1 for i in range(len(hist)-1) if hist[i]!=hist[i+1]); p_mk=flips/(len(hist)-1)
            if p_age is None: p_age=p_mk
            actual=1 if seq[t+1]!=seq[t] else 0
            res['age해저드'].append((p_age-actual)**2)
            res['Markov상수'].append((p_mk-actual)**2)
            res['naive(안끝남)'].append((0-actual)**2)
            acc['age해저드'][1]+=1; acc['age해저드'][0]+= (1 if (p_age>=0.5)==(actual==1) else 0)
            acc['Markov상수'][1]+=1; acc['Markov상수'][0]+= (1 if (p_mk>=0.5)==(actual==1) else 0)
    print("\n[백테스트: '내일 패턴 끝나나' 예측 — Brier(낮을수록 좋음)]")
    for m in res:
        extra=f" · 정확도 {acc[m][0]/acc[m][1]*100:.0f}%" if m in acc else ""
        print(f"  {m:12}: Brier {st.mean(res[m]):.4f}{extra}")
brier_backtest()
