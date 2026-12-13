import sys, csv, re, datetime, statistics as st
from collections import Counter
path=sys.argv[1]
def pdate(s):
    m=re.match(r'(\d{4})-(\d{2})-(\d{2})',s.strip()); return datetime.date(*map(int,m.groups())) if m else None
rows=[]
with open(path,encoding='utf-8') as f:
    r=csv.reader(f,delimiter='|'); next(r)
    for x in r:
        if len(x)>=3 and x[2].strip(): rows.append((pdate(x[0]),x[2]))
# 고유 제목만(중복 상주 제거) — 내용분석은 제목 단위
seen=set(); titles=[]; dated=[]
for d,t in rows:
    if t not in seen: seen.add(t); titles.append(t)
    dated.append((d,t))
N=len(titles)
print(f"[제목 내용분석] 고유 제목 {N}개 (관측 {len(rows)}, 중복 상주 제거)")

# 1) 의미적 후킹 아키타입
ARCH={
 '반전·의외':r'알고\s?보니|줄 알았|인 줄|반전|의외|진짜 이유|결국',
 '폭로·비밀':r'비밀|폭로|터졌다|터진|드러났다|공개|실체|밝혀|충격 속보|속보',
 '비교·대조':r'vs|보다|비교|같은|차이|달랐다|제쳤다|눌러|밀렸다|옆에서|대신',
 '나이·외모':r'\d+세|\d+살|동안|노안|역변|미모|리즈|몸매|\d+cm|\d+kg|예뻐|성형|시술|얼굴',
 '돈·금액':r'\d+\s?억|\d+\s?만원|연봉|월급|재산|상속|수익|\d원|몸값|가격',
 '결혼·열애':r'결혼|열애|이혼|재혼|혼인|신부|신랑|커플|웨딩|부부|연인|사실혼',
 '충격·감탄':r'충격|경악|난리|발칵|깜짝|소름|헉|레전드|역대급|실화',
 '정체가림':r'여배우|여가수|연예인|그 배우|이 사람|그녀|정체|누구|그 드라마|여신|톱스타',
 '근황':r'근황',
 '순위·최고':r'1위|TOP|톱10|최고|역대|최강|신기록|관왕|1등',
 '사연·공감':r'며느리|시댁|남편|아내|친구|직장|회사|결혼식|축의금|이웃|부모',
 '질문·반문':r'\?',
}
print("\n[의미적 후킹 아키타입 — 제목이 '무슨 수법'을 쓰나]  (고유제목 %, 전체7일 추세)")
# 최근 7일 vs 전체 (고유 제목 기준이 아니라 등장 기준으로 추세)
last=max(d for d,_ in dated); c7=last-datetime.timedelta(days=6)
recent=[t for d,t in dated if d>=c7]
for name,pat in sorted(ARCH.items(), key=lambda kv:-sum(bool(re.search(kv[1],t)) for t in titles)):
    allc=sum(bool(re.search(pat,t)) for t in titles)
    rc=sum(bool(re.search(pat,t)) for t in recent); rp=round(rc/len(recent)*100) if recent else 0
    base=round(allc/N*100)
    arrow='📈' if rp>base+8 else '📉' if rp<base-8 else ''
    print(f"  {name:7}: 전체 {base:2}% · 최근7일 {rp:2}% {arrow}")

# 2) 반복 구문 템플릿
TPL={
 '정체가림 꼬리(~여배우/정체/그 드라마)':r'(여배우|여가수|연예인|정체|그 드라마|그 배우)\s*$',
 '"~라고?"(반문)':r'라고\?|이라고\?|나요\?|맞아\?|거야\?',
 '알고보니/줄 알았는데':r'알고\s?보니|줄 알았',
 '~한 이유':r'이유',
 '~근황':r'근황',
 '~총정리/모음/ZIP':r'총정리|모음|\.ZIP|총망라|리스트',
 '~하는 법/비법':r'하는 법|비법|방법|꿀팁',
 '전언체 ~라는데/더라':r'라는데|더라|란다|대요',
 '숫자 콕(N세/N살/N억)':r'\d+세|\d+살|\d+\s?억',
 '슬랭(ㄷㄷ/ㄹㅈㄷ/.jpg)':r'ㄷㄷ|ㄹㅈㄷ|\.jpg|ㅎㄷㄷ|레전드',
}
print("\n[반복 구문 템플릿 — 자주 쓰는 '제목 뼈대']  (고유제목 %)")
for name,pat in sorted(TPL.items(), key=lambda kv:-sum(bool(re.search(kv[1],t)) for t in titles)):
    c=sum(bool(re.search(pat,t)) for t in titles)
    print(f"  {c*100//N:2}%  {name}")

# 3) 단어 빈도 (내용어)
STOP=set('그 이 저 더 the 또 왜 결국 진짜 완전 너무 다시 이제 가장 이런 저런 무슨 어떤 한 두 세 및 중 때 또한'.split())
wc=Counter()
for t in titles:
    for w in re.findall(r'[가-힣A-Za-z]+', t):
        w=re.sub(r'(은|는|이|가|을|를|의|에|도|만|과|와|로|으로|에서|까지|부터|한테|보다|처럼|마다)$','',w)
        if len(w)>=2 and w not in STOP: wc[w]+=1
print("\n[자주 나오는 내용어 Top25]")
print("  "+" · ".join(f"{w}({c})" for w,c in wc.most_common(25)))
