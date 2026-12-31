import type { MetadataRoute } from "next";
import { getPosts, getAllPages, postCategory, SITE_URL, CATEGORY_ORDER } from "@/lib/wp";
import { TOOLS, TOOL_GROUPS, toolsInGroup } from "@/lib/tools/registry";

export const revalidate = 3600;

// 2026-12-24: 홈 본문 보강·그룹 허브에 '함께 보면 좋은 계산기' 추가로 내용이 실제로 바뀐 날.
// (2026-12-31: 다른 19개 페이지의 lastmod는 그대로 두고, 아래 10개만 이번 변경일로 올렸다 —
//  /tools 허브·계산기 7개(rental-income, dependent-nhis, gift-tax, income-tax, property-tax,
//  brokerage, seller-vat)·/p/privacy·/p/terms. 홈·그룹 허브 4개는 12-24 값을 유지.)
const HUB_CONTENT_UPDATED = "2026-12-24";
// 2026-12-31: /tools 허브 본문(FAQ·설명)을 정비한 날.
const TOOLS_HUB_UPDATED = "2026-12-31";

// 계산기 페이지 본문·링크 수정일(updated)이 있으면 그날, 없으면 규칙 확인일(checked).
const toolUpdated = (t: { checked: string; updated?: string }) => t.updated ?? t.checked;

// 원래 문자열 그대로(형식 유지) 가장 최근 날짜를 고른다. 시간대 표기가 섞여도 정확하도록 시각으로 비교.
function newest(dates: Array<string | undefined>): string | undefined {
  const parsed = dates
    .filter((d): d is string => !!d)
    .map((d) => ({ d, t: Date.parse(d) || 0 }));
  if (parsed.length === 0) return undefined;
  parsed.sort((a, b) => b.t - a.t);
  return parsed[0].d;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts(100);
  const pages = await getAllPages();
  const publishedTools = TOOLS.filter((t) => t.published);

  const postUrls = posts.map((p) => ({
    url: `${SITE_URL}/${p.slug}`,
    lastModified: p.modified,
  }));
  // 고정 페이지: frontmatter에 적어 둔 마지막 수정일. 없으면 lastmod 생략.
  const pageUrls = pages.map((p) => ({
    url: `${SITE_URL}/p/${p.slug}`,
    lastModified: p.modified,
  }));

  // 글 3개 이상인 카테고리만 사이트맵에 넣는다(얇은 카테고리는 noindex라 제외).
  const catUrls = CATEGORY_ORDER.map((c) => ({
    slug: c.slug,
    count: posts.filter((p) => postCategory(p)?.slug === c.slug).length,
  }))
    .filter((c) => c.count >= 3)
    .map((c) => ({
      url: `${SITE_URL}/category/${c.slug}`,
      lastModified: posts.find((p) => postCategory(p)?.slug === c.slug)?.modified,
    }));
  // 계산기 그룹 페이지: 허브 본문을 마지막으로 고친 날(HUB_CONTENT_UPDATED).
  // 계산기 한 개의 수정은 그 계산기 URL의 lastmod로만 반영한다.
  const groupUrls = TOOL_GROUPS.filter((g) => toolsInGroup(g.key).length > 0).map((g) => ({
    url: `${SITE_URL}/tools/group/${g.key}`,
    lastModified: HUB_CONTENT_UPDATED,
  }));
  const toolUrls = publishedTools.length > 0
    ? [
        // /tools 허브는 본문을 마지막으로 고친 날(2026-12-31).
        { url: `${SITE_URL}/tools`, lastModified: TOOLS_HUB_UPDATED },
        ...groupUrls,
        ...publishedTools.map((t) => ({ url: `${SITE_URL}/tools/${t.slug}`, lastModified: toolUpdated(t) })),
      ]
    : [];
  // 홈은 홈 본문과 글 중 가장 최근에 바뀐 날짜(계산기 개별 수정은 홈 본문 변경이 아니다).
  const homeUpdated = newest([
    ...posts.map((p) => p.modified),
    HUB_CONTENT_UPDATED,
  ]);
  return [{ url: SITE_URL, lastModified: homeUpdated }, ...catUrls, ...toolUrls, ...postUrls, ...pageUrls];
}
