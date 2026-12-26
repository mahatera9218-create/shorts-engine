import sys, csv, re, statistics as st
from collections import defaultdict, Counter
rows=[]
with open(sys.argv[1],encoding='utf-8') as f:
    r=csv.reader(f,delimiter='|',quoting=csv.QUOTE_NONE); next(r)
    for x in r:
        if len(x)>=3 and x[2].strip(): rows.append(x)
by=defaultdict(list)
for x in rows: by[x[0]].append((x[2], x[5] if len(x)>5 else ''))
def pct(ts,fn): n=len(ts); return f"{sum(fn(t) for t in ts)*100//n}%" if n else "-"
dq=lambda t:t.strip().startswith('“') or t.strip().startswith('"')  # 큰따옴표 '선두'
anyq=lambda t:'“' in t or '"' in t
uni=lambda t:'…' in t
dd2=lambda t:bool(re.search(r'(?<!\.)\.\.(?!\.)',t))
q=lambda t:'?' in t
num=lambda t:bool(re.search(r'\d',t))
# 전후 가격대비: X억 ... Y (됐/급락/빠/내려/떨어/올라) 또는 화살표
prevnow=lambda t:bool(re.search(r'\d+(\.\d+)?\s?억.*(됐|된|급락|빠|내려|떨어|올라|찍|폭락|폭등|반토막|증발)',t)) or '→' in t
hide=lambda t:bool(re.search(r"'이 (아파트|단지|동네|종목|사람|조건|계좌|가격)'|이 종목|그 사람|그 집",t))
loc=lambda t:bool(re.search(r'초등학교|초·중|\d호선|경춘선|경의중앙|수인분당|GTX|경전철|역세권|입주|\d분|품고|닿는|역 ',t))
slang=lambda t:bool(re.search(r'삼전닉스|만닉스|만스피|\d+전자|닉스',t))
for b,items in by.items():
    ts=[t for t,_ in items]; n=len(ts)
    imgs=Counter(im for _,im in items if im)
    print(f"\n=== {b} (n{n}) ===")
    print(f"  큰따옴표 선두 {pct(ts,dq)} · 큰따옴표 any {pct(ts,anyq)} · …(유니) {pct(ts,uni)} · ..(2점) {pct(ts,dd2)}")
    print(f"  숫자 {pct(ts,num)} · 전후 가격대비 {pct(ts,prevnow)} · 반문? {pct(ts,q)} · '이OO' 가림 {pct(ts,hide)}")
    print(f"  입지스펙(역·학교·입주년) {pct(ts,loc)} · 밈단어(삼전닉스류) {pct(ts,slang)}")
    print(f"  글자수 평균 {round(st.mean(len(t) for t in ts))} (범위 {min(len(t) for t in ts)}~{max(len(t) for t in ts)})")
    print(f"  이미지유형 {dict(imgs)}")
