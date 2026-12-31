import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPageBySlug,
  getAllPageSlugs,
  stripHtml,
  SITE_DESC,
} from "@/lib/wp";
import { pageMetadata } from "@/lib/seo";

// 고정 페이지별 설명(og:description·meta description). 목록에 없으면 사이트 기본 설명을 쓴다.
const PAGE_DESCRIPTIONS: Record<string, string> = {
  about: "Yield Briefing(일드레터)이 세금·부동산·상속증여·건강보험·연금 계산기를 만들고 숫자를 검증하는 방법을 소개합니다.",
  contact: "Yield Briefing에 정보 정정·계산기 오류·광고·인용 문의를 보내는 방법과 답변 절차를 안내합니다.",
  disclaimer: "Yield Briefing의 글과 계산 결과가 일반 정보이며 세무·법률 자문이 아님을 알리고, 결과를 쓸 때 확인할 점을 정리합니다.",
  editorial: "Yield Briefing이 공식 자료를 기준으로 글과 계산기를 만들고, 오류를 정정하는 원칙을 밝힙니다.",
  privacy: "Yield Briefing의 개인정보처리방침: 수집하는 정보, 쿠키·광고, 계산기 입력값 처리, 이용자의 권리를 안내합니다.",
  terms: "Yield Briefing 이용약관: 콘텐츠 저작권, 이용자의 의무, 계산기 이용, 책임의 범위와 문의 방법을 정합니다.",
};

// 고정 페이지도 빌드 때 전부 미리 만든다(완전 정적). 서버리스 렌더 없음 → 5xx 여지 0.
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = await getAllPageSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const page = await getPageBySlug(decodeURIComponent(params.slug));
  if (!page) return { title: "페이지를 찾을 수 없음" };
  return pageMetadata({
    path: `/p/${page.slug}`,
    title: stripHtml(page.title.rendered),
    description: PAGE_DESCRIPTIONS[page.slug] ?? SITE_DESC,
  });
}

export default async function WpPage({
  params,
}: {
  params: { slug: string };
}) {
  const page = await getPageBySlug(decodeURIComponent(params.slug));
  if (!page) notFound();

  return (
    <article className="container article">
      <h1 dangerouslySetInnerHTML={{ __html: page.title.rendered }} />
      <div
        className="article-body"
        dangerouslySetInnerHTML={{ __html: page.content.rendered }}
      />
    </article>
  );
}
