import type { Metadata } from "next";

// 시설 위탁 세그먼트 랜딩 — 헤더 메뉴·메인 카드·sitemap에 노출.
export const metadata: Metadata = {
  title: "기업·호텔·공공기관 시설 위탁운영",
  description: "기업 사내 피트니스, 호텔 피트니스, 공공체육시설 위탁운영. 이용률을 만들고 보고서로 증명합니다.",
  alternates: { canonical: "/consulting/community2" },
  openGraph: {
    title: "기업·호텔·공공기관 시설 위탁운영",
    description: "기업 사내 피트니스, 호텔 피트니스, 공공체육시설 위탁운영. 이용률을 만들고 보고서로 증명합니다.",
    url: "/consulting/community2",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
