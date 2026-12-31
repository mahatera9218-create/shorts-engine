// 페이지별 메타데이터 공통 헬퍼 (2026-12-31).
// 이전에는 루트 layout의 openGraph.url이 홈 주소(SITE_URL)로 고정돼 29개 페이지 전부
// og:url이 홈을 가리켰고, layout의 robots(index, follow) 때문에 404 페이지에도 noindex와
// index, follow가 함께 출력됐다. 이제 200 페이지는 각자 pageMetadata()로 자기 URL·자기 제목·
// index, follow를 갖고, 루트 layout에는 robots·og:url을 두지 않는다(404는 Next 기본 noindex만).
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./site";

// 홈 기본 제목 — app/layout.tsx의 title.default와 같은 문구를 쓴다.
export const HOME_TITLE = `${SITE_NAME} — 세무·절세·연금을 쉽게`;

// 200 응답 페이지의 기본 색인 정책. 색인 제외 페이지(미공개 도구·베타 랭킹)는 NOINDEX_ROBOTS를 넘긴다.
export const INDEX_ROBOTS: Metadata["robots"] = { index: true, follow: true };
export const NOINDEX_ROBOTS: Metadata["robots"] = { index: false, follow: false };

const OG_LOCALE = "ko_KR";

/** 경로를 사이트 절대 URL로 바꾼다. 홈("/")은 https://astacgroup.com (끝 슬래시 없음). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const p = path.startsWith("/") ? path : `/${path}`;
  return p === "/" ? SITE_URL : `${SITE_URL}${p}`;
}

/**
 * 페이지 메타데이터 한 벌: 자기참조 canonical, robots, 페이지별 og:url·og:title·og:description,
 * twitter 카드. title은 사이트명 접미사("| Yield Briefing")를 뺀 제목을 넘긴다 — 루트 layout의
 * title.template이 붙이고, og:title에는 같은 최종 제목을 그대로 넣는다.
 */
export function pageMetadata(input: {
  path: string;
  title?: string;
  description?: string;
  robots?: Metadata["robots"];
  type?: "website" | "article";
}): Metadata {
  const { path, title, description, robots = INDEX_ROBOTS, type = "website" } = input;
  const fullTitle = title ? `${title} | ${SITE_NAME}` : HOME_TITLE;
  const meta: Metadata = {
    alternates: { canonical: path },
    robots,
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: OG_LOCALE,
      url: absoluteUrl(path),
      title: fullTitle,
      ...(description ? { description } : {}),
    },
    twitter: {
      card: "summary",
      title: fullTitle,
      ...(description ? { description } : {}),
    },
  };
  if (title) meta.title = title;
  if (description) meta.description = description;
  return meta;
}
