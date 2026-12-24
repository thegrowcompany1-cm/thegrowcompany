// 상담 신청 "성공 판정" — POST /api/leads
//
//  · 저장하지 않는다. DB 도 쓰지 않는다. 고객 정보는 시트(Apps Script)로만 간다 — 이 API 는 그것과 별개다.
//  · 하는 일: 다른 사이트의 호출 차단, 호출 횟수 제한, 형식 검증(신청 ID·양식·이름·연락처·이메일).
//    통과하면 { ok: true } 를 돌려주고, 브라우저(lib/leadSubmit.ts)는 그때 GA4 generate_lead 와 메타 Lead 를 한 번 보낸다.
//  · 한계: "유효한 값으로 제출됐다"는 뜻이다. 시트에 실제로 들어갔는지는 확인하지 못한다(시트 전송은 브라우저가 직접 한다).
//  · 같은 신청의 중복 전송은 브라우저가 신청 ID 로 막는다. 같은 사람이 다시 신청하면 각각 한 건으로 센다.
//  · 이름·연락처·이메일은 이 요청 안에서 검사만 하고 버린다. 로그에도 남기지 않는다.

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LEAD_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 국내 전화번호: 0 으로 시작하는 9~11자리 숫자 */
const PHONE_RE = /^0\d{8,10}$/;

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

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
    if (raw.length > 4_000) return fail(413, "요청이 너무 큽니다.");
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return fail(400, "요청 형식이 올바르지 않습니다.");
  }

  if (!LEAD_ID_RE.test(str(body.leadId, 64))) return fail(400, "신청 정보를 확인할 수 없습니다.");
  if (!str(body.formSource, 60)) return fail(400, "신청 양식을 확인할 수 없습니다.");
  if (!str(body.name, 50)) return fail(400, "이름을 입력해주세요.");
  if (!PHONE_RE.test(str(body.phone, 30).replace(/\D/g, ""))) return fail(400, "연락처를 정확히 입력해주세요.");
  const email = str(body.email, 100);
  if (email && !EMAIL_RE.test(email)) return fail(400, "이메일 형식을 확인해주세요.");

  return NextResponse.json({ ok: true, duplicate: false });
}
