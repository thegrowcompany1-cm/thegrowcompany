// ─────────────────────────────────────────────────────────────────────────────
// 관리자 홈 — 사업별 광고비 · DB · CPA (/admin)
//
//  · 서버 컴포넌트. 접근 제어는 requireAdmin() 한 줄(ADMIN_EMAILS) — 권한이 없으면 404.
//  · 광고비는 메타 Marketing API(서버 직접 호출, 캐시 1시간), DB 수는 구글 시트 집계 웹앱(docs/apps-script/db-stats.gs).
//  · 월 선택: ?month=YYYY-MM. 사업 분류는 lib/adBusinessMap.ts. 회원 현황은 /admin/members.
// ─────────────────────────────────────────────────────────────────────────────

import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "./_lib/guard";
import { loadAdDashboard, type AdParams } from "./_lib/adDashboard";
import AdDashboard from "./_components/AdDashboard";
import AdminSkeleton from "./_components/AdminSkeleton";

export const metadata: Metadata = {
  title: { absolute: "광고 · DB | 관리자 | 더그로우컴퍼니" },
  robots: { index: false, follow: false },
};

const s = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireAdmin();
  const sp = await searchParams;
  const params: AdParams = { month: s(sp.month) };
  // 권한 확인이 끝난 뒤에만 골격을 먼저 내보낸다(비관리자는 여기까지 오지 않고 404).
  return (
    <Suspense key={params.month ?? "now"} fallback={<AdminSkeleton active="marketing" email={ctx.email} />}>
      <Loaded params={params} email={ctx.email} />
    </Suspense>
  );
}

async function Loaded({ params, email }: { params: AdParams; email: string }) {
  const data = await loadAdDashboard(params);
  return <AdDashboard data={data} params={params} email={email} />;
}
