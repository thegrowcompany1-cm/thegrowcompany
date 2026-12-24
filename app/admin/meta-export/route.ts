// ─────────────────────────────────────────────────────────────────────────────
// 메타 광고 CSV — /admin/meta-export?range=…&account=…  (홈 화면과 같은 기간·계정 조건)
//
//  · 페이지와 같은 권한 검사(getAdminContext). null 이면 404.
//  · 화면과 같은 loadOverview() 를 쓴다(캐시를 공유). 캠페인·광고세트·광고를 "단계" 열로 한 파일에 담는다.
// ─────────────────────────────────────────────────────────────────────────────

import { getAdminContext } from "../_lib/guard";
import { loadOverview, primaryOf, cpaOf, cpcOf, ctrOf, roasOf, buildTree, type Node } from "../_lib/metaReport";

export const dynamic = "force-dynamic";

const HEADERS = ["단계", "캠페인", "광고세트", "광고", "광고비", "노출", "링크클릭", "CTR(%)", "CPC", "메타리드", "메타구매", "구매금액", "CPA", "ROAS", "통화", "기간"];
const LABEL = { campaign: "캠페인", adset: "광고세트", ad: "광고" } as const;

/** CSV 한 칸 — 큰따옴표 이중화 + 수식 시작 문자(=,+,-,@) 앞에 작은따옴표(CSV 인젝션 방지) */
function cell(value: string): string {
  const v = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}
const n2 = (n: number | null, d = 2) => (n === null ? "" : String(Number(n.toFixed(d))));

export async function GET(req: Request) {
  const ctx = await getAdminContext();
  if (!ctx) return new Response(null, { status: 404 });

  const sp = new URL(req.url).searchParams;
  const ov = await loadOverview({
    range: sp.get("range") ?? undefined,
    from: sp.get("from") ?? undefined,
    to: sp.get("to") ?? undefined,
    account: sp.get("account") ?? undefined,
    trend: sp.get("trend") ?? undefined,
  });
  if (!ov.configured) return new Response("메타 연동 설정이 없습니다.", { status: 400 });
  if (ov.issues.length && ov.fetchedAt === null) {
    return new Response(`조회 실패: ${ov.issues[0].message}`, { status: 502 });
  }

  const prim = primaryOf(ov.cur);
  const period = `${ov.period.from}~${ov.period.to}`;
  const lines = [HEADERS.map(cell).join(",")];
  const walk = (n: Node, path: string[]) => {
    const p = [...path, n.name];
    lines.push(
      [
        LABEL[n.level],
        p[0] ?? "",
        n.level === "campaign" ? "" : p[1] ?? "",
        n.level === "ad" ? p[2] ?? "" : "",
        n2(n.m.spend),
        n2(n.m.impressions, 0),
        n2(n.m.linkClicks, 0),
        n2(ctrOf(n.m)),
        n2(cpcOf(n.m)),
        n2(n.m.leads, 0),
        n2(n.m.purchases, 0),
        n2(n.m.purchaseValue),
        n2(cpaOf(n.m, prim)),
        n2(roasOf(n.m)),
        ov.currency,
        period,
      ]
        .map(cell)
        .join(","),
    );
    n.children.forEach((c) => walk(c, p));
  };
  buildTree(ov.tree, prim).forEach((c) => walk(c, []));

  const body = "﻿" + lines.join("\r\n") + "\r\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="meta-ads-${ov.period.from}_${ov.period.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
