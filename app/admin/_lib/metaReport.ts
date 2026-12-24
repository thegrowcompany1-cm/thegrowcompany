// 메타 광고 대시보드 데이터 조립 — 서버 전용. 화면·CSV·새로고침 액션이 같은 함수를 쓴다.
// 계정별로 호출하고, 실패한 계정은 이슈로 모아 화면 상단에 경고한다(성공한 계정만 합산).

import {
  metaConfig,
  getAccount,
  getTotals,
  getTree,
  getCampaignSeries,
  addMetrics,
  emptyMetrics,
  MetaError,
  type MetaAccount,
  type MetaIssueKind,
  type Metrics,
  type TreeRow,
  type SeriesRow,
} from "./metaApi";
import { resolveMetaPeriod, addMonths, monthFirst, prevMonthFirst, type MetaPeriod } from "./metaPeriod";
import { buildSheets, type Sheets } from "./metaSheets";
import { kstDateKey } from "./format";

const prevDay = (d: string) => new Date(Date.parse(d) - 86400000).toISOString().slice(0, 10);

export type MetaIssue = { accountId?: string; kind: MetaIssueKind; message: string };

export type Overview =
  | { configured: false; missing: string[] }
  | {
      configured: true;
      today: string;
      period: MetaPeriod;
      accounts: MetaAccount[];
      selected: string; // 계정 ID 또는 "all"
      included: MetaAccount[];
      currency: string;
      warnings: string[];
      issues: MetaIssue[];
      cur: Metrics;
      prev: Metrics;
      tree: TreeRow[];
      sheets: Sheets;
      /** 가장 오래된 조회 시각(ms) — 새로고침 제한·표시용 */
      fetchedAt: number | null;
    };

export type MetaParams = { range?: string; from?: string; to?: string; account?: string; month?: string };

export async function loadOverview(p: MetaParams): Promise<Overview> {
  const cfg = metaConfig();
  if (!cfg.ok) return { configured: false, missing: cfg.missing };

  const today = kstDateKey(new Date());
  const period = resolveMetaPeriod(p.range, p.from, p.to, today);

  const issues: MetaIssue[] = [];
  const addIssue = (accountId: string | undefined, e: unknown) => {
    const err =
      e instanceof MetaError ? e : new MetaError("other", "알 수 없는 오류가 발생했습니다.");
    // 같은 종류·같은 메시지는 한 번만 (토큰 오류는 모든 계정에서 똑같이 난다)
    if (!issues.some((i) => i.kind === err.kind && i.message === err.message)) {
      issues.push({ accountId, kind: err.kind, message: err.message });
    }
  };

  // 1) 계정 정보
  const infos = await Promise.allSettled(cfg.accountIds.map((id) => getAccount(id)));
  const accounts: MetaAccount[] = [];
  infos.forEach((r, i) => {
    if (r.status === "fulfilled") accounts.push(r.value);
    else addIssue(cfg.accountIds[i], r.reason);
  });

  const selected = p.account && accounts.some((a) => a.id === p.account) ? p.account : "all";
  const pool = selected === "all" ? accounts : accounts.filter((a) => a.id === selected);

  // 2) 통화·시간대 — 통화가 다르면 합산하지 않는다
  const warnings: string[] = [];
  const currency = pool[0]?.currency ?? "KRW";
  const included = pool.filter((a) => a.currency === currency);
  const excluded = pool.filter((a) => a.currency !== currency);
  if (excluded.length) {
    warnings.push(
      `통화가 달라 합산하지 않았습니다: ${excluded.map((a) => `${a.name}(${a.currency})`).join(", ")}. 계정 필터로 따로 보세요. 지금 화면은 ${currency} 계정만 합산합니다.`,
    );
  }
  const zones = new Set(included.map((a) => a.timezone).filter(Boolean));
  if (zones.size > 1) warnings.push(`계정마다 시간대가 다릅니다(${[...zones].join(", ")}). 날짜 경계가 계정별로 어긋날 수 있습니다.`);
  else if (zones.size === 1 && ![...zones][0].includes("Seoul")) {
    warnings.push(`광고 계정 시간대가 ${[...zones][0]}입니다. 날짜는 계정 시간대 기준이라 KST와 하루 정도 어긋날 수 있습니다.`);
  }
  for (const a of included) {
    if (a.status !== null && a.status !== 1) warnings.push(`${a.name}: 광고 계정 상태가 활성이 아닙니다(코드 ${a.status}).`);
  }

  // 3) 계정별 데이터
  // 주차별·월간 표용 캠페인 시계열: 일별은 전월 1일~오늘(요약 카드 비교용) + 선택한 달이 그보다 이전이면 그 달 전체, 월별은 최근 6개월
  const thisFirst = monthFirst(today);
  const pFirst = prevMonthFirst(today);
  const wantMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(p.month ?? "") && (p.month as string) <= thisFirst.slice(0, 7) ? (p.month as string) : thisFirst.slice(0, 7);
  const dailyRanges: [string, string][] = [[pFirst, today]];
  if (wantMonth < pFirst.slice(0, 7)) dailyRanges.push([`${wantMonth}-01`, addMonths(`${wantMonth}-01`, 1) > today ? today : prevDay(addMonths(`${wantMonth}-01`, 1))]);
  const monthlySince = addMonths(thisFirst, -5);
  let cur = emptyMetrics();
  let prev = emptyMetrics();
  const tree: TreeRow[] = [];
  const dailySeries: SeriesRow[] = [];
  const monthlySeries: SeriesRow[] = [];
  let fetchedAt: number | null = null;
  const seen = (at: number) => {
    fetchedAt = fetchedAt === null ? at : Math.min(fetchedAt, at);
  };

  await Promise.all(
    included.map(async (a) => {
      try {
        const [c, pv, t, d, mo] = await Promise.all([
          getTotals(a.id, period.from, period.to),
          getTotals(a.id, period.prevFrom, period.prevTo),
          getTree(a.id, period.from, period.to),
          Promise.all(dailyRanges.map(([f, t2]) => getCampaignSeries(a.id, f, t2, "1"))),
          getCampaignSeries(a.id, monthlySince, today, "monthly"),
        ]);
        cur = addMetrics(cur, c.m);
        prev = addMetrics(prev, pv.m);
        tree.push(...t.rows);
        for (const part of d) dailySeries.push(...part.rows);
        monthlySeries.push(...mo.rows);
        [c.at, pv.at, t.at, mo.at, ...d.map((x) => x.at)].forEach(seen);
      } catch (e) {
        addIssue(a.id, e);
      }
    }),
  );

  const keyed = (r: SeriesRow) => ({ key: `${r.accountId}:${r.campaignId}`, name: r.campaignName, date: r.date, m: r.m });
  const sheets = buildSheets({ month: wantMonth, today, daily: dailySeries.map(keyed), monthly: monthlySeries.map(keyed) });

  return { configured: true, today, period, accounts, selected, included, currency, warnings, issues, cur, prev, tree, sheets, fetchedAt };
}

// ── 파생 지표 ───────────────────────────────────────────────────────────────
export type Primary = "lead" | "purchase";
export const primaryOf = (m: Metrics): Primary => (m.leads > 0 || m.purchases === 0 ? "lead" : "purchase");
export const results = (m: Metrics, p: Primary) => (p === "lead" ? m.leads : m.purchases);
/** CPA = 광고비 ÷ 결과(리드 또는 구매). 결과가 0이면 null */
export const cpaOf = (m: Metrics, p: Primary): number | null => {
  const r = results(m, p);
  return r > 0 ? m.spend / r : null;
};
export const ctrOf = (m: Metrics) => (m.impressions > 0 ? (m.linkClicks / m.impressions) * 100 : null);
export const cpcOf = (m: Metrics) => (m.linkClicks > 0 ? m.spend / m.linkClicks : null);
export const roasOf = (m: Metrics) => (m.spend > 0 && m.purchaseValue > 0 ? m.purchaseValue / m.spend : null);

/** 증감률(%) — 이전 값이 0이면 null */
export const changePct = (cur: number | null, prev: number | null): number | null =>
  cur === null || prev === null || prev === 0 ? null : ((cur - prev) / prev) * 100;

// ── 캠페인 → 광고세트 → 광고 트리 ──────────────────────────────────────────
export type Node = {
  key: string;
  level: "campaign" | "adset" | "ad";
  name: string;
  m: Metrics;
  children: Node[];
};

const byCpaDesc = (p: Primary) => (a: Node, b: Node) => {
  const ca = cpaOf(a.m, p);
  const cb = cpaOf(b.m, p);
  if (ca !== null && cb !== null) return cb - ca;
  if (ca !== null) return -1; // 결과가 있는 행이 먼저, 결과 없는 행은 광고비 큰 순으로 뒤에
  if (cb !== null) return 1;
  return b.m.spend - a.m.spend;
};

export function buildTree(rows: TreeRow[], p: Primary): Node[] {
  const camps = new Map<string, Node>();
  const sets = new Map<string, Node>();
  const k = (...parts: string[]) => parts.join("|");
  for (const r of rows) {
    if (r.level === "campaign") {
      camps.set(k(r.accountId, r.campaignId), { key: k("c", r.accountId, r.campaignId), level: "campaign", name: r.campaignName || r.campaignId, m: r.m, children: [] });
    }
  }
  for (const r of rows) {
    if (r.level === "adset") {
      const n: Node = { key: k("s", r.accountId, r.adsetId), level: "adset", name: r.adsetName || r.adsetId, m: r.m, children: [] };
      sets.set(k(r.accountId, r.adsetId), n);
      camps.get(k(r.accountId, r.campaignId))?.children.push(n);
    }
  }
  for (const r of rows) {
    if (r.level === "ad") {
      sets.get(k(r.accountId, r.adsetId))?.children.push({ key: k("a", r.accountId, r.adId), level: "ad", name: r.adName || r.adId, m: r.m, children: [] });
    }
  }
  const cmp = byCpaDesc(p);
  const out = [...camps.values()].sort(cmp);
  for (const c of out) {
    c.children.sort(cmp);
    for (const s of c.children) s.children.sort(cmp);
  }
  return out;
}
