#!/usr/bin/env python3
# 제목트렌드 통계 모델 — 이론 근거 있는 방법만, 순수 파이썬(의존성 0).
# 사용: python3 -I tools/titletrend_stats.py data/제목트렌드/제목트렌드-원본.csv
#
# 데이터 모델: 하루 상위 n(보통 10)개 제목. 각 지표는 '그 제목이 해당 기호/장르를 가졌나'(베르누이).
#   하루 지표 = n개 중 성공 수 k → 이항(Binomial). 일별 비율 p_t = k_t/n_t.
# 방법:
#  1) Wilson score 신뢰구간 — 비율의 표본오차(특히 n작을 때 정확). 결과에 '신뢰도' 부여.
#  2) Mann-Kendall 추세검정 — 비모수 단조추세. 상승/하락/무의미를 p값으로 판정(눈대중 X).
#  3) 2상태 마르코프(체제) 모델 — 지표가 '중앙값 위/아래'를 오가는 과정. 전이확률 → 기대 지속일('패턴 수명').
#  4) 이항 변화점(change-point) 탐지 — 로그우도 스캔으로 '언제 체제가 바뀌었나' + 우도비.
#  5) 자기상관 보정 — 같은 제목이 여러 날 상주 → 유효표본 축소. 중복제거 유효n 병기(과대유의 경고).
import sys, csv, re, math, datetime, statistics as st
from collections import Counter, defaultdict

# ---------- 로드 ----------
def pdate(s):
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})', s.strip()); return datetime.date(*map(int,m.groups())) if m else None
def load(path):
    rows=[]
    with open(path, encoding='utf-8') as f:
        r=csv.reader(f, delimiter='|')
        try: next(r)
        except StopIteration: return rows
        for x in r:
            if len(x)>=3 and x[2].strip():
                while len(x)<6: x.append('')
                x.append(pdate(x[0])); rows.append(x)
    return rows

# ---------- 피처 ----------
dq=lambda t:('"' in t)or('“' in t)or('”' in t)
sq=lambda t:("'" in t)or('‘' in t)or('’' in t)
d2=lambda t:bool(re.search(r'(?<!\.)\.\.(?!\.)',t))
qq=lambda t:'?' in t
nm=lambda t:bool(re.search(r'\d',t))
def genre(t):
    if re.search(r'주가|주식|코인|비트코인|증시|반도체|하이닉스|삼성전자|엔비디아|목표주가|배당|실적|두산|셀트리온|알테오젠|국민연금|연금|정년|종부세|부동산|아파트|청약|분양|재건축|환율|금값|금시세',t): return '경제'
    if re.search(r'KIA|LG |감독|투수|포수|FA|야구|선수|타이거즈|트윈스|한화|SSG|구단|베어스|라이온즈',t): return '스포츠'
    if re.search(r'드라마|시청률|첫방|종영|넷플|예능|나는솔로|회차|최종회',t): return '드라마예능'
    return '연예뷰티'
FEATS={'큰따옴표':dq,'작은따옴표':sq,'..끊음':d2,'물음표':qq,'숫자':nm,'연예뷰티':(lambda t: genre(t)=='연예뷰티')}

# ---------- 통계 함수 (표준 수식) ----------
def Phi(z): return 0.5*math.erfc(-z/math.sqrt(2))              # 표준정규 CDF
def chi2_sf_df1(x): return math.erfc(math.sqrt(x/2)) if x>0 else 1.0  # χ²(df=1) 생존함수

def wilson(k,n,z=1.96):
    if n==0: return (0.0,0.0,0.0)
    p=k/n; d=1+z*z/n
    c=(p+z*z/(2*n))/d; h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
    return (p, max(0,c-h), min(1,c+h))

def mann_kendall(x):
    n=len(x)
    if n<4: return dict(tau=0,p=1.0,trend='데이터부족',S=0)
    S=sum(1 if x[j]>x[i] else -1 if x[j]<x[i] else 0 for i in range(n) for j in range(i+1,n))
    ties=Counter(x); tie=sum(c*(c-1)*(2*c+5) for c in ties.values() if c>1)
    var=(n*(n-1)*(2*n+5)-tie)/18
    if var<=0: return dict(tau=0,p=1.0,trend='무의미',S=S)
    z=(S-1)/math.sqrt(var) if S>0 else (S+1)/math.sqrt(var) if S<0 else 0
    p=2*(1-Phi(abs(z)))
    tau=S/(n*(n-1)/2)
    trend=('상승' if S>0 else '하락') if p<0.05 else ('약상승' if S>0 and p<0.2 else '약하락' if S<0 and p<0.2 else '무의미')
    return dict(tau=round(tau,3),p=round(p,4),trend=trend,S=S,z=round(z,2))

def binom_ll(k,N,p):
    if N==0: return 0.0
    p=min(max(p,1e-9),1-1e-9); return k*math.log(p)+(N-k)*math.log(1-p)

def changepoint(ks,ns):
    m=len(ks)
    if m<6: return None
    K=sum(ks); N=sum(ns); ll0=binom_ll(K,N,K/N)
    best=None
    for i in range(2,m-1):
        kl,nl=sum(ks[:i]),sum(ns[:i]); kr,nr=K-kl,N-nl
        if nl==0 or nr==0: continue
        ll=binom_ll(kl,nl,kl/nl)+binom_ll(kr,nr,kr/nr)
        if best is None or ll>best[1]: best=(i,ll,kl/nl,kr/nr)
    if not best: return None
    i,ll,pl,pr=best; LR=2*(ll-ll0); p=chi2_sf_df1(LR)
    return dict(idx=i,before=round(pl*100),after=round(pr*100),LR=round(LR,2),p=round(p,4))

def markov(series, med):
    # series: 일별 비율. 중앙값 기준 위(1)/아래(0) 2상태.
    s=[1 if v>=med else 0 for v in series]
    n11=n10=n00=n01=0
    for a,b in zip(s,s[1:]):
        if a==1 and b==1: n11+=1
        elif a==1 and b==0: n10+=1
        elif a==0 and b==0: n00+=1
        else: n01+=1
    pHH=n11/(n11+n10) if (n11+n10) else float('nan')
    pLL=n00/(n00+n01) if (n00+n01) else float('nan')
    expH=1/(1-pHH) if (n11+n10) and pHH<1 else float('inf')
    expL=1/(1-pLL) if (n00+n01) and pLL<1 else float('inf')
    # 현재 런
    cur=s[-1]; L=1
    for v in reversed(s[:-1]):
        if v==cur: L+=1
        else: break
    return dict(state=('위' if cur==1 else '아래'), cur_len=L,
                expH=expH, expL=expL, pHH=pHH, pLL=pLL,
                nHH=n11,nHL=n10,nLL=n00,nLH=n01)

# ---------- 메인 ----------
def main():
    rows=load(sys.argv[1])
    dates=sorted(set(x[-1] for x in rows if x[-1]))
    if len(dates)<4: print("데이터 부족(최소 4일)"); return
    naive=len(rows); uniq=len(set(x[2] for x in rows))
    print(f"[데이터] {naive}행 · 수집일 {len(dates)} ({dates[0]}~{dates[-1]}) · 고유제목 {uniq}")
    print(f"[자기상관 경고] 같은 제목이 여러 날 상주 → 유효표본 ≈ 고유 {uniq} (관측 {naive}의 {uniq*100//naive}%). 추세 p값은 이만큼 과대유의일 수 있음.")

    # 일별 (k,n) + 비율 시계열
    series={f:[] for f in FEATS}; ks={f:[] for f in FEATS}; ns=[]
    for d in dates:
        sub=[x[2] for x in rows if x[-1]==d]; n=len(sub); ns.append(n)
        for f,fn in FEATS.items():
            k=sum(fn(t) for t in sub); ks[f].append(k); series[f].append(k/n if n else 0)

    # 1) 최근 윈도우 + Wilson CI
    def win(days):
        c=dates[-1]-datetime.timedelta(days=days-1); return [x[2] for x in rows if x[-1] and x[-1]>=c]
    print("\n[최근 윈도우 비율 ± 95% Wilson CI]  (n작을수록 구간 넓음=신뢰도 낮음)")
    for lab,dd in [("최근3일",3),("최근7일",7),("최근14일",14),("전체",9999)]:
        sub=win(dd); n=len(sub); parts=[]
        for f,fn in FEATS.items():
            k=sum(fn(t) for t in sub); p,lo,hi=wilson(k,n)
            parts.append(f"{f} {round(p*100)}%[{round(lo*100)}-{round(hi*100)}]")
        print(f"  {lab}(n{n}): "+" · ".join(parts))

    # 2) Mann-Kendall 추세
    print("\n[Mann-Kendall 단조추세 검정]  (p<0.05 유의 / tau 방향·강도)")
    for f in FEATS:
        mk=mann_kendall(series[f])
        print(f"  {f:7}: {mk['trend']:5} (tau={mk['tau']:+.3f}, p={mk['p']}, n={len(series[f])})")

    # 3) 마르코프 체제 지속
    print("\n[2상태 마르코프 — 패턴 지속·전환 (이론적 기대수명)]")
    for f in FEATS:
        med=st.median(series[f]); mv=markov(series[f],med)
        def fnum(x): return '∞' if x==float('inf') else ('—' if x!=x else f"{x:.1f}")
        nextflip = (1-mv['pHH']) if mv['state']=='위' else (1-mv['pLL'])
        print(f"  {f:7}: 현재 '{mv['state']}' {mv['cur_len']}일째 | 기대지속 위{fnum(mv['expH'])}·아래{fnum(mv['expL'])}일 | 다음날 전환확률≈{'' if nextflip!=nextflip else str(round(nextflip*100))+'%'} | 전이표본 HH{mv['nHH']}/HL{mv['nHL']}/LL{mv['nLL']}/LH{mv['nLH']}")

    # 4) 변화점
    print("\n[이항 변화점 탐지]  (언제 체제가 바뀌었나, LR·p)")
    for f in FEATS:
        cp=changepoint(ks[f],ns)
        if cp and cp['p']<0.2:
            when=dates[cp['idx']]
            sig='유의' if cp['p']<0.05 else '약함'
            print(f"  {f:7}: {when} 경 변화 ({cp['before']}%→{cp['after']}%, LR={cp['LR']}, p={cp['p']}, {sig})")
        else:
            print(f"  {f:7}: 뚜렷한 변화점 없음")

    # 5) 신뢰도 등급
    print("\n[신뢰도 등급]")
    nd=len(dates)
    grade='낮음(탐색적)' if nd<60 else '보통' if nd<120 else '쓸만'
    print(f"  수집일 {nd}일, 하루 n≈{round(sum(ns)/len(ns))} → 등급: {grade}.")
    print(f"  · 윈도우/추세는 참고용. 마르코프 기대수명은 전이표본 적어 분산 큼(아래 백로그 3).")

if __name__=='__main__': main()
