#!/usr/bin/env python3
# 제목트렌드 분석 — 파이프(|) CSV(수집일|순위|제목|게시날짜|카테고리|지표)
# 사용: python3 -I tools/titletrend.py data/제목트렌드/제목트렌드-원본.csv
# 메인 유입 트렌드 = 네이버가 지금 좋아하는 글. 평균 말고 '최근 윈도우(3/5/7/14일)'로 선호 이동을 읽는다.
import sys, csv, re, datetime, statistics as st
from collections import Counter, defaultdict

def pdate(s):
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})', s.strip());
    return datetime.date(*map(int,m.groups())) if m else None

def load(path):
    rows=[]
    with open(path, encoding='utf-8') as f:
        r=csv.reader(f, delimiter='|');
        try: next(r)
        except StopIteration: return rows
        for x in r:
            if len(x)>=3 and x[2].strip():
                while len(x)<6: x.append('')
                x.append(pdate(x[0])); rows.append(x)
    return rows

dq=lambda t:('"' in t)or('“' in t)or('”' in t)
sq=lambda t:("'" in t)or('‘' in t)or('’' in t)
d2=lambda t:bool(re.search(r'(?<!\.)\.\.(?!\.)',t))
d3=lambda t:('...' in t)or('…' in t)
qq=lambda t:'?' in t
nm=lambda t:bool(re.search(r'\d',t))
def genre(t):
    if re.search(r'주가|주식|코인|비트코인|증시|반도체|하이닉스|삼성전자|엔비디아|목표주가|배당|실적|두산|셀트리온|알테오젠|국민연금|연금|정년|종부세|부동산|아파트|청약|분양|재건축|환율|금값|금시세',t): return '경제'
    if re.search(r'KIA|LG |감독|투수|포수|FA|야구|선수|타이거즈|트윈스|한화|SSG|구단|베어스|라이온즈',t): return '스포츠'
    if re.search(r'드라마|시청률|첫방|종영|넷플|예능|나는솔로|회차|최종회',t): return '드라마예능'
    return '연예뷰티'
def pct(sub, f):
    n=len(sub); return f"{sum(f(x[2]) for x in sub)*100//n}%" if n else "-"
def snap(sub):
    n=len(sub)
    if not n: return None
    g=Counter(genre(x[2]) for x in sub)
    return dict(n=n, 큰=pct(sub,dq), 작=pct(sub,sq), 쩜2=pct(sub,d2), 쩜3=pct(sub,d3),
        물=pct(sub,qq), 숫=pct(sub,nm), 자=round(st.mean(len(x[2]) for x in sub)),
        연=g['연예뷰티']*100//n, 경=g['경제']*100//n, 스=g['스포츠']*100//n, 드=g['드라마예능']*100//n)

def main():
    rows=load(sys.argv[1])
    dates=sorted(set(x[-1] for x in rows if x[-1]))
    if not dates: print("데이터 없음"); return
    print(f"총 {len(rows)}행 · 수집일 {len(dates)} ({dates[0]}~{dates[-1]}) · 고유제목 {len(set(x[2] for x in rows))}")
    last=dates[-1]
    def win(d): c=last-datetime.timedelta(days=d-1); return [x for x in rows if x[-1] and x[-1]>=c]
    print("\n[최근 N일 스냅샷 = 지금 선호]  큰따옴 작따옴 .. .../… 물음 숫자 글자 | 연예뷰 경제 스포 드라")
    for lab,d in [("최근3일",3),("최근5일",5),("최근7일",7),("최근14일",14),("전체",9999)]:
        s=snap(win(d));
        if s: print(f"  {lab:7}(n{s['n']:3}) {s['큰']:>4}{s['작']:>5}{s['쩜2']:>4}{s['쩜3']:>5}{s['물']:>4}{s['숫']:>4}{s['자']:>4} | {s['연']:>3}%{s['경']:>3}%{s['스']:>3}%{s['드']:>3}%")
    print("\n[7일 블록 추이]  큰 작 .. 물음 숫자 | 연예뷰 경제 스포")
    start=dates[0]
    while start<=last:
        end=start+datetime.timedelta(days=6)
        sub=[x for x in rows if x[-1] and start<=x[-1]<=end]; s=snap(sub)
        if s: print(f"  {start:%m/%d}~{end:%m/%d}(n{s['n']:3}) {s['큰']:>4}{s['작']:>4}{s['쩜2']:>4}{s['물']:>4}{s['숫']:>4} | {s['연']:>3}%{s['경']:>3}%{s['스']:>3}%")
        start=end+datetime.timedelta(days=1)
    # 일별 지표 시계열 (지표마다 그날 %)
    inds={'큰':dq,'작':sq,'..':d2,'물':qq,'숫':nm}
    daily=defaultdict(dict)  # date -> {ind:pct}
    for d in dates:
        sub=[x for x in rows if x[-1]==d]; n=len(sub)
        for k,f in inds.items(): daily[d][k]=sum(f(x[2]) for x in sub)*100//n if n else 0
        g=Counter(genre(x[2]) for x in sub); daily[d]['연예뷰']=g['연예뷰티']*100//n if n else 0

    # 어제 vs 오늘 델타
    if len(dates)>=2:
        a,b=dates[-2],dates[-1]
        print(f"\n[어제({a:%m/%d}) → 오늘({b:%m/%d}) 델타]  "+
              "  ".join(f"{k}{daily[a].get(k,0)}→{daily[b].get(k,0)}({daily[b].get(k,0)-daily[a].get(k,0):+d})" for k in list(inds)+['연예뷰']))

    # 패턴 지속(런렝스): 지표별 3일 추세평균이 '전체 중앙값'의 위/아래로 몇 일째 유지 중 + 과거 런 길이
    def runs_for(k):
        vals=[daily[d][k] for d in dates]
        med=st.median(vals)
        # 3일 trailing avg
        roll=[round(st.mean(vals[max(0,i-2):i+1])) for i in range(len(vals))]
        sign=[1 if roll[i]>=med else -1 for i in range(len(vals))]
        runs=[]; cur=sign[0]; L=1
        for s in sign[1:]:
            if s==cur: L+=1
            else: runs.append((cur,L)); cur=s; L=1
        runs.append((cur,L))
        cur_dir='위(선호↑)' if sign[-1]==1 else '아래(선호↓)'
        past=[L for _,L in runs[:-1]]
        avg=round(st.mean(past),1) if past else '-'
        return med, runs[-1][1], cur_dir, past, avg
    print("\n[패턴 지속(런렝스) — 3일추세가 중앙값 위/아래로 유지된 일수]  (예측 근거 축적)")
    print(f"  {'지표':4} 중앙값 | 현재 {'방향':9} {'며칠째':5} | 과거 런들(일) 평균")
    for k in ['큰','작','..','물','연예뷰']:
        med,curlen,cdir,past,avg=runs_for(k)
        print(f"  {k:4} {int(med):>4}% | {cdir:9} {curlen:>3}일째 | {past} 평균{avg}")

    # 발행→유입 시차
    lags=[(x[-1]-pdate(x[3])).days for x in rows if x[-1] and pdate(x[3])]
    if lags:
        b=Counter()
        for d in lags: b['당일' if d==0 else '1~2일' if d<=2 else '3~6일' if d<=6 else '1~2주' if d<=13 else '2주~1달' if d<=29 else '1달+']+=1
        print(f"\n[발행→유입 시차] 중앙값{st.median(lags)}일 평균{round(st.mean(lags),1)}일 · "+" ".join(f"{k}{v*100//len(lags)}%" for k,v in b.most_common()))
    # 지속성
    td=defaultdict(set)
    for x in rows: td[x[2]].add(x[0])
    multi=sum(1 for t,ds in td.items() if len(ds)>=2)
    print(f"[지속성] 고유제목 {len(td)}개 중 2일+ 상주 {multi}개({multi*100//len(td)}%)")

if __name__=='__main__': main()
