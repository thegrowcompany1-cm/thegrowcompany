import type { Metadata } from "next";

// 메타 광고 전용 매장 위탁 간단 랜딩(C안). 원본·B안과 중복 노출되지 않도록 색인하지 않는다.
//  · robots: index/follow 모두 false, canonical 없음, sitemap·헤더·메인에 넣지 않는다.
export const metadata: Metadata = {
  title: "헬스장·필라테스 위탁운영 무료 방문 진단 | 더그로우컴퍼니",
  description: "매출이 안 나오는 헬스장·필라테스, 현장에 직접 가서 막힌 지점을 찾습니다. 비용 없이 무료 방문 진단을 신청하세요.",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
