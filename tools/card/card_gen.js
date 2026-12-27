// 경제 도식 카드 생성기 (5종) — node card_gen.js
const { chromium } = require('playwright');
const fs = require('fs');
const DIR = __dirname;
const F = DIR + '/fonts';
const C = {green:'#163a2d',green2:'#2f6b4f',gold:'#f6df8e',orange:'#e2743a',ink:'#16241d',grey:'#8a948e',line:'#eef2ef',donutBg:'#d7e7dd',donutLt:'#8bb49c'};

const HEAD = `<style>
@font-face{font-family:'P';font-weight:900;src:url('${F}/Pretendard-Black.woff2')}
@font-face{font-family:'P';font-weight:800;src:url('${F}/Pretendard-ExtraBold.woff2')}
@font-face{font-family:'P';font-weight:700;src:url('${F}/Pretendard-Bold.woff2')}
@font-face{font-family:'P';font-weight:600;src:url('${F}/Pretendard-SemiBold.woff2')}
@font-face{font-family:'P';font-weight:500;src:url('${F}/Pretendard-Medium.woff2')}
*{margin:0;box-sizing:border-box;font-family:'P',sans-serif;-webkit-font-smoothing:antialiased}
.card{width:1080px;height:1080px;background:#fff;padding:76px 80px;position:relative;display:flex;flex-direction:column}
.title{font-size:84px;font-weight:900;line-height:1.14;color:${C.ink};letter-spacing:-3px}
.title .lite{font-weight:700;color:#3b4a42}
.hl{background:linear-gradient(transparent 52%,${C.gold} 52%);padding:0 8px;color:${C.green2}}
.hl.o{color:${C.orange}}
.sub{margin-top:26px;font-size:31px;color:${C.grey};font-weight:500;letter-spacing:-1px}
.cw{flex:1;display:flex;align-items:center;justify-content:center;margin-top:8px}
.wm{position:absolute;right:80px;bottom:62px;font-size:28px;color:#c2ccc6;font-weight:700;letter-spacing:-1px}
</style>`;
const page = (t,s,b) => `<!doctype html><html><head><meta charset="utf-8">${HEAD}</head><body><div class="card"><div class="title">${t}</div><div class="sub">${s}</div><div class="cw">${b}</div><div class="wm">@경제 플랫폼</div></div></body></html>`;
const T = (x,y,a,sz,w,fill,txt,ls=0) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${sz}" font-weight="${w}" fill="${fill}" letter-spacing="${ls}">${txt}</text>`;

// 1. 꺾은선
function line(d){
 const gap=(900-120)/(d.points.length-1), vals=d.points.map(p=>p.v), mx=Math.max(...vals), mn=Math.min(...vals);
 const Y=v=>440-((v-mn)/(mx-mn||1))*320;
 const pts=d.points.map((p,i)=>({x:120+i*gap,y:Y(p.v),...p}));
 const peak=d.peakIdx??0;
 let up='',dn='';
 pts.forEach((p,i)=>{const s=`${p.x},${p.y} `; if(i<=peak)up+=s; if(i>=peak)dn+=s;});
 const grid=[120,280,440].map(y=>`<line x1="60" y1="${y}" x2="900" y2="${y}" stroke="${C.line}" stroke-width="2"/>`).join('');
 const poly=`<polyline points="${up}" fill="none" stroke="${C.green2}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${dn}" fill="none" stroke="${C.orange}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
 const dots=pts.map((p,i)=>`<circle cx="${p.x}" cy="${p.y}" r="${i===pts.length-1?13:12}" fill="${i===pts.length-1?C.orange:C.green}"/>`).join('');
 const valz=pts.map((p,i)=>{const last=i===pts.length-1;const ty=p.y<160?p.y+56:p.y-28;return T(last?p.x-56:p.x,ty,last?'end':'middle',44,800,last?C.orange:C.ink,p.label,-2);}).join('');
 const xl=pts.map(p=>T(p.x,508,'middle',32,700,C.ink,p.x1,-1)+(p.x2?T(p.x,544,'middle',23,600,C.grey,p.x2):'')).join('');
 return `<svg width="920" height="560" viewBox="0 0 920 560">${grid}${poly}${dots}${valz}${xl}</svg>`;
}
// 2. 도넛
function donut(d){
 const cx=320,cy=300,r=200,sw=96, circ=2*Math.PI*r, big=(circ*d.big.pct/100).toFixed(1);
 return `<svg width="900" height="600" viewBox="0 0 900 600">
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.donutBg}" stroke-width="${sw}"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.green}" stroke-width="${sw}" stroke-dasharray="${big} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
  ${T(cx,cy-10,'middle',30,600,C.grey,d.center.top)}${T(cx,cy+54,'middle',78,900,C.green,d.center.big,-3)}
  ${T(700,210,'middle',34,700,C.ink,d.small.label)}${T(700,274,'middle',62,900,C.green,d.small.pct+'%',-2)}
  ${T(700,410,'middle',34,700,C.ink,d.big.label)}${T(700,474,'middle',62,900,C.donutLt,d.big.pct+'%',-2)}
 </svg>`;
}
// 3. 막대 비교
function bar2(d){
 const mx=Math.max(d.a.val,d.b.val), base=470, h=v=>(v/mx)*340;
 const col=(x,o)=>{const bh=h(o.val);return T(x+110,90,'middle',34,700,C.ink,o.label)+`<rect x="${x}" y="${base-bh}" width="220" height="${bh}" rx="10" fill="${o.color}"/>`+T(x+110,bh>150?base-bh+110:base-bh-30,'middle',46,900,bh>150?'#fff':o.color,o.cap,-2)+T(x+110,530,'middle',28,600,C.grey,o.sub);};
 return `<svg width="860" height="580" viewBox="0 0 860 580">${col(130,d.a)}${col(510,d.b)}</svg>`;
}
// 4. 계단/구간
function steps(d){
 const rowH=96,y0=40,maxv=Math.max(...d.rows.map(r=>r.bar));
 const rows=d.rows.map((r,i)=>{const y=y0+i*rowH,bw=(r.bar/maxv)*430,c=r.hot?C.orange:C.green2;
  return T(20,y+44,'start',34,800,C.ink,r.k,-1)+`<rect x="330" y="${y+14}" width="${bw}" height="56" rx="10" fill="${c}"/>`+T(330+bw+20,y+54,'start',38,900,c,r.v,-1);}).join('');
 const H=y0+d.rows.length*rowH+20;
 return `<svg width="900" height="${H}" viewBox="0 0 900 ${H}">${rows}</svg>`;
}
// 5. 한눈에 보기 표
function table(d){
 const rowH=96;const rows=d.rows.map((r,i)=>{const y=i*rowH;
  return `<rect x="0" y="${y}" width="900" height="${rowH}" fill="${i%2?'#f5f8f6':'#ffffff'}"/>`+T(34,y+60,'start',32,700,C.grey,r[0])+T(310,y+60,'start',36,800,C.ink,r[1],-1);}).join('');
 const H=d.rows.length*rowH;
 return `<svg width="900" height="${H}" viewBox="0 0 900 ${H}">${rows}</svg>`;
}

const samples=[
 {f:'01_line',t:'<span class="lite">금값,</span> 두 달째<br><span class="hl">숨 고르기</span> 중',s:'예시 데이터 · 국제 금 1돈(3.75g) 소매가 추이',
  body:line({peakIdx:1,points:[{v:52,label:'52만',x1:'7월'},{v:58,label:'58만',x1:'8월',x2:'고점'},{v:55,label:'55만',x1:'9월'},{v:51,label:'51만',x1:'10월'},{v:51,label:'51만',x1:'11월'},{v:46,label:'46만',x1:'12월',x2:'최근'}]})},
 {f:'02_donut',t:'연금 받는 10명 중<br>7명은 <span class="hl o">60만원</span> 미만',s:'예시 데이터 · 국민연금 수급자 월 수령액 분포',
  body:donut({center:{top:'60만원 미만',big:'7명'},small:{label:'60만원 이상',pct:30},big:{label:'60만원 미만',pct:70}})},
 {f:'03_bar2',t:'<span class="lite">2년 새</span> <span class="hl o">1억 6천</span><br>증발했다',s:'예시 데이터 · 수도권 34평 전고점 대비 현재가',
  body:bar2({a:{label:'2022년 고점',val:69,cap:'6.9억',sub:'그때 산 값',color:C.green2},b:{label:'2026년 최근',val:53,cap:'5.3억',sub:'요즘 거래',color:C.orange}})},
 {f:'04_steps',t:'정년 <span class="hl">65세</span>,<br>내 출생연도는?',s:'예시 데이터 · 출생연도별 정년 적용(가안)',
  body:steps({rows:[{k:'~1964년생',bar:62,v:'62세'},{k:'1965~69년생',bar:63,v:'63세'},{k:'1970~75년생',bar:64,v:'64세'},{k:'1976년~',bar:65,v:'65세',hot:true}]})},
 {f:'05_table',t:'<span class="lite">이 아파트,</span><br><span class="hl">한눈에</span> 보기',s:'예시 데이터 · 국토부 실거래·카카오맵 기준',
  body:table({rows:[['위치','경기 남양주 화도읍'],['입주','2019년 · 34평'],['2022 고점','5억 8,030만'],['최근 거래','4억 1,000만'],['가까운 곳','초등 5분 · 마석역 32분']]})},
];

(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1080,height:1080},deviceScaleFactor:2});
 for(const s of samples){
   fs.writeFileSync('/tmp/c.html',page(s.t,s.s,s.body));
   await p.goto('file:///tmp/c.html'); await p.waitForTimeout(250);
   await (await p.$('.card')).screenshot({path:`${DIR}/${s.f}.png`});
   console.log('✓',s.f);
 }
 await b.close();
})();
