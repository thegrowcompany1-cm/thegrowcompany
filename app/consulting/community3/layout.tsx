import type { Metadata } from "next";

// 시설 위탁 세그먼트 랜딩 — 헤더 메뉴·메인 카드·sitemap에 노출.
export const metadata: Metadata = {
  title: "대학교 체육시설 위탁운영",
  description: "학기와 방학에 맞춘 대학교 체육시설 위탁운영. 리뉴얼부터 프로그램, 운영까지 한 팀이 맡습니다.",
  alternates: { canonical: "/consulting/community3" },
  openGraph: {
    title: "대학교 체육시설 위탁운영",
    description: "학기와 방학에 맞춘 대학교 체육시설 위탁운영. 리뉴얼부터 프로그램, 운영까지 한 팀이 맡습니다.",
    url: "/consulting/community3",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
