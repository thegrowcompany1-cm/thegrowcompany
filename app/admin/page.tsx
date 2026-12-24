// ─────────────────────────────────────────────────────────────────────────────
// 관리자 홈 — 메타 광고 성과 (/admin)
//
//  · 서버 컴포넌트. 접근 제어는 requireAdmin() 한 줄(ADMIN_EMAILS) — 권한이 없으면 404.
//  · 데이터는 DB 가 아니라 메타 Marketing API 를 서버에서 직접 불러 Next 캐시(1시간)에 둔다. 토큰은 서버 밖으로 나가지 않는다.
//  · 기간: ?range=thisweek|lastweek|thismonth|lastmonth|custom[&from=&to=] (KST, 주 시작 월요일), ?account=계정ID, ?trend=week|month
//  · 회원 현황은 /admin/members 로 옮겼다. 화면 본문은 _components/MetaDashboard.tsx.
// ─────────────────────────────────────────────────────────────────────────────

import type { Metadata } from "next";
import { requireAdmin } from "./_lib/guard";
import { loadOverview, type MetaParams } from "./_lib/metaReport";
import MetaDashboard from "./_components/MetaDashboard";

export const metadata: Metadata = {
  title: { absolute: "메타 광고 | 관리자 | 더그로우컴퍼니" },
  robots: { index: false, follow: false },
};

const s = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireAdmin();
  const sp = await searchParams;
  const params: MetaParams = { range: s(sp.range), from: s(sp.from), to: s(sp.to), account: s(sp.account), trend: s(sp.trend) };
  const ov = await loadOverview(params);
  return <MetaDashboard ov={ov} params={params} email={ctx.email} />;
}
