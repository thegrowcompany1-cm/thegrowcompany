// ─────────────────────────────────────────────────────────────────────────────
// 상담 신청 저장 + 전환 이벤트 — 브라우저 전용
//
//  · 폼이 시트(Apps Script)로 보내는 것과 별개로, 같은 신청을 /api/leads 로 한 번 더 보낸다(Supabase leads).
//    유입 경로(최초·마지막)는 lib/attribution.ts 에서 자동으로 붙인다. 고객이 직접 고르지 않는다.
//  · GA4 generate_lead 와 메타 Lead 는 이 API 가 "새로 저장했다"고 응답한 뒤에만, 신청 한 건당 한 번 보낸다.
//    같은 신청의 재시도·이미 접수된 번호(duplicate)에서는 보내지 않는다. 이름·연락처는 이벤트에 넣지 않는다.
//  · 신청 ID(lead_id)는 폼 요소에 붙여 두고(data-tgc-lead-id) 같은 폼의 재시도에서 그대로 쓴다 → 서버가 중복 저장을 막는다.
//  · API 가 실패해도 폼의 기존 시트 전송과 화면 흐름은 그대로다. 이 모듈은 예외를 던지지 않는다.
// ─────────────────────────────────────────────────────────────────────────────

import { getAttribution } from "./attribution";

export type LeadSubmitInput = {
  formSource: string;
  leadId: string;
  name: string;
  phone: string;
  email?: string;
  /** 폼마다 다른 선택 항목(업종·지역·신청경로 자기보고 등) */
  extra?: Record<string, string>;
  /** generate_lead · Lead 이벤트에 덧붙일 비개인정보 파라미터 (예: landing_variant) */
  eventParams?: Record<string, string | number>;
};

export type LeadResult = { ok: boolean; duplicate: boolean };

type Gtag = (...a: unknown[]) => void;
type FbTrack = (ev: string, p?: Record<string, unknown>, o?: { eventID?: string }) => void;

export function newLeadId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch {
    /* 아래로 */
  }
  return `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

const FIRED_KEY = "tgc:lead:fired:";

function fireConversions(input: LeadSubmitInput) {
  try {
    if (sessionStorage.getItem(FIRED_KEY + input.leadId)) return; // 신청 한 건당 한 번
    sessionStorage.setItem(FIRED_KEY + input.leadId, "1");
  } catch {
    /* sessionStorage 를 못 쓰는 환경 — 서버가 이미 duplicate 를 걸러 주므로 그대로 진행 */
  }
  const w = window as unknown as { gtag?: Gtag; __tgcFbTrack?: FbTrack };
  const at = getAttribution();
  const params: Record<string, unknown> = {
    form_source: input.formSource,
    lead_channel: at?.last.ch ?? "direct",
    lead_first_channel: at?.first.ch ?? "direct",
    ...(at?.last.cmp ? { lead_campaign: at.last.cmp } : {}),
    ...input.eventParams,
  };
  try {
    if (typeof w.gtag === "function") w.gtag("event", "generate_lead", params);
  } catch {
    /* 측정 실패는 화면에 영향을 주지 않는다 */
  }
  try {
    if (typeof w.__tgcFbTrack === "function") {
      w.__tgcFbTrack("Lead", { content_name: input.formSource, ...input.eventParams }, { eventID: input.leadId });
    }
  } catch {
    /* 픽셀 실패는 무시 */
  }
}

async function post(body: string): Promise<{ status: number; json: { ok?: boolean; duplicate?: boolean } | null }> {
  const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
  let json: { ok?: boolean; duplicate?: boolean } | null = null;
  try {
    json = (await r.json()) as { ok?: boolean; duplicate?: boolean };
  } catch {
    json = null;
  }
  return { status: r.status, json };
}

/** 신청을 저장하고, 새로 저장됐을 때만 전환 이벤트를 보낸다. 실패해도 던지지 않는다 */
export async function submitLead(input: LeadSubmitInput): Promise<LeadResult> {
  try {
    const at = getAttribution();
    const body = JSON.stringify({
      leadId: input.leadId,
      formSource: input.formSource,
      pagePath: location.pathname,
      name: input.name,
      phone: input.phone,
      email: input.email ?? "",
      extra: input.extra ?? {},
      attribution: at,
    });
    let res = await post(body).catch(() => null);
    if (!res || res.status >= 500) {
      // 네트워크 오류·서버 오류는 한 번만 다시 시도한다 (같은 lead_id 라 중복 저장되지 않는다)
      await new Promise((r) => setTimeout(r, 1200));
      res = await post(body).catch(() => null);
    }
    if (!res || !res.json?.ok) return { ok: false, duplicate: false };
    const duplicate = res.json.duplicate === true;
    if (!duplicate) fireConversions(input);
    return { ok: true, duplicate };
  } catch {
    return { ok: false, duplicate: false };
  }
}

/**
 * <form> 에서 이름·연락처·선택 항목을 읽어 submitLead 를 부른다.
 *  · 연락처는 phone 칸 하나이거나 phone1·phone2·phone3 세 칸 (숫자만 남긴다)
 *  · extraNames 의 값만 extra 로 보낸다 (라디오 그룹은 선택된 값)
 *  · 신청 ID 는 폼에 붙여 두고 재시도에서 재사용한다
 */
export function submitFormLead(
  form: HTMLFormElement,
  opts: { formSource: string; extraNames?: string[]; eventParams?: Record<string, string | number> },
): Promise<LeadResult> {
  const val = (n: string): string => {
    const el = form.elements.namedItem(n) as (HTMLInputElement | RadioNodeList) | null;
    return (el && "value" in el ? String(el.value ?? "") : "").trim();
  };
  const phone = (val("phone") || val("phone1") + val("phone2") + val("phone3")).replace(/\D/g, "");
  const extra: Record<string, string> = {};
  for (const n of opts.extraNames ?? []) {
    const v = val(n);
    if (v) extra[n] = v;
  }
  let leadId = form.dataset.tgcLeadId;
  if (!leadId) {
    leadId = newLeadId();
    form.dataset.tgcLeadId = leadId;
  }
  return submitLead({
    formSource: opts.formSource,
    leadId,
    name: val("name"),
    phone,
    email: val("email") || undefined,
    extra,
    eventParams: opts.eventParams,
  });
}

declare global {
  interface Window {
    /** 인라인 HTML 로 만든 폼(위탁 1·2)용 진입점 — components/AttributionTracker 가 등록한다 */
    __tgcLead?: { submitForm: typeof submitFormLead };
  }
}
