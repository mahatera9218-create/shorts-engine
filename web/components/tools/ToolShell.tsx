import Link from "next/link";
import type { ToolMeta } from "@/lib/tools/registry";
import { groupOf, getGroup, siblingTools, seeAlsoTools } from "@/lib/tools/registry";
import type { ToolGuide } from "@/lib/tools/guides";
import { getPostBySlug, stripHtml, SITE_NAME, SITE_URL } from "@/lib/wp";
import AdSlot from "@/components/AdSlot";

// 도구 공통 틀: 제목·대상·면책·활용 가이드·FAQ·근거(규칙 표)·관련 계산기/글.
// 계산/판정 화면(children)은 도구별 클라이언트 컴포넌트.
export default async function ToolShell({
  tool,
  basis,
  limits,
  intro,
  faq,
  guide,
  children,
}: {
  tool: ToolMeta;
  basis: { rule: string; value: string; source: string; url?: string }[];
  limits: string[];
  intro?: string[];
  faq?: { q: string; a: string }[];
  guide?: ToolGuide;
  children: React.ReactNode;
}) {
  const related = (await Promise.all(tool.related.map((s) => getPostBySlug(s)))).filter(
    (p): p is NonNullable<typeof p> => Boolean(p),
  );
  const siblings = siblingTools(tool.slug);
  const also = seeAlsoTools(tool.slug);
  const group = groupOf(tool.slug);
  const otherGroups = (tool.otherGroups ?? [])
    .map((k) => getGroup(k))
    .filter((g): g is NonNullable<typeof g> => Boolean(g && g.key !== tool.group));
  const allFaq = [...(faq ?? []), ...(guide?.faq ?? [])];
  return (
    <div className="container article tool-page">
      <nav className="crumbs" aria-label="위치">
        <Link href="/">홈</Link>
        <span aria-hidden>›</span>
        <Link href="/tools">세금 계산기</Link>
        {group ? (<><span aria-hidden>›</span><Link href={`/tools/group/${group.key}`}>{group.name}</Link></>) : null}
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "홈", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "세금 계산기", item: `${SITE_URL}/tools` },
              ...(group ? [{ "@type": "ListItem", position: 3, name: group.name, item: `${SITE_URL}/tools/group/${group.key}` }] : []),
              { "@type": "ListItem", position: group ? 4 : 3, name: tool.short, item: `${SITE_URL}/tools/${tool.slug}` },
            ],
          }),
        }}
      />
      <h1>{tool.title}</h1>
      <div className="byline">
        <span>{SITE_NAME}</span><span>·</span><span>{tool.checked} 기준 규칙</span>
      </div>
      <p className="tool-sub">{tool.description} · <b>대상</b> {tool.audience}</p>

      {intro && intro.length > 0 ? (
        <section className="tool-lead article-body">
          {intro.map((p, i) => <p key={i}>{p}</p>)}
        </section>
      ) : null}

      <section className="tool-panel" aria-label="계산기">
        <div className="tool-panel-head"><span aria-hidden>🧮</span> 계산해 보기</div>
        <div className="tool-panel-body">{children}</div>
      </section>
      <p className="tool-note-inline">
        ⚠️ 일반 정보 제공용 <b>대략 판정</b>입니다. 개별 사정(다른 소득·공제·특례)에 따라 달라질 수 있으니, 신고·가입 전 국세청(126)·국민건강보험공단·세무 전문가에게 확인하세요.
      </p>

      {guide ? (
        <section className="tool-guide article-body">
          <h2>이럴 때 쓰는 계산기</h2>
          {guide.useWhen.map((p, i) => <p key={i}>{p}</p>)}

          <h2>계산 예시</h2>
          <p className="tool-example-lead">{guide.example.title}</p>
          <figure className="wp-block-table">
            <table>
              <thead>
                <tr><th>입력</th><th>계산 결과</th></tr>
              </thead>
              <tbody>
                {guide.example.rows.map(([a, b], i) => (
                  <tr key={i}><td>{a}</td><td>{b}</td></tr>
                ))}
              </tbody>
            </table>
          </figure>
          {guide.example.note ? <p className="tool-example-note">{guide.example.note}</p> : null}

          <h2>결과를 실제로 쓸 때 확인할 점</h2>
          <ul>
            {guide.checklist.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </section>
      ) : null}

      <AdSlot />

      {allFaq.length > 0 ? (
        <section className="tool-section article-body">
          <h2>자주 묻는 질문</h2>
          {allFaq.map((f, i) => (
            <div key={i}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: allFaq.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              }),
            }}
          />
        </section>
      ) : null}

      <div className="tool-folds">
      <details className="tool-fold">
        <summary>계산·판정 기준 (출처)</summary>
        <figure className="wp-block-table basis">
          <table>
            <thead><tr><th>규칙</th><th>값</th><th>출처</th></tr></thead>
            <tbody>
              {basis.map((b, i) => (
                <tr key={i}>
                  <td>{b.rule}</td><td>{b.value}</td>
                  <td>{b.url ? <a href={b.url} target="_blank" rel="nofollow noopener">{b.source}</a> : b.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </details>

      <details className="tool-fold">
        <summary>이 도구가 다루지 않는 것</summary>
        <ul>{limits.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </details>
      </div>

      {siblings.length > 0 || also.length > 0 || otherGroups.length > 0 || related.length > 0 ? (
        <section className="tool-section">
          <h2>관련 계산기·가이드</h2>
          {siblings.length > 0 ? (
            <>
              <h3 className="tool-links-head">{group ? `${group.name} 계산기` : "같은 분류 계산기"}</h3>
              <ul className="tool-links">
                {siblings.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/tools/${t.slug}`}>{t.short}</Link>
                    <small>{t.audience}</small>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {also.length > 0 ? (
            <>
              <h3 className="tool-links-head">이어서 볼 계산기</h3>
              <ul className="tool-links">
                {also.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/tools/${t.slug}`}>{t.short}</Link>
                    <small>{t.audience}</small>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {otherGroups.length > 0 ? (
            <>
              <h3 className="tool-links-head">함께 보는 분류</h3>
              <ul className="tool-links">
                {otherGroups.map((g) => (
                  <li key={g.key}>
                    <Link href={`/tools/group/${g.key}`}>{g.name} 계산기 모음</Link>
                    <small>{g.desc}</small>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {related.length > 0 ? (
            <>
              <h3 className="tool-links-head">관련 가이드</h3>
              <ul className="tool-links">
                {related.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/${p.slug}`}>{stripHtml(p.title.rendered)}</Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <p className="tool-note-inline" style={{ marginTop: 14 }}>
            <Link href="/tools">계산기 전체 보기</Link>
            {group ? <> · <Link href={`/tools/group/${group.key}`}>{group.name} 계산기 모음</Link></> : null}
          </p>
        </section>
      ) : null}

      <div className="byline-foot">
        입력하신 값은 이 기기 안에서만 계산되며 서버로 전송·저장되지 않습니다. 이 도구는 세무·법률·보험 자문이 아니며, 규칙은 {tool.checked} 기준 공개 자료를 바탕으로 합니다.
      </div>
    </div>
  );
}
