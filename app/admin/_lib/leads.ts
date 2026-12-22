// /admin/leads(유입·상담) 공용 조회·집계 — 화면과 CSV 가 같은 함수를 쓴다.
// 서버 전용: guard.ts 의 AdminContext(db, service role)를 받아 쓴다. "use client" 파일에서 import 하지 않는다.
//
//  · 방문 = attribution_sessions(세션이 시작된 채널), 문의 = leads(마지막 유효 유입 채널 기준).
//  · 전환율 = 문의 ÷ 방문(세션). 자체 수집 기준이라 GA4 수치와 다를 수 있다.
//  · Supabase 한 번에 1000행까지만 주므로 페이지를 넘겨가며 읽는다(상한 있음, 넘치면 잘렸다고 알린다).

import type { AdminContext } from "./guard";
import { CHANNELS, type Channel } from "@/lib/attribution";
import { kstDayStart } from "./format";

export const CHANNEL_LABEL: Record<string, string> = {
  paid_meta: "메타 광고",
  paid_naver: "네이버 파워링크",
  paid_google: "구글 광고",
  organic_naver: "네이버 검색",
  organic_google: "구글 검색",
  organic_other: "기타 검색",
  naver_blog: "네이버 블로그",
  social: "SNS(비광고)",
  kakao: "카카오",
  ai: "AI 검색",
  referral: "기타 외부 유입",
  direct: "직접 방문",
};
export const channelLabel = (c: string | null | undefined) => (c ? (CHANNEL_LABEL[c] ?? c) : "-");

export const STATUS_LABEL: Record<string, string> = {
  new: "신규",
  contacted: "연락함",
  consulted: "상담 완료",
  contracted: "계약",
  lost: "무산",
};

// ── 기간 ────────────────────────────────────────────────────────────────────
export type RangeKey = "today" | "7d" | "30d" | "custom";
export type Period = {
  key: RangeKey;
  /** 포함 */
  from: Date;
  /** 미포함 */
  to: Date;
  /** 화면 표시용 KST 날짜 (YYYY-MM-DD ~ YYYY-MM-DD) */
  fromKey: string;
  toKey: string;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KST_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function kstKey(d: Date): string {
  return new Date(d.getTime() + KST_MS).toISOString().slice(0, 10);
}
function parseKstDay(key: string): Date | null {
  if (!DATE_RE.test(key)) return null;
  const [y, m, d] = key.split("-").map(Number);
  const t = Date.UTC(y, m - 1, d);
  const chk = new Date(t);
  if (chk.getUTCFullYear() !== y || chk.getUTCMonth() !== m - 1 || chk.getUTCDate() !== d) return null;
  return new Date(t - KST_MS);
}

export function resolvePeriod(range: string | undefined, from: string | undefined, to: string | undefined): Period {
  const tomorrow = new Date(kstDayStart(0).getTime() + DAY_MS);
  if (range === "custom") {
    const f = from ? parseKstDay(from) : null;
    const t = to ? parseKstDay(to) : null;
    if (f && t && f.getTime() <= t.getTime()) {
      const end = new Date(t.getTime() + DAY_MS);
      // 너무 긴 기간은 1년으로 제한
      const start = end.getTime() - f.getTime() > 366 * DAY_MS ? new Date(end.getTime() - 366 * DAY_MS) : f;
      return { key: "custom", from: start, to: end, fromKey: kstKey(start), toKey: kstKey(t) };
    }
  }
  const days = range === "today" ? 1 : range === "30d" ? 30 : 7;
  const key: RangeKey = range === "today" ? "today" : range === "30d" ? "30d" : "7d";
  const start = kstDayStart(days - 1);
  return { key, from: start, to: tomorrow, fromKey: kstKey(start), toKey: kstKey(kstDayStart(0)) };
}

// ── 조회 ────────────────────────────────────────────────────────────────────
const PAGE = 1000;
const SESSION_CAP = 100_000;
export const LEAD_CAP = 20_000;

export type SessionRow = {
  session_id: string;
  visitor_id: string;
  channel: string;
  utm_source: string | null;
  utm_campaign: string | null;
};

export type LeadRow = {
  id: string;
  lead_id: string;
  created_at: string;
  form_source: string;
  page_path: string | null;
  name: string;
  phone: string;
  email: string | null;
  first_channel: string | null;
  first_source: string | null;
  first_medium: string | null;
  first_campaign: string | null;
  first_content: string | null;
  first_term: string | null;
  first_referrer: string | null;
  first_landing: string | null;
  first_touch_at: string | null;
  last_channel: string | null;
  last_source: string | null;
  last_medium: string | null;
  last_campaign: string | null;
  last_content: string | null;
  last_term: string | null;
  last_referrer: string | null;
  last_landing: string | null;
  last_touch_at: string | null;
  status: string;
  contract_amount: number | null;
  contracted_at: string | null;
  memo: string | null;
};

const LEAD_COLUMNS =
  "id, lead_id, created_at, form_source, page_path, name, phone, email, " +
  "first_channel, first_source, first_medium, first_campaign, first_content, first_term, first_referrer, first_landing, first_touch_at, " +
  "last_channel, last_source, last_medium, last_campaign, last_content, last_term, last_referrer, last_landing, last_touch_at, " +
  "status, contract_amount, contracted_at, memo";

export async function loadSessions(
  ctx: AdminContext,
  p: Period,
): Promise<{ rows: SessionRow[]; truncated: boolean; error?: string }> {
  const rows: SessionRow[] = [];
  for (let off = 0; off < SESSION_CAP; off += PAGE) {
    const { data, error } = await ctx.db
      .from("attribution_sessions")
      .select("session_id, visitor_id, channel, utm_source, utm_campaign")
      .gte("created_at", p.from.toISOString())
      .lt("created_at", p.to.toISOString())
      .order("created_at", { ascending: false })
      .order("session_id", { ascending: true })
      .range(off, off + PAGE - 1);
    if (error) return { rows: [], truncated: false, error: error.message };
    const got = (data ?? []) as unknown as SessionRow[];
    rows.push(...got);
    if (got.length < PAGE) return { rows, truncated: false };
  }
  return { rows, truncated: true };
}

export async function loadLeads(
  ctx: AdminContext,
  p: Period,
  cap = LEAD_CAP,
): Promise<{ rows: LeadRow[]; truncated: boolean; error?: string }> {
  const rows: LeadRow[] = [];
  for (let off = 0; off < cap; off += PAGE) {
    const { data, error } = await ctx.db
      .from("leads")
      .select(LEAD_COLUMNS)
      .gte("created_at", p.from.toISOString())
      .lt("created_at", p.to.toISOString())
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(off, off + PAGE - 1);
    if (error) return { rows: [], truncated: false, error: error.message };
    const got = (data ?? []) as unknown as LeadRow[];
    rows.push(...got);
    if (got.length < PAGE) return { rows, truncated: false };
  }
  return { rows, truncated: true };
}

// ── 집계 ────────────────────────────────────────────────────────────────────
export type ChannelStat = { channel: string; sessions: number; visitors: number; leads: number; rate: number | null };
export type CampaignStat = { channel: string; campaign: string; sessions: number; leads: number; rate: number | null };

const NO_CAMPAIGN = "(캠페인 없음)";
const rate = (leads: number, sessions: number) => (sessions > 0 ? (leads / sessions) * 100 : null);

export function byChannel(sessions: SessionRow[], leads: LeadRow[]): ChannelStat[] {
  const map = new Map<string, { s: number; v: Set<string>; l: number }>();
  const get = (c: string) => {
    let e = map.get(c);
    if (!e) map.set(c, (e = { s: 0, v: new Set(), l: 0 }));
    return e;
  };
  for (const c of CHANNELS as readonly Channel[]) get(c);
  for (const s of sessions) {
    const e = get(s.channel);
    e.s++;
    e.v.add(s.visitor_id);
  }
  for (const l of leads) get(l.last_channel ?? "direct").l++;
  return [...map.entries()]
    .map(([channel, e]) => ({ channel, sessions: e.s, visitors: e.v.size, leads: e.l, rate: rate(e.l, e.s) }))
    .filter((r) => r.sessions > 0 || r.leads > 0)
    .sort((a, b) => b.leads - a.leads || b.sessions - a.sessions);
}

export function byCampaign(sessions: SessionRow[], leads: LeadRow[]): CampaignStat[] {
  const map = new Map<string, { channel: string; campaign: string; s: number; l: number }>();
  const get = (channel: string, campaign: string) => {
    const k = channel + "\u0000" + campaign;
    let e = map.get(k);
    if (!e) map.set(k, (e = { channel, campaign, s: 0, l: 0 }));
    return e;
  };
  for (const s of sessions) {
    const camp = s.utm_campaign?.trim();
    if (camp) get(s.channel, camp).s++;
  }
  for (const l of leads) {
    const camp = l.last_campaign?.trim();
    // 캠페인이 없는 문의는 채널 단위 표에서 본다. 여기서는 캠페인이 있는 것만 + 광고 채널의 "캠페인 없음"은 점검용으로 남긴다.
    if (camp) get(l.last_channel ?? "direct", camp).l++;
    else if (l.last_channel && l.last_channel.startsWith("paid_")) get(l.last_channel, NO_CAMPAIGN).l++;
  }
  return [...map.values()]
    .map((e) => ({ channel: e.channel, campaign: e.campaign, sessions: e.s, leads: e.l, rate: rate(e.l, e.s) }))
    .sort((a, b) => b.leads - a.leads || b.sessions - a.sessions);
}
