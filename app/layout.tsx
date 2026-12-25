import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MetaPixel from "@/components/MetaPixel";
import ScrollDepthTracker from "@/components/ScrollDepthTracker";
import VisitTracker from "@/components/VisitTracker";
import AttributionTracker from "@/components/AttributionTracker";
import SeminarPosterModal from "@/components/SeminarPosterModal";
import KakaoChatButton from "@/components/KakaoChatButton";
import { SITE_URL, SITE_NAME, OG_IMAGE } from "@/lib/site";

// Noto Sans KR 라틴 서브셋(가변, 굵기 100~900 한 파일). 구글 서버에서 빌드 때 내려받지 않도록 저장소에 둔다.
// 이전 설정(next/font/google, subsets: ["latin"])과 같은 글리프 범위라 한글은 예전처럼 시스템 글꼴로 이어진다.
const notoSansKR = localFont({
  src: "./fonts/NotoSansKR-latin-variable.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-noto-sans-kr",
});

// GA4 측정 ID — .env.local 의 NEXT_PUBLIC_GA_ID 로 주입한다.
// 값이 없으면 <GoogleAnalytics> 를 아예 렌더하지 않아 gtag.js 도 로드되지 않는다.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const DEFAULT_TITLE =
  "더그로우컴퍼니 | 헬스장·필라테스 창업, 운영, 마케팅 전문 솔루션";
const DEFAULT_DESC =
  "헬스장마케팅·필라테스마케팅부터 헬스장운영·필라테스운영, 위탁운영, 창업까지. 더그로우컴퍼니가 피트니스 비즈니스의 모든 단계를 전문 솔루션으로 지원합니다.";

// 모바일 뷰포트: 폭을 기기 폭에 맞추고 축소/핀치줌으로 뭉개지지 않게 (가로 오버플로우 방지와 병행)
// 핀치줌/더블탭줌 차단 (요청에 따른 설정 — 저시력 사용자의 화면 확대 접근성에 영향을 줄 수 있음)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | 더그로우컴퍼니",
  },
  description: DEFAULT_DESC,
  keywords: [
    "헬스장마케팅",
    "필라테스마케팅",
    "헬스장운영",
    "필라테스운영",
    "위탁운영",
    "헬스장창업",
    "필라테스창업",
    "피트니스 인테리어",
    "피트니스 솔루션",
    "더그로우컴퍼니",
  ],
  applicationName: SITE_NAME,
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESC,
    locale: "ko_KR",
    images: [{ url: OG_IMAGE, width: 210, height: 60, alt: "더그로우컴퍼니 로고" }],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESC,
    images: [OG_IMAGE],
  },
  verification: {
    google: "Ilqz7S6mWtvQoW9Ac-HslaXPiLTxaa8-A6YXFx-mbG8",
    other: {
      "naver-site-verification": "87d094f3a884ddc47196bdcfe790daab74615b50",
    },
  },
};

// 조직(Organization) 구조화 데이터 (JSON-LD)
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "주식회사 더그로우컴퍼니",
  alternateName: "더그로우컴퍼니",
  url: SITE_URL,
  logo: `${SITE_URL}/logos/thegrow-logo.png`,
  email: "thegrow_company@naver.com",
  telephone: "1551-4476",
  address: {
    "@type": "PostalAddress",
    streetAddress: "봉수대로 806 (연희동, 인천아시아드주경기장) 1층",
    addressLocality: "서구",
    addressRegion: "인천광역시",
    addressCountry: "KR",
  },
  sameAs: [
    "https://www.instagram.com/thegrow.company/",
    "https://www.youtube.com/channel/UCEao-xnVVfb3W3f3X_eARQw",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={notoSansKR.variable}>
      <head>
        {/* Organization JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        {/* 페이지별 메타 픽셀 — 경로 판정은 컴포넌트가 하므로 여기 한 번만 둔다.
            픽셀 추가는 lib/metaPixel.ts 의 PIXEL_MAP 만 고치면 된다. */}
        <MetaPixel />
        {/* GA4 스크롤 깊이·체류 이벤트 — gtag 가 로드된 경우에만 동작한다.
            GoogleAnalytics 와 MetaPixel 은 손대지 않는다. */}
        <ScrollDepthTracker />
        {/* 자체 익명 방문 추적 — /admin/ga 의 실시간 방문자·여정·섹션 이탈. /admin 과 봇은 제외 (components/VisitTracker.tsx) */}
        <VisitTracker />
        {/* 유입 경로(최초·마지막) 저장 + 세션별 채널 기록 — 규칙은 lib/attribution.ts · docs/utm-rules.md */}
        <AttributionTracker />
        {/* 창업·위탁 컨설팅 랜딩 오른쪽 하단 카카오톡 채널 문의 버튼 (components/KakaoChatButton.tsx) */}
        <KakaoChatButton />
        {/* 세미나 중앙 포스터 모달 — 제외 경로·종료 시각(POPUP_UNTIL)은 components/SeminarPosterModal.tsx 상단 */}
        <SeminarPosterModal />
      </body>
      {/* GA4 (gtag.js) — 측정 ID 가 설정된 경우에만 로드 */}
      {GA_ID ? <GoogleAnalytics gaId={GA_ID} /> : null}
    </html>
  );
}
