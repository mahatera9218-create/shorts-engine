// next.config.mjs 의 redirects() 검증 스크립트.
// 실행: npm run verify:redirects  (또는 node scripts/verify-redirects.mjs)
// 확인 항목: 301 상태·중복 source 없음·현행 라우트와 source 충돌 없음·
//           모든 destination이 실제 200 라우트(단일 홉, 체인 없음).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextConfig from "../next.config.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, "..");

function fail(msg) {
  console.error("✗ " + msg);
  process.exitCode = 1;
}

function readRegistry() {
  const src = fs.readFileSync(path.join(webRoot, "lib", "tools", "registry.ts"), "utf8");
  const toolsBlock = src.slice(src.indexOf("export const TOOLS"), src.indexOf("export const TOOL_GROUPS"));
  const tools = [...toolsBlock.matchAll(/\{\s*slug:\s*"([^"]+)"[\s\S]*?published:\s*(true|false)/g)]
    .filter((m) => m[2] === "true")
    .map((m) => m[1]);
  const groupsBlock = src.slice(src.indexOf("export const TOOL_GROUPS"));
  const groups = [...groupsBlock.matchAll(/\{\s*key:\s*"([^"]+)"/g)].map((m) => m[1]);
  return { tools, groups };
}

function readPageSlugs() {
  const dir = path.join(webRoot, "content", "pages");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const raw = fs.readFileSync(path.join(dir, f), "utf8");
      const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const slugLine = m && m[1].match(/^slug:\s*(.+)$/m);
      return slugLine ? slugLine[1].trim().replace(/^["']|["']$/g, "") : f.replace(/\.md$/, "");
    });
}

const { tools, groups } = readRegistry();
const staticRoutes = new Set(["/", "/tools"]);
for (const g of groups) staticRoutes.add(`/tools/group/${g}`);
for (const t of tools) staticRoutes.add(`/tools/${t}`);
for (const p of readPageSlugs()) staticRoutes.add(`/p/${p}`);

const redirects = await nextConfig.redirects();
const sources = new Map();

for (const r of redirects) {
  if (!r.source?.startsWith("/")) fail(`source가 /로 시작하지 않음: ${JSON.stringify(r)}`);
  if (!r.destination?.startsWith("/")) fail(`destination이 내부 경로가 아님: ${r.source} → ${r.destination}`);
  if (r.statusCode !== 301) fail(`301이 아님(${r.statusCode}): ${r.source}`);
  if (sources.has(r.source)) fail(`중복 source: ${r.source}`);
  sources.set(r.source, r.destination);
  if (r.source === r.destination) fail(`자기 자신으로 리다이렉트: ${r.source}`);
  if (staticRoutes.has(r.source)) fail(`source가 현행 라우트와 충돌: ${r.source}`);
}

// destination이 다른 리다이렉트의 source이면 2단계(체인)다.
for (const [source, destination] of sources) {
  if (sources.has(destination)) fail(`301 체인(2홉): ${source} → ${destination} → ${sources.get(destination)}`);
  if (!staticRoutes.has(destination)) fail(`destination 라우트 없음: ${source} → ${destination}`);
}

// 소스 파일이 실제 존재하는지(정적 라우트) 확인.
for (const r of redirects) {
  if (r.destination === "/") continue;
  if (r.destination.startsWith("/tools/group/")) {
    const f = path.join(webRoot, "app", "tools", "group", "[group]", "page.tsx");
    if (!fs.existsSync(f)) fail(`그룹 라우트 파일 없음: ${f}`);
  } else if (r.destination.startsWith("/tools/")) {
    const f = path.join(webRoot, "app", "tools", "[slug]", "page.tsx");
    if (!fs.existsSync(f)) fail(`계산기 라우트 파일 없음: ${f}`);
  }
}

// 빌드 결과(.next/server/app)가 있으면 destination별 HTML 산출물이 실제로 있는지도 확인한다.
const buildDir = path.join(webRoot, ".next", "server", "app");
let checkedBuild = false;
if (fs.existsSync(buildDir)) {
  checkedBuild = true;
  for (const [source, destination] of sources) {
    const rel = destination === "/" ? "index.html" : destination.replace(/^\//, "") + ".html";
    if (!fs.existsSync(path.join(buildDir, rel))) fail(`빌드 산출물 없음(${destination}, from ${source}): ${rel}`);
  }
}

if (process.exitCode) {
  console.error(`\n리다이렉트 검증 실패: redirects ${redirects.length}건, source ${sources.size}건`);
} else {
  console.log(`✓ 리다이렉트 ${redirects.length}건 통과 — 단일 홉 301, 중복·충돌·체인 0건, 모든 destination이 현행 라우트(${checkedBuild ? ", 빌드 HTML 확인" : "라우트 목록 기준"})`);
  console.log("  destination별 정리:");
  const byDest = {};
  for (const [, d] of sources) byDest[d] = (byDest[d] || 0) + 1;
  for (const [d, n] of Object.entries(byDest).sort((a, b) => b[1] - a[1])) console.log(`   ${String(n).padStart(2)} → ${d}`);
}
