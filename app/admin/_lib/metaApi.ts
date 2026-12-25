// 메타 Marketing API 호출 — 서버 전용. DB·크론 없이 직접 부르고 Next 캐시(1시간)에 둔다.
//
//  · 토큰(META_SYSTEM_TOKEN)은 서버 환경변수에서만 읽고 Authorization 헤더로만 보낸다.
//    URL·로그·응답·에러 메시지에 넣지 않는다(에러 메시지는 토큰 문자열을 걸러서 쓴다).
//  · 계정 목록은 META_AD_ACCOUNT_IDS(쉼표 구분, act_ 접두사는 있어도 없어도 된다).
//  · 호출이 실패하면 캐시 함수 안에서 throw 한다 → unstable_cache 는 실패를 저장하지 않는다(고쳐진 뒤 바로 반영).
//  · "use client" 파일에서 import 하지 않는다.

import { unstable_cache } from "next/cache";

export const META_CACHE_TAG = "meta-insights";
export const META_CACHE_SECONDS = 3600;
const API_VERSION = process.env.META_API_VERSION?.trim() || "v23.0";
const GRAPH = "https://graph.facebook.com";
const MAX_PAGES = 10;

// ── 설정 ────────────────────────────────────────────────────────────────────
export function metaConfig(): { ok: true; accountIds: string[] } | { ok: false; missing: string[] } {
  const token = process.env.META_SYSTEM_TOKEN?.trim();
  const raw = process.env.META_AD_ACCOUNT_IDS?.trim();
  const missing: string[] = [];
  if (!token) missing.push("META_SYSTEM_TOKEN");
  if (!raw) missing.push("META_AD_ACCOUNT_IDS");
  const ids = (raw ?? "")
    .split(",")
    .map((s) => s.trim().replace(/^act_/i, ""))
    .filter((s) => /^\d{5,20}$/.test(s));
  if (raw && ids.length === 0) missing.push("META_AD_ACCOUNT_IDS(형식 오류)");
  if (missing.length) return { ok: false, missing };
  return { ok: true, accountIds: [...new Set(ids)] };
}

// ── 오류 ────────────────────────────────────────────────────────────────────
export type MetaIssueKind = "token" | "permission" | "rate" | "network" | "other";
export class MetaError extends Error {
  kind: MetaIssueKind;
  code?: number;
  constructor(kind: MetaIssueKind, message: string, code?: number) {
    super(message);
    this.kind = kind;
    this.code = code;
  }
}

function sanitize(msg: string): string {
  const token = process.env.META_SYSTEM_TOKEN?.trim();
  let m = msg;
  if (token) m = m.split(token).join("[token]");
  return m.replace(/access_token=[^&\s"]+/gi, "access_token=[hidden]").slice(0, 300);
}

function classify(code: number | undefined, sub: number | undefined, status: number): MetaIssueKind {
  if (code === 190 || status === 401) return "token"; // 만료·무효·로그아웃
  if (code === 10 || code === 200 || code === 299 || (code !== undefined && code >= 200 && code < 300) || status === 403) return "permission";
  if (code === 4 || code === 17 || code === 32 || code === 341 || code === 613 || code === 80004) return "rate";
  void sub;
  return "other";
}

type GraphErr = { error?: { message?: string; code?: number; error_subcode?: number } };

async function graph<T>(urlOrPath: string, params?: Record<string, string>): Promise<T> {
  const token = process.env.META_SYSTEM_TOKEN?.trim();
  if (!token) throw new MetaError("token", "META_SYSTEM_TOKEN 이 설정되지 않았습니다.");
  let url: URL;
  if (urlOrPath.startsWith("https://")) {
    url = new URL(urlOrPath);
    if (url.origin !== GRAPH) throw new MetaError("other", "예상하지 못한 페이지 주소입니다.");
  } else {
    url = new URL(`${GRAPH}/${API_VERSION}/${urlOrPath}`);
    for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, v);
  }
  let res: Response;
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(25_000) });
  } catch {
    throw new MetaError("network", "메타 서버에 연결하지 못했습니다(시간 초과 포함).");
  }
  const json = (await res.json().catch(() => null)) as (T & GraphErr) | null;
  if (!res.ok || json?.error) {
    const e = json?.error;
    throw new MetaError(classify(e?.code, e?.error_subcode, res.status), sanitize(e?.message ?? `HTTP ${res.status}`), e?.code);
  }
  return json as T;
}

// ── 계정 정보 ───────────────────────────────────────────────────────────────
export type MetaAccount = { id: string; name: string; currency: string; timezone: string; status: number | null };

const loadAccount = unstable_cache(
  async (id: string): Promise<MetaAccount> => {
    const r = await graph<{ name?: string; currency?: string; timezone_name?: string; account_status?: number }>(`act_${id}`, {
      fields: "name,currency,timezone_name,account_status",
    });
    return { id, name: r.name ?? `act_${id}`, currency: r.currency ?? "KRW", timezone: r.timezone_name ?? "", status: r.account_status ?? null };
  },
  ["meta-account-v1"],
  { revalidate: META_CACHE_SECONDS, tags: [META_CACHE_TAG] },
);
export const getAccount = (id: string) => loadAccount(id);

// ── 인사이트 ────────────────────────────────────────────────────────────────
export type Metrics = {
  spend: number;
  impressions: number;
  linkClicks: number;
  leads: number;
  purchases: number;
  purchaseValue: number;
};
export const emptyMetrics = (): Metrics => ({ spend: 0, impressions: 0, linkClicks: 0, leads: 0, purchases: 0, purchaseValue: 0 });

type Action = { action_type: string; value: string };
type InsightRow = {
  date_start?: string;
  campaign_id?: string;
  campaign_name?: string;
  adset_id?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
  spend?: string;
  impressions?: string;
  inline_link_clicks?: string;
  actions?: Action[];
  action_values?: Action[];
};
type Page = { data: InsightRow[]; paging?: { next?: string } };

// 같은 전환이 종류별로 중복해서 나오므로(합산하면 두 배) 우선순위 첫 번째 한 종류만 쓴다.
const LEAD_TYPES = ["lead", "offsite_conversion.fb_pixel_lead", "onsite_conversion.lead_grouped"];
const PURCHASE_TYPES = ["purchase", "omni_purchase", "offsite_conversion.fb_pixel_purchase"];
function pick(list: Action[] | undefined, types: string[]): number {
  if (!list?.length) return 0;
  for (const t of types) {
    const a = list.find((x) => x.action_type === t);
    if (a) return Number(a.value) || 0;
  }
  return 0;
}
function toMetrics(r: InsightRow): Metrics {
  return {
    spend: Number(r.spend) || 0,
    impressions: Number(r.impressions) || 0,
    linkClicks: Number(r.inline_link_clicks) || 0,
    leads: pick(r.actions, LEAD_TYPES),
    purchases: pick(r.actions, PURCHASE_TYPES),
    purchaseValue: pick(r.action_values, PURCHASE_TYPES),
  };
}
export function addMetrics(a: Metrics, b: Metrics): Metrics {
  return {
    spend: a.spend + b.spend,
    impressions: a.impressions + b.impressions,
    linkClicks: a.linkClicks + b.linkClicks,
    leads: a.leads + b.leads,
    purchases: a.purchases + b.purchases,
    purchaseValue: a.purchaseValue + b.purchaseValue,
  };
}

async function insights(accountId: string, params: Record<string, string>): Promise<InsightRow[]> {
  const rows: InsightRow[] = [];
  let page = await graph<Page>(`act_${accountId}/insights`, { limit: "500", ...params });
  rows.push(...(page.data ?? []));
  for (let i = 1; i < MAX_PAGES && page.paging?.next; i++) {
    page = await graph<Page>(page.paging.next);
    rows.push(...(page.data ?? []));
  }
  return rows;
}

const BASE_FIELDS = "spend,impressions,inline_link_clicks,actions,action_values";
const range = (since: string, until: string) => JSON.stringify({ since, until });

/** 기간 합계 (계정 단위) */
const loadTotals = unstable_cache(
  async (accountId: string, since: string, until: string): Promise<{ m: Metrics; at: number }> => {
    const rows = await insights(accountId, { level: "account", fields: BASE_FIELDS, time_range: range(since, until) });
    return { m: rows.map(toMetrics).reduce(addMetrics, emptyMetrics()), at: Date.now() };
  },
  ["meta-totals-v1"],
  { revalidate: META_CACHE_SECONDS, tags: [META_CACHE_TAG] },
);
export const getTotals = (accountId: string, since: string, until: string) => loadTotals(accountId, since, until);

/** 일별 합계 (계정 단위) — 추이 차트용 */
const loadDaily = unstable_cache(
  async (accountId: string, since: string, until: string): Promise<{ days: { date: string; m: Metrics }[]; at: number }> => {
    const rows = await insights(accountId, {
      level: "account",
      fields: BASE_FIELDS,
      time_increment: "1",
      time_range: range(since, until),
    });
    return {
      days: rows.filter((r) => r.date_start).map((r) => ({ date: r.date_start as string, m: toMetrics(r) })),
      at: Date.now(),
    };
  },
  ["meta-daily-v1"],
  { revalidate: META_CACHE_SECONDS, tags: [META_CACHE_TAG] },
);
export const getDaily = (accountId: string, since: string, until: string) => loadDaily(accountId, since, until);

export type Level = "campaign" | "adset" | "ad";
export type TreeRow = {
  accountId: string;
  level: Level;
  campaignId: string;
  campaignName: string;
  adsetId: string;
  adsetName: string;
  adId: string;
  adName: string;
  m: Metrics;
};

/** 캠페인·광고세트·광고 단계별 행 */
const loadTree = unstable_cache(
  async (accountId: string, since: string, until: string): Promise<{ rows: TreeRow[]; at: number }> => {
    const out: TreeRow[] = [];
    const specs: { level: Level; extra: string }[] = [
      { level: "campaign", extra: "campaign_id,campaign_name" },
      { level: "adset", extra: "campaign_id,campaign_name,adset_id,adset_name" },
      { level: "ad", extra: "campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name" },
    ];
    const results = await Promise.all(
      specs.map((s) => insights(accountId, { level: s.level, fields: `${s.extra},${BASE_FIELDS}`, time_range: range(since, until) })),
    );
    specs.forEach((s, i) => {
      for (const r of results[i]) {
        out.push({
          accountId,
          level: s.level,
          campaignId: r.campaign_id ?? "",
          campaignName: r.campaign_name ?? "",
          adsetId: r.adset_id ?? "",
          adsetName: r.adset_name ?? "",
          adId: r.ad_id ?? "",
          adName: r.ad_name ?? "",
          m: toMetrics(r),
        });
      }
    });
    return { rows: out, at: Date.now() };
  },
  ["meta-tree-v1"],
  { revalidate: META_CACHE_SECONDS, tags: [META_CACHE_TAG] },
);
export const getTree = (accountId: string, since: string, until: string) => loadTree(accountId, since, until);

// ── 캠페인별 시계열 (주차별·월간 표용) ──────────────────────────────────────
export type SeriesRow = { accountId: string; campaignId: string; campaignName: string; date: string; m: Metrics };

/** 캠페인 단위 일별(inc="1") 또는 월별(inc="monthly") 행. 월별 행의 date 는 그 달 1일. */
async function fetchCampaignSeries(accountId: string, since: string, until: string, inc: "1" | "monthly"): Promise<{ rows: SeriesRow[]; at: number }> {
    const rows = await insights(accountId, {
      level: "campaign",
      fields: `campaign_id,campaign_name,${BASE_FIELDS}`,
      time_increment: inc,
      time_range: range(since, until),
    });
    return {
      rows: rows
        .filter((r) => r.date_start && r.campaign_id)
        .map((r) => ({
          accountId,
          campaignId: r.campaign_id as string,
          campaignName: r.campaign_name ?? (r.campaign_id as string),
          date: r.date_start as string,
          m: toMetrics(r),
        })),
      at: Date.now(),
    };
}
const loadCampaignSeries = unstable_cache(fetchCampaignSeries, ["meta-campaign-series-v1"], {
  revalidate: META_CACHE_SECONDS,
  tags: [META_CACHE_TAG],
});
// 끝난 지 35일이 지난 기간은 메타가 숫자를 거의 고치지 않으므로 하루 동안 둔다(새로고침 버튼은 같은 태그라 함께 비운다).
const loadCampaignSeriesOld = unstable_cache(fetchCampaignSeries, ["meta-campaign-series-old-v1"], {
  revalidate: 86_400,
  tags: [META_CACHE_TAG],
});
export const getCampaignSeries = (accountId: string, since: string, until: string, inc: "1" | "monthly") =>
  (Date.now() - Date.parse(until) > 35 * 86_400_000 ? loadCampaignSeriesOld : loadCampaignSeries)(accountId, since, until, inc);
