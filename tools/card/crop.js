// 썸네일 1:1 중앙 크롭 — node crop.js <입력이미지> [출력.jpg] [크기]
// 어떤 비율이 들어와도 중앙 기준 정사각 크롭 + 리사이즈 + JPEG(품질88). 네이버 업로드 규격.
// ※ 입력 이미지의 출처·저작권 판단은 사용자(대표) 책임. 이 도구는 자르기만 한다.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const inp = process.argv[2];
const out = process.argv[3] || inp.replace(/\.[^.]+$/, '') + '_1x1.jpg';
const size = parseInt(process.argv[4] || '1024', 10);
if(!inp || !fs.existsSync(inp)){ console.error('입력 이미지 경로가 필요합니다: node crop.js <img> [out.jpg] [size]'); process.exit(1); }

const b64 = fs.readFileSync(inp).toString('base64');
const ext = (path.extname(inp).slice(1) || 'png').toLowerCase();
const mime = ext==='jpg'?'jpeg':ext;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0}
  .box{width:${size}px;height:${size}px;overflow:hidden;
       background-image:url('data:image/${mime};base64,${b64}');
       background-size:cover;background-position:center center;background-repeat:no-repeat}
</style></head><body><div class="box" id="box"></div></body></html>`;

(async()=>{
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport:{width:size,height:size}, deviceScaleFactor:1 });
  await p.setContent(html);
  await p.waitForTimeout(150);
  await (await p.$('#box')).screenshot({ path: out, type:'jpeg', quality:88 });
  await browser.close();
  console.log('✓ 1:1 크롭 완료 →', out, `(${size}x${size}, JPEG q88)`);
})();
