"use client";

// ─────────────────────────────────────────────────────────────────────────────
// 매장 위탁운영 간단 랜딩(C안) — 메타 광고 전용 /consulting/outsourcing3
//  · 원본 아티팩트: 「위탁운영 간단 랜딩 (무료 방문 진단)」 — 남색·주황 → 사이트 초록으로 옮김
//  · 구성: 히어로 → 고민 3가지 → 진행 4단계 → 매출 사진 → 카톡 후기 → 신청(이름·연락처)
//  · 폼: outsourcing2 와 같은 Apps Script·토큰·필드(이름/연락처 3칸·확인 3칸·route)·source "위탁상담2". 랜딩 구분은 route 의 "랜딩: v3"
//  · 메타 픽셀: lib/metaPixel.ts PIXEL_MAP 의 "/consulting/outsourcing3"(매장 위탁 픽셀) + 성공 시 Lead
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";

const FORM_ACTION =
  "https://script.google.com/macros/s/AKfycbyTIVLMDS-DQjOZ1fIP9DbzJ2NONxyn6mdjEik1_ZG31XB9TVO0Y5_odvFwO1M0AcJ21Q/exec";
const FORM_SOURCE = "위탁상담2"; // 시트 "위탁상담2" 탭에 함께 쌓는다. 랜딩 구분은 route(신청경로)의 "랜딩: v3"
const FORM_TOKEN = "grow2026secure";
const VARIANT = "v3";
const IFRAME = "wt3_hidden_iframe";

/**
 * 매출 사진 — public/wt/lp3/ 에 넣고 여기 한 줄씩 추가한다. 비어 있으면 섹션을 숨긴다.
 * 예) { src: "/wt/lp3/sales-1.jpg", w: 1080, h: 1350, cap: "○○ 헬스장 · 위탁 1개월차 매출" }
 */
const SALES_PHOTOS: { src: string; w: number; h: number; cap?: string }[] = [];

const REVIEWS = [
  { src: "/wt/wtkakaoreview1.png", w: 406, h: 525 },
  { src: "/wt/wtkakaoreview2.png", w: 420, h: 597 },
  { src: "/wt/wtkakaoreview4.png", w: 398, h: 576 },
  { src: "/wt/wtkakaoreview5.png", w: 394, h: 593 },
  { src: "/wt/wtkakaoreview8.png", w: 407, h: 525 },
  { src: "/wt/wtkakaoreview9.png", w: 394, h: 602 },
  { src: "/wt/wtkakaoreview10.png", w: 390, h: 538 },
  { src: "/wt/wtkakaoreview6.png", w: 372, h: 698 },
];

const PAINS = [
  {
    t: "광고를 해도 신규 회원이 모이지 않습니다",
    d: "돈은 쓰는데 문의도, 등록도 늘지 않습니다.",
    icon: (
      <>
        <path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" />
        <path d="M16 9a4 4 0 0 1 0 6" />
        <path d="M19 6a8 8 0 0 1 0 12" />
      </>
    ),
  },
  {
    t: "재등록률을 어떻게 올려야 할지 모르겠습니다",
    d: "어렵게 모은 회원이 기간이 끝나면 빠져나갑니다.",
    icon: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 4v5h5" />
        <path d="M12 8v4l3 2" />
      </>
    ),
  },
  {
    t: "무엇부터 손대야 할지 막막합니다",
    d: "하루 운영에 쫓겨 문제를 들여다볼 시간이 없습니다.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5" />
        <path d="M12 16.5h.01" />
      </>
    ),
  },
];

const STEPS = [
  { t: "현장 방문 진단", d: "센터에 직접 방문해 지금 매출이 막힌 지점을 찾습니다." },
  { t: "신규 고객 모집", d: "30~40일 동안 신규 회원이 들어오는 구조를 함께 만듭니다." },
  { t: "운영 시스템 체계화", d: "상담, 재등록, 직원 운영을 감이 아닌 체계로 바꿉니다." },
  { t: "안정적인 운영", d: "기간이 끝난 뒤에도 대표님이 직접 운영하실 수 있게 돕습니다." },
];

type Gtag = (...args: unknown[]) => void;
function ga(name: string, params: Record<string, unknown> = {}) {
  try {
    const g = (window as unknown as { gtag?: Gtag }).gtag;
    if (typeof g === "function") g("event", name, { ...params, landing_variant: VARIANT, form_source: FORM_SOURCE });
  } catch {
    // 측정 실패는 화면에 영향 없음
  }
}

/** 유입 경로: URL(utm·fbclid) → 방문 추적 세션 → referrer */
function detectRoute(): { base: string; utm: string } {
  let base = "";
  let utm = "";
  try {
    const sp = new URLSearchParams(window.location.search);
    const us = sp.get("utm_source") || "";
    const um = sp.get("utm_medium") || "";
    const uc = sp.get("utm_campaign") || "";
    if (us || um || uc) utm = [us, um, uc].join("/");
    if (/facebook|^fb$|instagram|^ig$|meta/i.test(us) || sp.get("fbclid")) base = "인스타·페이스북 광고";
  } catch {}
  let sess: { src?: string; ref?: string; utm?: { s?: string; m?: string; c?: string } } | null = null;
  try {
    sess = JSON.parse(window.localStorage.getItem("tgc:vt:session") || "null");
  } catch {}
  if (!base && sess?.src) {
    if (sess.src === "paid_meta") base = "인스타·페이스북 광고";
    else if (sess.src === "organic_naver") base = "네이버 검색";
    else if (sess.src === "organic_google") base = "기타 (구글 검색)";
    else if (sess.src === "referral" && sess.ref && /blog[.]naver/i.test(sess.ref)) base = "네이버 블로그";
  }
  if (!base) {
    const ref = document.referrer || "";
    if (/blog[.]naver/i.test(ref)) base = "네이버 블로그";
    else if (/search[.]naver|naver[.]com/i.test(ref)) base = "네이버 검색";
    else if (/instagram|facebook/i.test(ref)) base = "인스타·페이스북 광고";
  }
  if (!utm && sess?.utm && (sess.utm.s || sess.utm.m || sess.utm.c)) utm = [sess.utm.s || "", sess.utm.m || "", sess.utm.c || ""].join("/");
  return { base, utm };
}

function fmtPhone(v: string) {
  const d = v.replace(/[^0-9]/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length < 11) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

function ApplyForm() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const sendingRef = useRef(false);
  const doneRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };
  const finishSuccess = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sendingRef.current = false;
    clearTimer();
    ga("form_submit_success");
    ga("generate_lead");
    try {
      const fb = (window as unknown as { __tgcFbTrack?: (ev: string, d: Record<string, unknown>) => void }).__tgcFbTrack;
      if (typeof fb === "function") fb("Lead", { content_name: FORM_SOURCE, landing_variant: VARIANT });
    } catch {}
    setDone(true);
  };
  const finishFail = () => {
    if (doneRef.current) return;
    sendingRef.current = false;
    clearTimer();
    setSending(false);
    setErr("접수 응답을 확인하지 못했습니다. 잠시 후 다시 시도해주세요.");
  };
  const onFrameLoad = () => {
    if (!sendingRef.current || doneRef.current) return;
    let ok = true;
    try {
      const text = frameRef.current?.contentDocument?.body?.innerText ?? "";
      if (/error|오류|실패/i.test(text) && !/ok|success|성공/i.test(text)) ok = false;
    } catch {
      // 교차 출처 응답 = 응답이 돌아온 것으로 본다
    }
    if (ok) finishSuccess();
    else finishFail();
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    if (sendingRef.current || doneRef.current) {
      e.preventDefault();
      return;
    }
    const nameEl = form.elements.namedItem("name") as HTMLInputElement;
    const digits = phone.replace(/[^0-9]/g, "");
    const consent = form.querySelector<HTMLInputElement>("#wt3-consent");
    if (!nameEl.value.trim()) {
      e.preventDefault();
      setErr("이름을 입력해주세요.");
      nameEl.focus();
      return;
    }
    if (!/^01[016789][0-9]{7,8}$/.test(digits)) {
      e.preventDefault();
      setErr("연락처를 올바르게 입력해주세요. (예: 010-0000-0000)");
      return;
    }
    if (!consent?.checked) {
      e.preventDefault();
      setErr("개인정보 수집·이용에 동의해주세요.");
      return;
    }
    // 기존 시트 열 호환: 번호 3칸 + 확인 3칸
    const p1 = digits.slice(0, 3);
    const p2 = digits.length === 11 ? digits.slice(3, 7) : digits.slice(3, 6);
    const p3 = digits.length === 11 ? digits.slice(7) : digits.slice(6);
    const set = (n: string, v: string) => {
      const el = form.elements.namedItem(n) as HTMLInputElement | null;
      if (el) el.value = v;
    };
    set("phone1", p1);
    set("phone2", p2);
    set("phone3", p3);
    set("phoneCheck1", p1);
    set("phoneCheck2", p2);
    set("phoneCheck3", p3);
    const r = detectRoute();
    set("route", `${r.base || "직접 방문·미확인"}${r.utm ? ` / UTM: ${r.utm}` : ""} / 랜딩: ${VARIANT}`);

    sendingRef.current = true;
    clearTimer();
    timerRef.current = setTimeout(finishFail, 15000);
    setTimeout(() => {
      setErr("");
      setSending(true);
    }, 0);
  };

  return (
    <div className="rounded-[18px] bg-white px-5 py-6 text-[#111111] shadow-[0_20px_50px_rgba(0,0,0,.35)]">
      {done ? (
        <div className="py-8 text-center" role="status">
          <p className="text-xl font-black text-[#007A14]">무료 방문 진단 신청이 접수되었습니다.</p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#555]">
            1~2일 안에 담당자가 연락드립니다.
            <br />
            감사합니다.
          </p>
        </div>
      ) : (
        <form action={FORM_ACTION} method="POST" target={IFRAME} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wt3-name" className="text-sm font-bold">
              이름
            </label>
            <input
              id="wt3-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="홍길동"
              className="h-[52px] w-full rounded-xl border-[1.5px] border-[#CFCFCF] px-4 text-base outline-none focus:border-[#009519]"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wt3-phone" className="text-sm font-bold">
              연락처
            </label>
            <input
              id="wt3-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="010-0000-0000"
              maxLength={13}
              value={phone}
              onChange={(e) => setPhone(fmtPhone(e.target.value))}
              className="h-[52px] w-full rounded-xl border-[1.5px] border-[#CFCFCF] px-4 text-base outline-none focus:border-[#009519]"
            />
          </div>

          {/* 기존 시트 연동 호환용 숨김 필드 */}
          <input type="hidden" name="email" defaultValue="" />
          <input type="hidden" name="type" defaultValue="" />
          <input type="hidden" name="phone1" defaultValue="" />
          <input type="hidden" name="phone2" defaultValue="" />
          <input type="hidden" name="phone3" defaultValue="" />
          <input type="hidden" name="phoneCheck1" defaultValue="" />
          <input type="hidden" name="phoneCheck2" defaultValue="" />
          <input type="hidden" name="phoneCheck3" defaultValue="" />
          <input type="hidden" name="route" defaultValue="" />
          <input type="hidden" name="source" value={FORM_SOURCE} />
          <input type="hidden" name="token" value={FORM_TOKEN} />

          <label className="flex items-start gap-2 text-[13px] leading-snug text-[#555]">
            <input id="wt3-consent" type="checkbox" name="privacyConsent" value="Y" className="mt-0.5 h-4 w-4 accent-[#009519]" />
            <span>
              [필수] 개인정보 수집·이용에 동의합니다. (이름·연락처, 무료 진단 상담 목적){" "}
              <a href="/legal/privacy" target="_blank" rel="noopener" className="underline">
                보기
              </a>
            </span>
          </label>

          {err ? (
            <p className="text-sm font-bold text-[#D14343]" role="alert">
              {err}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={sending}
            className="mt-1 min-h-[60px] rounded-[14px] bg-[#009519] text-[19px] font-black text-white transition-colors hover:bg-[#007a14] disabled:opacity-60"
          >
            {sending ? "전송 중..." : "무료 방문 진단 신청하기"}
          </button>
          <p className="text-center text-[13px] text-[#666]">이름과 연락처만 남기시면 담당자가 연락드립니다.</p>
        </form>
      )}
      <iframe ref={frameRef} name={IFRAME} title="신청 전송" style={{ display: "none" }} onLoad={onFrameLoad} />
    </div>
  );
}

export default function Outsourcing3() {
  const heroRef = useRef<HTMLElement>(null);
  const applyRef = useRef<HTMLElement>(null);
  const [showBar, setShowBar] = useState(false);

  // 하단 고정 버튼: 히어로·신청 영역이 보이는 동안 숨긴다
  useEffect(() => {
    const vis = { hero: true, apply: false };
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.target === heroRef.current) vis.hero = en.isIntersecting;
        if (en.target === applyRef.current) vis.apply = en.isIntersecting;
      }
      setShowBar(!vis.hero && !vis.apply);
    });
    if (heroRef.current) io.observe(heroRef.current);
    if (applyRef.current) io.observe(applyRef.current);
    return () => io.disconnect();
  }, []);

  const goApply = (loc: string) => () => ga("cta_click", { cta_location: loc });

  return (
    <main className="bg-[#E9ECEA] text-[#111111] [word-break:keep-all]">
      <div className="mx-auto w-full max-w-[520px] bg-white">
        {/* 1. 히어로 */}
        <section ref={heroRef} className="flex flex-col gap-4 bg-[#111111] px-6 pb-12 pt-14">
          <p className="text-sm font-bold tracking-[0.04em] text-[#2FBF5F]">헬스장 · 필라테스 위탁운영</p>
          <h1 className="text-[34px] font-black leading-[1.3] tracking-[-0.02em] text-white">
            매출이 안 나오는 지금,
            <br />
            혼자 버티지 마세요.
          </h1>
          <p className="text-base leading-[1.65] text-[#C9C9C9]">대표님 센터가 왜 안 되는지, 저희가 현장에 직접 가서 확인해 드립니다.</p>
          <a
            href="#apply"
            onClick={goApply("hero")}
            className="mt-3 flex min-h-[60px] items-center justify-center rounded-[14px] bg-[#009519] text-[19px] font-black text-white transition-colors hover:bg-[#007a14]"
          >
            무료 방문 진단 신청하기
          </a>
          <p className="text-center text-[13px] leading-normal text-[#9A9A9A]">비용 없이 1회 방문 · 진단을 받아보고 결정하셔도 됩니다</p>
        </section>

        {/* 2. 고민 공감 */}
        <section className="flex flex-col gap-7 px-6 py-14">
          <h2 className="text-[25px] font-black leading-[1.5] tracking-[-0.02em]">
            열심히 하는데도 결과가
            <br />
            안 나올 때가 가장 힘듭니다.
          </h2>
          <div className="flex flex-col gap-3">
            {PAINS.map((p) => (
              <div key={p.t} className="flex items-start gap-3.5 rounded-2xl bg-[#F5F5F5] p-5">
                <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#D14343" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-none">
                  {p.icon}
                </svg>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="text-[17px] font-bold leading-[1.45]">{p.t}</h3>
                  <p className="text-[15px] leading-[1.6] text-[#666666]">{p.d}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[17px] font-medium leading-[1.65]">
            대표님 잘못이 아닙니다.
            <br />
            <span className="bg-[#EAF6EC] px-1 font-black text-[#0B3D17]">밖에서 봐야 보이는 문제</span>가 있습니다.
          </p>
        </section>

        {/* 3. 진행 방식 */}
        <section className="flex flex-col gap-7 bg-[#F5F5F5] px-6 py-14">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">위탁 컨설팅은 이렇게 진행됩니다</p>
            <h2 className="text-[26px] font-black leading-[1.35] tracking-[-0.02em]">
              현장에 직접 가서,
              <br />
              30~40일 동안 함께 잡습니다
            </h2>
          </div>
          <div className="flex flex-col gap-3">
            {STEPS.map((s, i) => {
              const last = i === STEPS.length - 1;
              return (
                <div key={s.t} className={`flex gap-4 rounded-2xl p-5 ${last ? "bg-[#009519]" : "bg-white"}`}>
                  <span className={`flex-none text-[15px] font-black leading-[1.7] tabular-nums ${last ? "text-white" : "text-[#007A14]"}`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <h3 className={`text-lg font-bold leading-[1.4] ${last ? "text-white" : ""}`}>{s.t}</h3>
                    <p className={`text-[15px] leading-[1.6] ${last ? "text-white" : "text-[#666666]"}`}>{s.d}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. 매출 사진 (SALES_PHOTOS 가 비어 있으면 숨김) */}
        {SALES_PHOTOS.length > 0 ? (
          <section className="flex flex-col gap-5 px-6 py-14">
            <div className="flex flex-col gap-3">
              <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">실제 매출 변화</p>
              <h2 className="text-[26px] font-black leading-[1.35] tracking-[-0.02em]">숫자로 확인한 변화</h2>
            </div>
            <div className="flex flex-col gap-4">
              {SALES_PHOTOS.map((p) => (
                <figure key={p.src} className="m-0 overflow-hidden rounded-2xl border border-[#E5E5E5]">
                  <Image src={p.src} alt={p.cap || "위탁운영 매출 화면"} width={p.w} height={p.h} sizes="(min-width:520px) 472px, 100vw" className="h-auto w-full" />
                  {p.cap ? <figcaption className="bg-[#F5F5F5] px-4 py-3 text-sm font-bold text-[#333]">{p.cap}</figcaption> : null}
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        {/* 5. 카톡 후기 */}
        <section className="flex flex-col gap-5 bg-[#F5F5F5] py-14">
          <div className="flex flex-col gap-3 px-6">
            <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">대표님 후기</p>
            <h2 className="text-[26px] font-black leading-[1.35] tracking-[-0.02em]">
              대표님들이 직접
              <br />
              보내주신 이야기
            </h2>
            <p className="text-sm text-[#666]">옆으로 넘겨 보세요 →</p>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {REVIEWS.map((r, i) => (
              <div key={r.src} className="w-[72%] flex-none snap-center overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
                <Image src={r.src} alt={`위탁운영 대표님 카카오톡 후기 ${i + 1}`} width={r.w} height={r.h} sizes="340px" className="h-auto w-full" />
              </div>
            ))}
          </div>
        </section>

        {/* 6. 신청 */}
        <section id="apply" ref={applyRef} className="flex scroll-mt-20 flex-col gap-7 bg-[#111111] px-6 pb-10 pt-14">
          <div className="flex flex-col gap-3">
            <p className="text-[21px] font-black leading-[1.5] text-[#2FBF5F]">지금 이 시기, 함께 넘기겠습니다.</p>
            <h2 className="text-[27px] font-black leading-[1.35] tracking-[-0.02em] text-white">
              먼저 무료 방문 진단으로
              <br />
              점검받아 보세요
            </h2>
          </div>
          <ApplyForm />
          <p className="text-center text-[13px] leading-[1.6] text-[#9A9A9A]">체육시설업 전문 더그로우컴퍼니 · 1551-4476</p>
        </section>
      </div>

      {/* 하단 고정 버튼 (히어로·신청 영역에서는 숨김) */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#111111]/95 px-4 py-3 backdrop-blur transition-transform duration-300 ${
          showBar ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showBar}
      >
        <a
          href="#apply"
          tabIndex={showBar ? 0 : -1}
          onClick={goApply("sticky")}
          className="mx-auto flex min-h-[54px] max-w-[488px] items-center justify-center rounded-xl bg-[#009519] text-[19px] font-black text-white"
        >
          무료 방문 진단 신청하기
        </a>
      </div>
    </main>
  );
}
