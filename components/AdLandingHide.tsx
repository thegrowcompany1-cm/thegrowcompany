"use client";

// 광고 전용 랜딩에서는 다른 페이지로 빠지는 링크(푸터 서비스 목록·SNS)를 숨긴다.
// 경로는 Header.tsx 의 "로고만 표시" 조건과 같게 유지한다.
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export const AD_LANDING_PATHS = ["/edu/sales-ops3", "/consulting/startup2", "/consulting/startup3", "/consulting/outsourcing3"];

export function isAdLanding(pathname: string | null) {
  if (!pathname) return false;
  return AD_LANDING_PATHS.includes(pathname) || pathname === "/lp" || pathname.startsWith("/lp/");
}

export default function AdLandingHide({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isAdLanding(pathname)) return null;
  return <>{children}</>;
}
