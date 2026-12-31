import Link from "next/link";
import { getPosts } from "@/lib/wp";
import { TOOLS, TOOL_GROUPS, toolsInGroup } from "@/lib/tools/registry";
import PostCard from "@/components/PostCard";

import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, SITE_DESC, EDITOR_NAME } from "@/lib/wp";
import { pageMetadata } from "@/lib/seo";

// 홈도 빌드 때 미리 만든다(완전 정적). 새 글은 배포 때 반영.
export const dynamic = "force-static";

// 홈 메타: 자기참조 canonical(https://astacgroup.com) · og:url 홈 · index, follow.
export const metadata: Metadata = pageMetadata({ path: "/", description: SITE_DESC });

// 분류별 소개 문단 — 계산기의 실제 내용(registry·guides)에 있는 사실만 적는다.
const GROUP_INTRO: Record<string, string> = {
  property:
    "집을 살 때는 취득세, 보유하는 동안은 재산세와 종합부동산세, 팔 때는 양도소득세, 세를 놓을 때는 임대소득세를 따져야 합니다. 중개보수 상한과 전월세 전환 금액도 함께 계산합니다.",
  gift:
    "상속세와 증여세는 세율(10~50% 누진)은 같고 공제가 다릅니다. 일괄공제 5억원·배우자공제와 증여재산공제, 10년 합산을 반영해 낼 세금을 계산합니다.",
  income:
    "월세·온라인 판매·블로그·유튜브 수익·프리랜서 소득은 신고 방식과 세금이 제각각입니다. 사업자등록 필요 여부부터 부가세·종합소득세·퇴직소득세까지 벌이 형태별로 계산합니다.",
  insurance:
    "직장인 4대보험료, 실업급여, 건강보험 피부양자 자격, 연금저축·IRP 세액공제를 계산합니다. 월급·퇴직·부업처럼 생활이 바뀌는 시점에 꺼내 쓰는 계산기입니다.",
};

const HOME_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "계산 결과를 그대로 세금 신고에 써도 되나요?",
    a: "계산기는 소득세법·지방세법·상속세및증여세법 등 공개된 규칙으로 만든 '대략 판정'입니다. 특례·감면·가산세·기납부세액처럼 개별 사정에 따라 달라지는 부분은 반영되지 않으므로, 방향과 규모를 잡는 데 쓰고 신고 전에는 국세청(126)이나 세무 전문가의 확인을 권합니다.",
  },
  {
    q: "입력한 금액이 서버에 저장되나요?",
    a: "아니요. 계산은 브라우저(내 기기) 안에서만 이뤄지고 입력값은 서버로 보내지 않습니다. 로그인이나 회원가입도 필요 없습니다.",
  },
  {
    q: "세율·보험료율은 어느 시점 기준인가요?",
    a: "계산기마다 제목 아래에 '기준 규칙' 날짜를 표시하고, 그 시점에 공개된 자료를 반영했습니다. 세율·공제 한도·보험료율은 해마다 바뀌므로 신고·계약 직전에는 각 계산기 아래의 출처와 국세청·국민건강보험공단·고용센터 공고를 한 번 더 확인하세요.",
  },
  {
    q: "계산 결과는 어디까지 믿고, 무엇을 더 확인해야 하나요?",
    a: "숫자를 넣으면 세금 1차 가늠치가 나오고, 결과 아래 '결과를 실제로 쓸 때 확인할 점'과 '이 도구가 다루지 않는 것'에 빠진 범위를 적어 두었습니다. 예를 들어 양도소득세 계산기는 일시적 2주택·상생임대 같은 특례를, 상속세 계산기는 금융재산 상속공제를 다루지 않습니다. 해당되는 항목이 있으면 세무서나 전문가에게 확인하세요.",
  },
];

export default async function Home() {
  const posts = await getPosts(6);
  const tools = TOOLS.filter((t) => t.published);

  return (
    <div className="container">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, description: SITE_DESC, inLanguage: "ko-KR" },
            { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/logo.webp`, founder: { "@type": "Person", name: EDITOR_NAME } },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: HOME_FAQ.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]),
        }}
      />
      <section className="intro">
        <div>
          <h1>세금·연금, 내 경우 바로 계산</h1>
          <p>
            {process.env.NEXT_PUBLIC_INTRO_DESC ||
              "숫자만 넣으면 내 상황에 맞는 답이 나옵니다. 계산 과정은 공식 자료 기준, 입력값은 기기 안에서만."}
          </p>
        </div>
      </section>

      {/* 분류 4개 카드. 각 분류 페이지로 들어간다(2026-11-08). */}
      {tools.length > 0 ? (
        <section className="tools-home" aria-label="세금 계산기">
          <div className="tools-home-head">
            <h2>🧮 세금 계산기</h2>
            <Link href="/tools" className="tools-home-all">
              전체 {tools.length}개 보기 →
            </Link>
          </div>
          <div className="tool-grid">
            {TOOL_GROUPS.map((g) => {
              const gt = toolsInGroup(g.key);
              if (gt.length === 0) return null;
              return (
                <Link key={g.key} href={`/tools/group/${g.key}`} className="tool-card cat-card">
                  <span className="tool-card-name">{g.name}</span>
                  <span className="tool-card-aud">{g.desc}</span>
                  <span className="tool-card-go">{gt.length}개 계산기 →</span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {tools.length > 0 ? (
        <section className="tool-guide article-body" aria-label="계산기 분류별 안내">
          <h2>상황별로 어떤 계산기를 쓰나요</h2>
          <p>
            지금 열려 있는 계산기는 {tools.length}개이고, 집·상속증여·소득사업·건강보험연금 네 가지 상황으로 나눠
            두었습니다. 같은 금액이라도 월급인지 사업소득인지, 집을 살 때인지 팔 때인지, 받는 사람이 자녀인지
            배우자인지에 따라 세금이 달라지기 때문에 먼저 내 상황이 속한 분류를 고르는 것이 시작입니다.
          </p>
          <p>
            모든 계산기는 공개된 법령·고시 규칙을 코드로 옮겨 만들었고, 계산에 쓴 규칙과 출처, 다루지 못한 범위를
            각 페이지 아래에 함께 밝힙니다. 숫자를 넣기 전에 어떤 계산기인지 먼저 훑어보셔도 좋습니다.
          </p>

          {TOOL_GROUPS.map((g) => {
            const gt = toolsInGroup(g.key);
            if (gt.length === 0) return null;
            return (
              <div key={g.key} className="tool-group">
                <div className="tool-group-head">
                  <h2>
                    <Link href={`/tools/group/${g.key}`}>{g.name}</Link>
                  </h2>
                  <span>{g.desc}</span>
                </div>
                <p>{GROUP_INTRO[g.key]}</p>
                <ul className="tool-links">
                  {gt.map((t) => (
                    <li key={t.slug}>
                      <Link href={`/tools/${t.slug}`}>{t.title}</Link>
                      <small>{t.description}</small>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ) : null}

      <section className="tool-guide article-body" aria-label="이용 방법">
        <h2>이용 방법</h2>
        <ol>
          <li>
            <b>분류 고르기</b> — 지금 궁금한 일이 집·상속증여·소득사업·건강보험연금 중 어디에 속하는지 고릅니다.
            위 분류 카드나 목록에서 계산기를 선택합니다.
          </li>
          <li>
            <b>숫자 넣기</b> — 금액·기간·관계처럼 계산기가 요구하는 값만 입력합니다. 입력값은 브라우저 안에서만
            계산되고 서버로 전송·저장되지 않습니다.
          </li>
          <li>
            <b>결과와 근거 확인</b> — 결과 아래의 '이럴 때 쓰는 계산기', '결과를 실제로 쓸 때 확인할 점',
            '계산·판정 기준(출처)', '이 도구가 다루지 않는 것'을 함께 읽고 내 경우에 해당하는지 확인합니다.
          </li>
          <li>
            <b>공식 창구에서 확정</b> — 신고·계약 전에는 계산기가 다루지 않는 특례와 최신 세율을 국세청(126)·
            국민건강보험공단·고용센터·세무 전문가에게 확인합니다.
          </li>
        </ol>
      </section>

      <section className="tool-section article-body" aria-label="자주 묻는 질문">
        <h2>자주 묻는 질문</h2>
        {HOME_FAQ.map((f, i) => (
          <div key={i}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </section>

      {posts.length > 0 ? (
        <section aria-label="정보 글">
          <h2 className="feed-head">세금·연금 가이드</h2>
          <div className="feed">
            {posts.map((post, i) => (
              <PostCard key={post.id} post={post} priority={i === 0} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
