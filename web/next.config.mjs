/** @type {import('next').NextConfig} */
const wpHost = (() => {
  try {
    return new URL(process.env.WP_API_BASE || "https://astacgroup.com/wp-json/wp/v2").hostname;
  } catch {
    return "astacgroup.com";
  }
})();

const nextConfig = {
  reactStrictMode: true,
  // 워드프레스 미디어(도식·이미지)를 next/image로 최적화하려면 호스트를 허용해야 한다.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: wpHost },
      { protocol: "https", hostname: "*.gravatar.com" },
    ],
  },
  // 빌드 시 WP가 잠깐 안 떠도 배포가 막히지 않게(런타임 ISR로 채움).
  experimental: {
    missingSuspenseWithCSRBailout: false,
  },
  // 옛 주소 → 지금 페이지 301 영구 리다이렉트.
  // 2024년에 이 도메인에 있던 워드프레스 글 주소와, 2026-11-29 사이트를 순수 계산기 사이트로
  // 바꾸며 삭제한 AI 가이드 글 15편의 주소를 가장 가까운 현행 계산기·허브로 보낸다.
  // 모든 목적지는 실제로 200을 반환하는 현행 라우트라 301 한 홉으로 도착한다(체인 없음).
  // statusCode 301 = 진짜 301(permanent: true는 308).
  async redirects() {
    const old = [
      // ---- 옛 워드프레스 글 → 현행 계산기 ----------------
      // 국민연금 실업크레딧 → 실업급여 계산기(고용보험·실업 계열)
      ["/gukmin-yeongeum-sileop-credit", "/tools/unemployment"],
      // 내일배움카드(고용보험 직업훈련) → 실업급여 계산기
      ["/naeil-baeum-card", "/tools/unemployment"],
      // 고용보험 실업급여 요건 → 실업급여 계산기
      ["/goyong-boheom-sileop-geupyeo-yogeon", "/tools/unemployment"],
      // 금융소득 종합과세(2,000만원 초과) → 종합소득세 계산기 (2026-12-24: 삭제된 글 → 현행 계산기)
      ["/geumyung-sodeuk-jonghap-gwase", "/tools/income-tax"],
      // 예금 이자 소득세(15.4%) → 종합소득세 계산기 (2026-12-24: 삭제된 글 → 현행 계산기)
      ["/yegeum-ija-sodeukse", "/tools/income-tax"],
      // 연금 수령 한도 → 연금저축·IRP 세액공제 계산기 (2026-12-24: 삭제된 글 → 현행 계산기)
      ["/yeongeum-suryeong-hando", "/tools/pension-credit"],
      // 건강보험 임의계속가입 → 건강보험 피부양자 자격 판정 (2026-12-24: 삭제된 글 → 현행 계산기)
      ["/geonbo-imui-gyesok-gaip", "/tools/dependent-nhis"],
      // 옛 홈 주소 → 홈
      ["/home", "/"],
      // ---- 2026-11-16: 대응이 정확한 옛 글 → 현행 계산기 ----
      // 퇴직금 세금 계산 → 퇴직소득세 계산기
      ["/toejikgeum-se-gyesan", "/tools/retirement-tax"],
      // 재산세 납기(재산세 안내) → 주택 재산세 계산기
      ["/jaesan-se-nap-gi", "/tools/property-tax"],
      // 증여 vs 상속 어디가 유리 → 상속·증여 계산기 허브 (2026-12-24: 삭제된 글 → 허브)
      ["/jeungyeo-vs-sangsok-eoddi-yuri", "/tools/group/gift"],
      // 부가세 환급 요건 → 온라인 셀러 부가세(간이·일반) 비교
      ["/budaese-hwangeup-yogeon", "/tools/seller-vat"],
      // ---- 2026-12-31: 3개월 노출이 남아 있던 옛 404 → 현행 계산기 ----
      // 부가세 간이·일반 신고 안내 → 온라인 셀러 간이과세·일반과세 비교
      ["/budaese-gagan-singo", "/tools/seller-vat"],
      // ---- 2026-12-24: 11-29 삭제된 AI 가이드 글 15편 → 주제가 맞는 현행 계산기·허브 ----
      // 연금저축·IRP 세액공제 → 연금저축·IRP 세액공제 계산기
      ["/yeongeum-irp-semuchul-gongje-2026", "/tools/pension-credit"],
      // 사업자등록 기준 → 블로거·유튜버 사업자등록 필요 여부 판정
      ["/saeopja-deungnok-gijun", "/tools/creator-business"],
      // 주택 취득세율 → 주택 취득세 계산기
      ["/chwideukse-seyul-jutaek", "/tools/acquisition-tax"],
      // 1주택 양도 비과세 → 양도소득세 계산기
      ["/yangdose-1jutaek-bigwase", "/tools/capital-gains"],
      // 지역 건강보험 산정 → 건강보험 피부양자 자격 판정
      ["/jiyeok-geonbo-san-jeong", "/tools/dependent-nhis"],
      // 소득세율표 2026 → 종합소득세 계산기
      ["/sodeukse-yulpyo-2026", "/tools/income-tax"],
      // 임대소득 신고 → 주택 월세 분리과세·종합과세 비교
      ["/imdae-sodeuk-sinmungo", "/tools/rental-income"],
      // 부동산 증여 vs 상속 → 상속·증여 계산기 허브
      ["/budongsan-jeungyeo-vs-sangsok", "/tools/group/gift"],
      // 피부양자 자격 요건 → 건강보험 피부양자 자격 판정
      ["/pibuyangja-jagyeok-yogeon", "/tools/dependent-nhis"],
      // ISA vs 연금저축 → 연금저축·IRP 세액공제 계산기
      ["/isa-vs-yeongeum-jeochuk", "/tools/pension-credit"],
      // 증여세 신고 방법 → 증여세 계산기
      ["/jeungyeose-singo-bangbeop", "/tools/gift-tax"],
      // 종부세 기본공제 → 종합부동산세 계산기
      ["/jongbuse-gibon-gongje", "/tools/jongbuse"],
      // 증여세 공제 10년 → 증여세 계산기
      ["/jeungyeose-gongje-10nyeon", "/tools/gift-tax"],
      // 셀러 간이·일반 과세 차이 → 온라인 셀러 간이과세·일반과세 비교
      ["/seller-ganyi-ilban-gwase-chai", "/tools/seller-vat"],
      // 5월 종합소득세 신고 → 종합소득세 계산기
      ["/jonghap-sodeukse-singo-5wol", "/tools/income-tax"],
    ];
    // 301(permanent)로 보낸다. 요청이 `/옛주소/` 처럼 슬래시로 끝나면 Next가 먼저
    // `/옛주소`로 308 정규화한 뒤 이 301을 타므로, 두 형태 모두 결국 같은 페이지(200)로 도착한다.
    return old.map(([source, destination]) => ({ source, destination, statusCode: 301 }));
  },
  // 정적 이미지는 오래 캐시(PageSpeed '효율적인 캐시 수명').
  async headers() {
    const long = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/logo.webp", headers: long },
      { source: "/icon.png", headers: long },
    ];
  },
};

export default nextConfig;
