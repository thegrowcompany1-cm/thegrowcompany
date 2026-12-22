// ─────────────────────────────────────────────────────────────────────────────
// 상담 신청 + 유입 경로 CSV — /admin/leads/export?range=today|7d|30d|custom[&from=&to=]
//
//  · 페이지와 같은 권한 검사(getAdminContext). null 이면 404 로 존재를 숨긴다.
//  · 화면과 같은 loadLeads() 를 쓴다. CSV 에는 연락처·이메일 전체가 들어간다(다운로드한 파일은 관리 책임이 있다).
// ─────────────────────────────────────────────────────────────────────────────

import { getAdminContext } from "../../_lib/guard";
import { kstDateTime, formatPhone } from "../../_lib/format";
import { resolvePeriod, loadLeads, channelLabel, STATUS_LABEL, LEAD_CAP } from "../../_lib/leads";

export const dynamic = "force-dynamic";

const HEADERS = [
  "접수일시(KST)", "성함", "연락처", "이메일", "폼", "신청페이지",
  "최초채널", "최초source", "최초medium", "최초campaign", "최초content", "최초term", "최초유입페이지", "최초리퍼러", "최초유입일시(KST)",
  "마지막채널", "마지막source", "마지막medium", "마지막campaign", "마지막content", "마지막term", "마지막유입페이지", "마지막리퍼러", "마지막유입일시(KST)",
  "상태", "계약금액", "계약일시(KST)", "메모",
];

/** CSV 한 칸 — 큰따옴표 이중화 + 수식 시작 문자(=,+,-,@) 앞에 작은따옴표(CSV 인젝션 방지) */
function cell(value: string): string {
  const v = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const ctx = await getAdminContext();
  if (!ctx) return new Response(null, { status: 404 });

  const sp = new URL(req.url).searchParams;
  const period = resolvePeriod(sp.get("range") ?? undefined, sp.get("from") ?? undefined, sp.get("to") ?? undefined);

  const { rows, error } = await loadLeads(ctx, period, LEAD_CAP);
  if (error) return new Response(`조회 실패: ${error}`, { status: 500 });

  const lines = [
    HEADERS.map(cell).join(","),
    ...rows.map((r) =>
      [
        kstDateTime(r.created_at),
        r.name,
        formatPhone(r.phone),
        r.email ?? "",
        r.form_source,
        r.page_path ?? "",
        channelLabel(r.first_channel),
        r.first_source ?? "",
        r.first_medium ?? "",
        r.first_campaign ?? "",
        r.first_content ?? "",
        r.first_term ?? "",
        r.first_landing ?? "",
        r.first_referrer ?? "",
        kstDateTime(r.first_touch_at),
        channelLabel(r.last_channel),
        r.last_source ?? "",
        r.last_medium ?? "",
        r.last_campaign ?? "",
        r.last_content ?? "",
        r.last_term ?? "",
        r.last_landing ?? "",
        r.last_referrer ?? "",
        kstDateTime(r.last_touch_at),
        STATUS_LABEL[r.status] ?? r.status,
        r.contract_amount != null ? String(r.contract_amount) : "",
        kstDateTime(r.contracted_at),
        r.memo ?? "",
      ]
        .map(cell)
        .join(","),
    ),
  ];

  const body = "﻿" + lines.join("\r\n") + "\r\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${period.fromKey}_${period.toKey}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
