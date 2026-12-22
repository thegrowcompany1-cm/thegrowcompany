// 상담 신청 + 유입 경로 저장 — POST /api/leads
//
//  · 폼(lib/leadSubmit.ts)이 JSON 으로 보낸다. 시트(Apps Script) 전송과는 별개의 저장이다.
//  · 저장은 service role(SUPABASE_SERVICE_ROLE_KEY)로만 한다. leads 는 RLS 가 켜져 있고 정책이 없어
//    anon 키로는 읽기·쓰기가 모두 막힌다 (supabase/migrations/20261225_lead_attribution.sql).
//  · 검증: lead_id 형식, 이름 필수, 연락처는 숫자만 남겨 정규화, 길이는 모두 자른다. 유입 정보는 허용값만 받는다.
//  · 중복 방지: 같은 lead_id 는 다시 저장하지 않는다. 같은 양식 + 같은 연락처가 24시간 안에 있으면 저장하지 않고
//    성공(duplicate)만 돌려준다. duplicate 응답에서는 브라우저가 전환 이벤트(generate_lead·Lead)를 보내지 않는다.
//  · 개인정보(이름·연락처)는 로그에 남기지 않는다.

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { CHANNEL_SET, CLICK_ID_TYPES } from "@/lib/attribution";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const LEAD_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 국내 전화번호: 0 으로 시작하는 9~11자리 숫자 */
const PHONE_RE = /^0\d{8,10}$/;
const EXTRA_KEY_RE = /^[A-Za-z][A-Za-z0-9_]{0,23}$/;

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const nul = (v: unknown, max: number): string | null => str(v, max) || null;

// 간단한 IP별 호출 제한 (서버리스 인스턴스 단위) — 폭주 방지용
const hits = new Map<string, { n: number; at: number }>();
function limited(key: string): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.at > 60_000) {
    hits.set(key, { n: 1, at: now });
    if (hits.size > 2000) hits.clear();
    return false;
  }
  h.n += 1;
  return h.n > 10;
}

const fail = (status: number, message: string) => NextResponse.json({ ok: false, message }, { status });

type TouchRow = Record<string, string | null>;

/** 브라우저가 보낸 유입 한 건(Touch)을 허용값만 남겨 열 이름으로 바꾼다 */
function touchRow(prefix: "first" | "last", t: unknown): TouchRow {
  const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const ch = str(o.ch, 30);
  const cid = str(o.cidType, 20);
  const at = typeof o.at === "number" && Number.isFinite(o.at) ? o.at : NaN;
  const now = Date.now();
  const atIso = at > now - 400 * DAY_MS && at < now + DAY_MS ? new Date(at).toISOString() : null;
  return {
    [`${prefix}_channel`]: CHANNEL_SET.has(ch) ? ch : "direct",
    [`${prefix}_source`]: nul(o.src, 100),
    [`${prefix}_medium`]: nul(o.med, 100),
    [`${prefix}_campaign`]: nul(o.cmp, 150),
    [`${prefix}_content`]: nul(o.cnt, 150),
    [`${prefix}_term`]: nul(o.trm, 150),
    [`${prefix}_click_id_type`]: (CLICK_ID_TYPES as readonly string[]).includes(cid) ? cid : null,
    [`${prefix}_click_id`]: (CLICK_ID_TYPES as readonly string[]).includes(cid) ? nul(o.cid, 200) : null,
    [`${prefix}_referrer`]: nul(o.ref, 300),
    [`${prefix}_landing`]: nul(typeof o.lp === "string" ? o.lp.split(/[?#]/)[0] : "", 300),
    [`${prefix}_touch_at`]: atIso,
  };
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return fail(429, "요청이 많습니다. 잠시 후 다시 시도해주세요.");

  // 다른 사이트에서 부르는 요청 차단 (Origin 이 있으면 이 사이트와 같아야 한다)
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.get("host")) return fail(403, "허용되지 않은 요청입니다.");
    } catch {
      return fail(403, "허용되지 않은 요청입니다.");
    }
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 10_000) return fail(413, "요청이 너무 큽니다.");
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return fail(400, "요청 형식이 올바르지 않습니다.");
  }

  const leadId = str(body.leadId, 64);
  if (!LEAD_ID_RE.test(leadId)) return fail(400, "신청 정보를 확인할 수 없습니다.");
  const formSource = str(body.formSource, 60);
  if (!formSource) return fail(400, "신청 양식을 확인할 수 없습니다.");
  const name = str(body.name, 50);
  if (!name) return fail(400, "이름을 입력해주세요.");
  const phone = str(body.phone, 30).replace(/\D/g, "");
  if (!PHONE_RE.test(phone)) return fail(400, "연락처를 정확히 입력해주세요.");
  const email = str(body.email, 100);
  if (email && !EMAIL_RE.test(email)) return fail(400, "이메일 형식을 확인해주세요.");
  const pagePathRaw = str(body.pagePath, 200).split(/[?#]/)[0];
  const pagePath = pagePathRaw.startsWith("/") ? pagePathRaw : null;

  // 폼마다 다른 선택 항목 — 키는 영문, 값은 길이를 잘라 문자열만 받는다 (최대 12개)
  const extra: Record<string, string> = {};
  if (body.extra && typeof body.extra === "object") {
    for (const [k, v] of Object.entries(body.extra as Record<string, unknown>).slice(0, 12)) {
      if (EXTRA_KEY_RE.test(k) && typeof v === "string" && v.trim()) extra[k] = v.trim().slice(0, 200);
    }
  }

  const at = (body.attribution && typeof body.attribution === "object" ? body.attribution : {}) as Record<string, unknown>;
  const visitorId = ID_RE.test(str(at.visitorId, 64)) ? str(at.visitorId, 64) : null;
  const sessionId = ID_RE.test(str(at.sessionId, 64)) ? str(at.sessionId, 64) : null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("leads: SUPABASE_SERVICE_ROLE_KEY 또는 URL 이 설정되지 않았습니다.");
    return fail(500, "접수 설정에 문제가 있습니다.");
  }
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // 같은 신청(lead_id)이거나, 같은 양식 + 같은 연락처가 24시간 안에 이미 있으면 저장하지 않고 성공만 돌려준다
  const same = await db.from("leads").select("id").eq("lead_id", leadId).limit(1);
  if (same.error) {
    console.error("leads 조회 실패:", same.error.message);
    return fail(500, "접수 중 문제가 발생했습니다.");
  }
  if ((same.data ?? []).length > 0) return NextResponse.json({ ok: true, duplicate: true });

  const since = new Date(Date.now() - DAY_MS).toISOString();
  const dup = await db.from("leads").select("id").eq("form_source", formSource).eq("phone", phone).gte("created_at", since).limit(1);
  if (dup.error) {
    console.error("leads 중복 확인 실패:", dup.error.message);
    return fail(500, "접수 중 문제가 발생했습니다.");
  }
  if ((dup.data ?? []).length > 0) return NextResponse.json({ ok: true, duplicate: true });

  const { error } = await db.from("leads").insert({
    lead_id: leadId,
    form_source: formSource,
    page_path: pagePath,
    name,
    phone,
    email: email || null,
    extra,
    visitor_id: visitorId,
    session_id: sessionId,
    ...touchRow("first", at.first),
    ...touchRow("last", at.last),
  });
  if (error) {
    // 같은 lead_id 가 동시에 두 번 들어온 경우 — 이미 저장된 것으로 본다
    if (error.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    console.error("leads 저장 실패:", error.message);
    return fail(500, "접수 중 문제가 발생했습니다.");
  }
  return NextResponse.json({ ok: true, duplicate: false });
}
