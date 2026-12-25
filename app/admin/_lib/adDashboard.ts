// 광고비 · DB · CPA 대시보드 데이터 — 서버 전용. /admin 화면과 새로고침 액션이 같은 함수를 쓴다.
//
//  · 광고비: 메타 Marketing API(캠페인 단위, 캐시 1시간). KRW 계정은 월별 행 그대로, USD 계정은 일별 행을 날짜별 환율로 원화 환산.
//  · DB 수: 구글 시트 집계 웹앱(sheetStats.ts). 설정이 없거나 실패하면 DB·CPA 는 0 이 아니라 null("-")로 둔다.
//  · 사업 분류는 lib/adBusinessMap.ts. 권한 오류 등으로 못 읽은 계정은 건너뛰고 issues 에 계정 ID 와 함께 남긴다.

import { BUSINESSES, classifyCampaign, type BizKey } from "@/lib/adBusinessMap";
import { metaConfig, getAccount, getCampaignSeries, MetaError, type MetaAccount, type MetaIssueKind, type SeriesRow } from "./metaApi";
import { addMonths, monthFirst } from "./metaPeriod";
import { getFxTable, type FxTable } from "./fx";
import { getSheetStats, type SheetStatsResult } from "./sheetStats";
import { kstDateKey } from "./format";

export type AdIssue = { accountId?: string; kind: MetaIssueKind | "fx"; message: string };
export type BizRow = {
  key: BizKey;
  label: string;
  color: string;
  /** 6개월(마지막이 선택한 달) 원화 광고비 */
  spend: number[];
  /** 그중 USD 계정에서 쓴 달러(표시용) */
  usd: number[];
  /** DB 건수. 시트를 못 읽었으면 null */
  db: (number | null)[];
};
export type Unclassified = { name: string; accountId: string; spend: number };

export type AdData =
  | { configured: false; missing: string[] }
  | {
      configured: true;
      today: string;
      month: string; // YYYY-MM
      monthLabel: string;
      prevMonth: string;
      nextMonth: string | null;
      months: { key: string; label: string }[];
      businesses: BizRow[];
      /** 미분류 광고비(6개월) 와 선택한 달 목록 */
      otherSpend: number[];
      otherUsd: number[];
      unclassified: Unclassified[];
      fx: { asOf: string; rate: number } | null;
      issues: AdIssue[];
      warnings: string[];
      excluded: string[]; // 못 읽은 계정 ID
      sheet: { ok: true; updatedAt: string; warnings: string[] } | { ok: false; reason: "not-configured" | "failed"; message: string };
      fetchedAt: number | null;
    };

export type AdParams = { month?: string };

const lastDay = (first: string) => new Date(Date.parse(addMonths(first, 1)) - 86_400_000).toISOString().slice(0, 10);

export async function loadAdDashboard(p: AdParams): Promise<AdData> {
  const cfg = metaConfig();
  if (!cfg.ok) return { configured: false, missing: cfg.missing };

  const today = kstDateKey(new Date());
  const thisMonth = monthFirst(today).slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(p.month ?? "") && (p.month as string) <= thisMonth ? (p.month as string) : thisMonth;
  const firsts = Array.from({ length: 6 }, (_, i) => addMonths(`${month}-01`, i - 5));
  const months = firsts.map((f) => ({ key: f.slice(0, 7), label: `${Number(f.slice(5, 7))}월` }));
  const until = (f: string) => {
    const l = lastDay(f);
    return l > today ? today : l;
  };

  const issues: AdIssue[] = [];
  const warnings: string[] = [];
  const addIssue = (accountId: string | undefined, e: unknown) => {
    const err = e instanceof MetaError ? e : new MetaError("other", e instanceof Error ? e.message.slice(0, 200) : "알 수 없는 오류가 발생했습니다.");
    if (!issues.some((i) => i.accountId === accountId && i.kind === err.kind && i.message === err.message)) {
      issues.push({ accountId, kind: err.kind, message: err.message });
    }
  };

  // DB 수(시트)는 광고비와 무관하므로 먼저 출발시킨다. getSheetStats 는 throw 하지 않는다.
  const sheetP: Promise<SheetStatsResult> = getSheetStats();

  // 1) 계정 정보 — 못 읽은 계정은 건너뛴다
  const excluded: string[] = [];
  const infos = await Promise.allSettled(cfg.accountIds.map((id) => getAccount(id)));
  const accounts: MetaAccount[] = [];
  infos.forEach((r, i) => {
    if (r.status === "fulfilled") accounts.push(r.value);
    else {
      excluded.push(cfg.accountIds[i]);
      addIssue(cfg.accountIds[i], r.reason);
    }
  });
  const usable: MetaAccount[] = [];
  for (const a of accounts) {
    if (a.currency !== "KRW" && a.currency !== "USD") {
      excluded.push(a.id);
      warnings.push(`계정 ${a.id}(${a.name}): 통화가 ${a.currency}라 합산하지 않았습니다. 원화·달러 계정만 지원합니다.`);
    } else {
      usable.push(a);
      if (a.status !== null && a.status !== 1) warnings.push(`계정 ${a.id}(${a.name}): 광고 계정 상태가 활성이 아닙니다(코드 ${a.status}).`);
    }
  }

  // 2) 환율 — USD 계정이 있을 때만
  let fx: FxTable | null = null;
  let usdAccounts = usable.filter((a) => a.currency === "USD");
  if (usdAccounts.length) {
    try {
      fx = await getFxTable(firsts[0], until(firsts[5]));
    } catch (e) {
      issues.push({ kind: "fx", message: e instanceof Error ? e.message : "환율 조회 실패" });
      for (const a of usdAccounts) excluded.push(a.id);
      warnings.push("환율을 불러오지 못해 달러 계정은 이번 합계에서 제외했습니다.");
      usdAccounts = [];
    }
  }
  const included = usable.filter((a) => a.currency === "KRW" || (fx !== null && a.currency === "USD"));

  // 3) 광고비 시계열
  const bizIdx = new Map<BizKey | "other", number>();
  const businesses: BizRow[] = BUSINESSES.map((b, i) => {
    bizIdx.set(b.key, i);
    return { ...b, spend: Array(6).fill(0), usd: Array(6).fill(0), db: Array(6).fill(null) };
  });
  const otherSpend: number[] = Array(6).fill(0);
  const otherUsd: number[] = Array(6).fill(0);
  const unclassifiedMap = new Map<string, Unclassified>();
  let fetchedAt: number | null = null;
  const seen = (at: number) => {
    fetchedAt = fetchedAt === null ? at : Math.min(fetchedAt, at);
  };

  await Promise.all(
    included.map(async (a) => {
      try {
        let rows: { r: SeriesRow; mi: number }[] = [];
        if (a.currency === "KRW") {
          const res = await getCampaignSeries(a.id, firsts[0], until(firsts[5]), "monthly");
          seen(res.at);
          rows = res.rows.map((r) => ({ r, mi: months.findIndex((m) => m.key === r.date.slice(0, 7)) }));
        } else {
          // 달러 계정은 날짜별 환율이 필요하므로 일별로, 달마다 따로 불러 페이지 한도에 걸리지 않게 한다
          const parts = await Promise.all(firsts.map((f) => getCampaignSeries(a.id, f, until(f), "1")));
          parts.forEach((res, mi) => {
            if (mi === 5) seen(res.at); // 조회 시각은 선택한 달 기준 — 지난달들은 더 길게 캐시된다
            for (const r of res.rows) rows.push({ r, mi });
          });
        }
        for (const { r, mi } of rows) {
          if (mi < 0 || r.m.spend <= 0) continue;
          const usd = a.currency === "USD";
          const krw = usd && fx ? r.m.spend * fx.rateFor(r.date) : r.m.spend;
          const biz = classifyCampaign(a.id, r.campaignName);
          if (biz) {
            const row = businesses[bizIdx.get(biz) as number];
            row.spend[mi] += krw;
            if (usd) row.usd[mi] += r.m.spend;
          } else {
            otherSpend[mi] += krw;
            if (usd) otherUsd[mi] += r.m.spend;
            if (mi === 5) {
              const k = `${a.id}|${r.campaignId}`;
              const cur = unclassifiedMap.get(k) ?? { name: r.campaignName, accountId: a.id, spend: 0 };
              cur.spend += krw;
              unclassifiedMap.set(k, cur);
            }
          }
        }
      } catch (e) {
        excluded.push(a.id);
        addIssue(a.id, e);
      }
    }),
  );

  // 4) DB 수
  const sheetRes = await sheetP;
  let sheet: Extract<AdData, { configured: true }>["sheet"];
  if (sheetRes.ok) {
    seen(sheetRes.stats.at);
    sheet = { ok: true, updatedAt: sheetRes.stats.updatedAt, warnings: sheetRes.stats.warnings };
    for (const b of businesses) b.db = months.map((m) => sheetRes.stats.counts[b.key]?.[m.key] ?? 0);
  } else {
    sheet = sheetRes;
  }

  const rate = fx ? fx.rateFor(until(firsts[5])) : null;
  return {
    configured: true,
    today,
    month,
    monthLabel: `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`,
    prevMonth: addMonths(`${month}-01`, -1).slice(0, 7),
    nextMonth: month < thisMonth ? addMonths(`${month}-01`, 1).slice(0, 7) : null,
    months,
    businesses,
    otherSpend,
    otherUsd,
    unclassified: [...unclassifiedMap.values()].sort((x, y) => y.spend - x.spend),
    fx: fx && rate ? { asOf: fx.asOf, rate } : null,
    issues,
    warnings,
    excluded: [...new Set(excluded)],
    sheet,
    fetchedAt,
  };
}

// ── 파생 값 ─────────────────────────────────────────────────────────────────
/** CPA = 광고비 ÷ DB. DB 가 0 이거나 모르면 null */
export const cpa = (spend: number, db: number | null): number | null => (db !== null && db > 0 ? spend / db : null);
