"use client";

// ─────────────────────────────────────────────────────────────────────────────
// 매장 위탁운영 간단 랜딩(C안) — 메타 광고 전용 /consulting/outsourcing3
//  · 원본 아티팩트: 「위탁운영 간단 랜딩 (무료 방문 진단)」을 사이트 초록으로 옮기고 내용을 보강
//  · 구성: 히어로(실제 마감 숫자) → 마감 보고 사진 3장 → 영상 후기 3개 → 고민 → 주차별 매출(3주차 반등)
//          → 진행 4단계 → 실적 숫자 → 카톡 후기 → FAQ → 신청
//  · 폼: /consulting/outsourcing2 와 같은 항목(이름·연락처·종목 필수 / 지역·고민 선택 / 유입경로 자동)
//        같은 Apps Script·토큰·source(위탁상담2). 시트에서는 신청경로 끝 "랜딩: v3" 로 구분
//  · 수치 출처: 마감 보고 사진(public/wt/lp3), 실적 숫자는 outsourcing2 와 같은 값(750+ / 540+ / 130%)
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Image from "next/image";

const FORM_ACTION =
  "https://script.google.com/macros/s/AKfycbyTIVLMDS-DQjOZ1fIP9DbzJ2NONxyn6mdjEik1_ZG31XB9TVO0Y5_odvFwO1M0AcJ21Q/exec";
const FORM_SOURCE = "위탁상담2";
const FORM_TOKEN = "grow2026secure";
const VARIANT = "v3";
const IFRAME = "wt3_hidden_iframe";

/** 실제 위탁 현장 마감 보고(카톡) — 매장명·담당자는 가림 처리된 원본 */
const SALES = [
  {
    src: "/wt/lp3/sales-1.jpg",
    w: 1080,
    h: 1732,
    tag: "필라테스 · 43일 위탁",
    big: "1억 1,675만 원",
    sub: "신규 100건 · 재등록 25건 · 업셀링 5건",
  },
  {
    src: "/wt/lp3/sales-2.jpg",
    w: 1080,
    h: 1822,
    tag: "47일 위탁 현장",
    big: "1억 101만 원",
    sub: "신규 64건 · 재등록 25건",
  },
  {
    src: "/wt/lp3/sales-3.jpg",
    w: 1080,
    h: 1653,
    tag: "필라테스 · 7주차 중간 보고",
    big: "9,670만 원",
    sub: "1주차부터 매주 매출 기록",
  },
];

/** 43일 위탁 현장의 주차별 매출(만 원) — sales-1 마감 보고 그대로 */
const WEEKS = [0, 0, 5434, 1872, 872, 1652, 1845];

const VIDEOS = [
  { src: "/reviews/review-wt.mp4", poster: "/reviews/review-wt.jpg" },
  { src: "/reviews/review-wt2.mp4", poster: "/reviews/review-wt2.jpg" },
  { src: "/reviews/review-wt3.mp4", poster: "/reviews/review-wt3.jpg" },
];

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
    t: "상담은 오는데 등록으로 이어지지 않습니다",
    d: "체험까지 와 놓고 \"생각해 볼게요\"로 끝납니다.",
    icon: (
      <>
        <path d="M4 5h16v11H9l-5 4z" />
        <path d="M9 10h6" />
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
  { k: "1~2주차", t: "현장 진단과 판 다시 짜기", d: "센터에 상주하며 상담 동선, 가격표, 회원 데이터를 뜯어봅니다. 매출이 막힌 지점부터 고칩니다." },
  { k: "3주차~", t: "신규 모집과 등록 전환", d: "프리세일과 상담 화법으로 문의를 등록으로 바꿉니다. 이 구간에서 매출이 크게 움직입니다." },
  { k: "운영 중", t: "재등록·직원 체계화", d: "재등록 관리, 직원 역할, 일일 마감을 감이 아닌 체계로 바꿉니다. 매주 매출을 보고드립니다." },
  { k: "종료 후", t: "대표님 혼자서도 굴러가게", d: "위탁이 끝난 뒤에도 같은 방식으로 운영하실 수 있게 넘겨드립니다." },
];

const NUMBERS = [
  { v: "750+", l: "매장 운영 경험" },
  { v: "540+", l: "현장 상주 위탁" },
  { v: "130%", l: "평균 매출 상승률" },
];

const FAQ = [
  {
    q: "무료 방문 진단을 받으면 위탁 계약을 해야 하나요",
    a: "아니요. 진단은 매장의 현재 상황을 확인하는 단계입니다. 진단 내용을 보신 뒤 진행 여부를 결정하시면 됩니다.",
  },
  {
    q: "정말 매장에 사람이 상주하나요",
    a: "네. 위탁 기간 동안 저희 인력이 매장에 직접 상주하며 상담, 모집, 운영을 함께 실행합니다.",
  },
  {
    q: "기간과 비용은 어떻게 되나요",
    a: "1개월 기준으로 보통 1개월에서 45일 정도 진행합니다. 수수료는 후불 방식이며, 산정 기준은 진단 후 매장 상황에 맞춰 안내드리고 계약서에 명시합니다.",
  },
  {
    q: "매출 상승을 보장하나요",
    a: "보장해 드리지는 않습니다. 현장 상주 실적과 운영 시스템으로 최선을 다하지만, 결과는 매장 상황에 따라 다를 수 있습니다. 그래서 진단을 먼저 받아보시길 권합니다.",
  },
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
    else if (sess.src === "ai") base = "기타 (AI 검색)";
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

const inputCls = "h-[52px] w-full rounded-xl border-[1.5px] border-[#CFCFCF] px-4 text-base outline-none focus:border-[#009519]";

function Chips({ name, options, value, onChange }: { name: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => (
        <label
          key={o}
          className={`cursor-pointer rounded-full border-[1.5px] px-4 py-2.5 text-[15px] font-bold transition-colors ${
            value === o ? "border-[#009519] bg-[#009519] text-white" : "border-[#CFCFCF] bg-white text-[#333]"
          }`}
        >
          <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="sr-only" />
          {o}
        </label>
      ))}
    </div>
  );
}

/* ── 신청 폼: outsourcing2 와 같은 항목·같은 시트 열 ─────────────────────── */
function ApplyForm() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const sendingRef = useRef(false);
  const doneRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [phone, setPhone] = useState("");
  const [type, setType] = useState("");
  const [concern, setConcern] = useState("");
  const [routeDetected, setRouteDetected] = useState(true);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setRouteDetected(!!detectRoute().base);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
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
    const val = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();
    const set = (n: string, v: string) => {
      const el = form.elements.namedItem(n) as HTMLInputElement | null;
      if (el) el.value = v;
    };
    const digits = phone.replace(/[^0-9]/g, "");
    const etc = val("typeEtc");
    const fail = (m: string) => {
      e.preventDefault();
      setErr(m);
    };
    if (!val("name")) return fail("이름을 입력해주세요.");
    if (!/^01[016789][0-9]{7,8}$/.test(digits)) return fail("연락처를 올바르게 입력해주세요. (예: 010-0000-0000)");
    if (!type) return fail("운영 종목을 선택해주세요.");
    if (type === "기타" && !etc) return fail("기타 종목을 입력해주세요.");
    if (!(form.querySelector("#wt3-consent") as HTMLInputElement | null)?.checked) return fail("개인정보 수집·이용에 동의해주세요.");

    // 기존 시트 열 호환: 번호 3칸 + 확인 3칸(같은 값), 기타 종목 최종값
    const p1 = digits.slice(0, 3);
    const p2 = digits.length === 11 ? digits.slice(3, 7) : digits.slice(3, 6);
    const p3 = digits.length === 11 ? digits.slice(7) : digits.slice(6);
    set("phone1", p1);
    set("phone2", p2);
    set("phone3", p3);
    set("phoneCheck1", p1);
    set("phoneCheck2", p2);
    set("phoneCheck3", p3);
    set("typeFinal", type === "기타" ? `기타 - ${etc}` : "");

    // 유입 경로(자동) + 선택 입력(지역·고민) + 랜딩 버전 → route 열
    const d = detectRoute();
    let r = d.base || val("routeSel") || "직접 방문·미확인";
    if (d.utm) r += ` / UTM: ${d.utm}`;
    const area = val("area");
    if (area) r += ` / 지역: ${area}`;
    if (concern) r += ` / 고민: ${concern}`;
    r += ` / 랜딩: ${VARIANT}`;
    set("route", r);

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
        <form action={FORM_ACTION} method="POST" target={IFRAME} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wt3-name" className="text-sm font-bold">
              이름 <span className="text-[#D14343]">*</span>
            </label>
            <input id="wt3-name" name="name" type="text" autoComplete="name" placeholder="홍길동" className={inputCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wt3-phone" className="text-sm font-bold">
              연락처 <span className="text-[#D14343]">*</span>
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
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold">
              운영 종목 <span className="text-[#D14343]">*</span>
            </span>
            <Chips name="type" options={["헬스장", "필라테스", "PT샵", "기타"]} value={type} onChange={setType} />
            {type === "기타" ? <input name="typeEtc" type="text" placeholder="기타 종목을 직접 입력해주세요" className={inputCls} autoFocus /> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wt3-area" className="text-sm font-bold">
              매장 지역 <span className="font-medium text-[#888]">(선택)</span>
            </label>
            <input id="wt3-area" name="area" type="text" placeholder="예) 서울 마포구, 경기 수원" className={inputCls} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold">
              현재 가장 큰 고민 <span className="font-medium text-[#888]">(선택)</span>
            </span>
            <Chips name="concern" options={["신규 회원 부족", "상담 후 등록 저조", "직원·운영 관리", "남는 매출 부족", "기타"]} value={concern} onChange={setConcern} />
          </div>
          {!routeDetected ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="wt3-route" className="text-sm font-bold">
                알게 된 경로 <span className="font-medium text-[#888]">(선택)</span>
              </label>
              <select id="wt3-route" name="routeSel" defaultValue="" className={`${inputCls} bg-white`}>
                <option value="">선택해주세요</option>
                <option value="네이버 검색">네이버 검색</option>
                <option value="인스타·페이스북 광고">인스타·페이스북 광고</option>
                <option value="네이버 블로그">네이버 블로그</option>
                <option value="지인 소개·아카데미 수강생">지인 소개·아카데미 수강생</option>
                <option value="기타">기타</option>
              </select>
            </div>
          ) : null}

          {/* 기존 시트 연동 호환용 숨김 필드 (outsourcing2 와 동일) */}
          <input type="hidden" name="email" defaultValue="" />
          <input type="hidden" name="phone1" defaultValue="" />
          <input type="hidden" name="phone2" defaultValue="" />
          <input type="hidden" name="phone3" defaultValue="" />
          <input type="hidden" name="phoneCheck1" defaultValue="" />
          <input type="hidden" name="phoneCheck2" defaultValue="" />
          <input type="hidden" name="phoneCheck3" defaultValue="" />
          <input type="hidden" name="typeFinal" defaultValue="" />
          <input type="hidden" name="route" defaultValue="" />
          <input type="hidden" name="source" value={FORM_SOURCE} />
          <input type="hidden" name="token" value={FORM_TOKEN} />

          <div className="rounded-xl bg-[#F5F5F5] px-4 py-3">
            <label className="flex items-start gap-2 text-[13px] leading-snug text-[#444]">
              <input id="wt3-consent" type="checkbox" name="privacyConsent" value="Y" className="mt-0.5 h-4 w-4 flex-none accent-[#009519]" />
              <span>[필수] 개인정보 수집·이용에 동의합니다.</span>
            </label>
            <details className="mt-2 text-[12px] leading-relaxed text-[#666]">
              <summary className="cursor-pointer">자세히 보기</summary>
              수집 항목: 이름, 연락처, 운영 종목, 매장 지역·고민(선택)
              <br />
              이용 목적: 무료 방문 진단 신청 접수 및 상담 연락
              <br />
              보관 기간: 상담 목적 달성 후 지체 없이 파기하며, 관계 법령상 보관이 필요한 경우 그 기간 동안 보관합니다.
              <br />
              <a href="/legal/privacy" target="_blank" rel="noopener" className="underline">
                개인정보처리방침 보기
              </a>
            </details>
          </div>

          {err ? (
            <p className="text-sm font-bold text-[#D14343]" role="alert">
              {err}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={sending}
            className="min-h-[60px] rounded-[14px] bg-[#009519] text-[19px] font-black text-white transition-colors hover:bg-[#007a14] disabled:opacity-60"
          >
            {sending ? "전송 중..." : "무료 방문 진단 신청하기"}
          </button>
          <p className="-mt-2 text-center text-[13px] text-[#666]">* 신청 후 1~2일 안에 연락드립니다.</p>
        </form>
      )}
      <iframe ref={frameRef} name={IFRAME} title="신청 전송" style={{ display: "none" }} onLoad={onFrameLoad} />
    </div>
  );
}

/* ── 자동 슬라이드: 화면에 보일 때만, 손대면 6초 쉬고, paused 면 멈춤, 모션 줄이기 설정이면 자동 넘김 없음 ── */
function AutoSlider({ children, interval = 3500, paused = false, label }: { children: ReactNode[]; interval?: number; paused?: boolean; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const holdUntil = useRef(0);
  const visible = useRef(false);
  const count = children.length;

  const goTo = (i: number) => {
    const el = ref.current;
    const item = el?.children[i] as HTMLElement | undefined;
    if (!el || !item) return;
    el.scrollTo({ left: item.offsetLeft - el.offsetLeft - 24, behavior: "smooth" });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => (visible.current = en.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    const hold = () => (holdUntil.current = Date.now() + 6000);
    const onScroll = () => {
      const kids = Array.from(el.children) as HTMLElement[];
      const center = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      let bestD = Infinity;
      kids.forEach((k, i) => {
        const d = Math.abs(k.offsetLeft - el.offsetLeft + k.offsetWidth / 2 - center);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      setIdx(best);
    };
    el.addEventListener("pointerdown", hold);
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("wheel", hold, { passive: true });
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      el.removeEventListener("pointerdown", hold);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("wheel", hold);
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (paused || !visible.current || Date.now() < holdUntil.current || document.hidden) return;
      goTo((idx + 1) % count);
    }, interval);
    return () => clearInterval(t);
  }, [idx, paused, interval, count]);

  return (
    <div>
      <div ref={ref} aria-label={label} className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
        {children.map((_, i) => (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            onClick={() => {
              holdUntil.current = Date.now() + 6000;
              goTo(i);
            }}
            className={`h-2 rounded-full transition-all ${i === idx ? "w-5 bg-[#009519]" : "w-2 bg-[#C9C9C9]"}`}
          />
        ))}
      </div>
    </div>
  );
}

/* ── 마감 보고 사진: 처음엔 위쪽만, 누르면 전체 ─────────────────────────── */
function SalesCard({ s, onToggle }: { s: (typeof SALES)[number]; onToggle: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
      <div className="px-5 pb-4 pt-5">
        <p className="text-[13px] font-bold text-[#007A14]">{s.tag}</p>
        <p className="mt-1 text-[30px] font-black leading-tight tracking-[-0.02em] text-[#111]">
          누적 <span className="text-[#009519]">{s.big}</span>
        </p>
        <p className="mt-1 text-[14px] font-medium text-[#555]">{s.sub}</p>
      </div>
      <div className={`relative ${open ? "" : "max-h-[300px] overflow-hidden"}`}>
        <Image src={s.src} alt={`${s.tag} 매출 마감 보고 카카오톡 캡처`} width={s.w} height={s.h} sizes="(min-width:520px) 472px, 100vw" className="h-auto w-full" />
        {!open ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" /> : null}
      </div>
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          onToggle(!open);
          if (!open) ga("view_sales_report", { report: s.tag });
        }}
        className="w-full border-t border-[#EEE] py-3.5 text-[14px] font-bold text-[#333]"
      >
        {open ? "접기" : "마감 보고 원본 전체 보기 ↓"}
      </button>
    </div>
  );
}

/* ── 영상 후기: 포스터 → 눌러서 재생, 한 번에 하나만 ─────────────────────── */
function VideoRow() {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const [playing, setPlaying] = useState(-1);
  const play = (i: number) => {
    refs.current.forEach((v, j) => {
      if (v && j !== i) v.pause();
    });
    const v = refs.current[i];
    if (v) {
      v.controls = true;
      void v.play();
      setPlaying(i);
      ga("video_play", { video_index: i + 1 });
    }
  };
  return (
    <AutoSlider label="위탁운영 대표님 영상 후기" paused={playing >= 0} interval={4000}>
      {VIDEOS.map((v, i) => (
        <div key={v.src} className="relative aspect-[9/16] w-[70%] flex-none snap-center overflow-hidden rounded-2xl bg-[#1c1c1c]">
          <video
            ref={(el) => {
              refs.current[i] = el;
            }}
            src={v.src}
            poster={v.poster}
            preload="none"
            playsInline
            className="h-full w-full object-cover"
            onPause={() => setPlaying((p) => (p === i ? -1 : p))}
          />
          {playing !== i ? (
            <button type="button" onClick={() => play(i)} aria-label={`위탁운영 대표님 영상 후기 ${i + 1} 재생`} className="absolute inset-0 flex items-center justify-center bg-black/15">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#009519] shadow-[0_8px_24px_rgba(0,0,0,.4)]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </button>
          ) : null}
        </div>
      ))}
    </AutoSlider>
  );
}

export default function Outsourcing3() {
  const heroRef = useRef<HTMLElement>(null);
  const applyRef = useRef<HTMLElement>(null);
  const [showBar, setShowBar] = useState(false);
  const [salesOpen, setSalesOpen] = useState(0);
  const maxWeek = Math.max(...WEEKS);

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
  const Cta = ({ loc, dark }: { loc: string; dark?: boolean }) => (
    <a
      href="#apply"
      onClick={goApply(loc)}
      className={`flex min-h-[60px] items-center justify-center rounded-[14px] text-[19px] font-black transition-colors ${
        dark ? "bg-[#009519] text-white hover:bg-[#007a14]" : "bg-[#111111] text-white hover:bg-[#000]"
      }`}
    >
      무료 방문 진단 신청하기 →
    </a>
  );

  return (
    <main className="bg-[#E9ECEA] text-[#111111] [word-break:keep-all]">
      <div className="mx-auto w-full max-w-[520px] bg-white">
        {/* 1. 히어로 — 실제 마감 숫자 */}
        <section ref={heroRef} className="relative overflow-hidden bg-[#111111] px-6 pb-12 pt-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#009519]/25 blur-3xl" />
          <p className="relative text-sm font-bold tracking-[0.04em] text-[#2FBF5F]">헬스장 · 필라테스 위탁운영</p>
          <p className="relative mt-6 text-[15px] font-bold text-[#BDBDBD]">매출이 멈춰 있던 필라테스 센터, 위탁 43일 마감 보고</p>
          <p className="relative mt-2 text-[38px] font-black leading-[1.15] tracking-[-0.03em] text-white min-[400px]:text-[42px]">
            누적 <span className="whitespace-nowrap"><span className="text-[#2FBF5F]">1억 1,675만</span> 원</span>
          </p>
          <h1 className="relative mt-6 text-[26px] font-black leading-[1.4] tracking-[-0.02em] text-white">
            매출이 안 나오는 지금,
            <br />
            혼자 버티지 마세요.
          </h1>
          <p className="relative mt-3 text-base leading-[1.65] text-[#C9C9C9]">저희 팀이 센터에 직접 상주하며 매출이 막힌 지점부터 고칩니다.</p>
          <div className="relative mt-7">
            <Cta loc="hero" dark />
          </div>
          <p className="relative mt-3 text-center text-[13px] leading-normal text-[#9A9A9A]">비용 없이 1회 방문 · 진단을 받아보고 결정하셔도 됩니다</p>
        </section>

        {/* 2. 마감 보고 사진 */}
        <section className="flex flex-col gap-6 bg-[#F5F5F5] px-6 py-14">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">실제 위탁 현장 마감 보고</p>
            <h2 className="text-[27px] font-black leading-[1.35] tracking-[-0.02em]">
              말보다
              <br />
              매주 올린 매출 보고를 보여드립니다
            </h2>
            <p className="text-[15px] leading-[1.6] text-[#666]">대표님 단톡방에 매주 그대로 올라간 보고입니다. 매장명만 가렸습니다.</p>
          </div>
          <div className="-mx-6">
            <AutoSlider label="위탁 현장 매출 마감 보고" interval={4500} paused={salesOpen > 0}>
              {SALES.map((s) => (
                <div key={s.src} className="w-[86%] flex-none snap-center">
                  <SalesCard s={s} onToggle={(o) => setSalesOpen((n) => n + (o ? 1 : -1))} />
                </div>
              ))}
            </AutoSlider>
          </div>
          <p className="text-[12px] leading-relaxed text-[#888]">* 결과는 매장 상황에 따라 다를 수 있습니다.</p>
        </section>

        {/* 3. 영상 후기 */}
        <section className="flex flex-col gap-6 bg-[#111111] py-14">
          <div className="flex flex-col gap-3 px-6">
            <p className="text-sm font-bold tracking-[0.04em] text-[#2FBF5F]">맡겨본 대표님의 이야기</p>
            <h2 className="text-[26px] font-black leading-[1.4] tracking-[-0.02em] text-white">
              “저도 처음엔
              <br />
              남에게 맡기는 게 제일 불안했습니다”
            </h2>
            <p className="text-sm text-[#9A9A9A]">자동으로 넘어갑니다 · 눌러서 재생하세요</p>
          </div>
          <VideoRow />
        </section>

        {/* 4. 고민 공감 */}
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
          <p className="text-[19px] font-medium leading-[1.65]">
            대표님 잘못이 아닙니다.
            <br />
            <span className="bg-[#EAF6EC] px-1 font-black text-[#0B3D17]">밖에서 봐야 보이는 문제</span>가 있습니다.
          </p>
        </section>

        {/* 5. 주차별 매출 — 3주차 반등 */}
        <section className="flex flex-col gap-6 bg-[#F5F5F5] px-6 py-14">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">43일 위탁 현장의 주차별 매출</p>
            <h2 className="text-[26px] font-black leading-[1.4] tracking-[-0.02em]">
              처음 2주는 0원이었습니다.
              <br />
              <span className="text-[#009519]">3주차 한 주에 5,434만 원.</span>
            </h2>
            <p className="text-[15px] leading-[1.65] text-[#555]">
              첫 2주는 매출을 쫓지 않습니다. 상담 동선, 가격표, 프리세일 판을 다시 짜는 데 씁니다. 판이 바뀐 뒤부터 숫자가 움직입니다.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5">
            <div className="flex h-[180px] items-end gap-2" role="img" aria-label="1~7주차 매출: 0원, 0원, 5,434만, 1,872만, 872만, 1,652만, 1,845만 원">
              {WEEKS.map((w, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className={`text-[10px] font-bold tabular-nums ${i === 2 ? "text-[#007A14]" : "text-[#888]"}`}>{w ? w.toLocaleString() : "0"}</span>
                  <div className={`w-full rounded-t-md ${i === 2 ? "bg-[#009519]" : w ? "bg-[#9FD8AA]" : "bg-[#E5E5E5]"}`} style={{ height: w ? `${(w / maxWeek) * 140}px` : "4px" }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2 border-t border-[#EEE] pt-2">
              {WEEKS.map((_, i) => (
                <span key={i} className="flex-1 text-center text-[11px] font-bold text-[#666]">
                  {i + 1}주
                </span>
              ))}
            </div>
            <p className="mt-3 text-right text-[11px] text-[#888]">단위: 만 원 · 필라테스 43일 위탁 마감 보고 기준</p>
          </div>
        </section>

        {/* 6. 진행 방식 */}
        <section className="flex flex-col gap-7 px-6 py-14">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">위탁운영은 이렇게 진행됩니다</p>
            <h2 className="text-[26px] font-black leading-[1.35] tracking-[-0.02em]">
              현장에 직접 들어가서,
              <br />
              1개월~45일 동안 함께 잡습니다
            </h2>
          </div>
          <div className="relative flex flex-col gap-3">
            {STEPS.map((s, i) => {
              const last = i === STEPS.length - 1;
              return (
                <div key={s.t} className={`flex gap-4 rounded-2xl p-5 ${last ? "bg-[#009519]" : "bg-[#F5F5F5]"}`}>
                  <span className={`w-[58px] flex-none pt-0.5 text-[13px] font-black leading-[1.5] ${last ? "text-white" : "text-[#007A14]"}`}>{s.k}</span>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <h3 className={`text-lg font-bold leading-[1.4] ${last ? "text-white" : ""}`}>{s.t}</h3>
                    <p className={`text-[15px] leading-[1.6] ${last ? "text-white" : "text-[#666666]"}`}>{s.d}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <Cta loc="steps" />
        </section>

        {/* 7. 실적 숫자 */}
        <section className="bg-[#111111] px-6 py-14">
          <p className="text-sm font-bold tracking-[0.04em] text-[#2FBF5F]">더그로우 위탁운영 실적</p>
          <h2 className="mt-3 text-[26px] font-black leading-[1.4] tracking-[-0.02em] text-white">한두 번 해본 일이 아닙니다</h2>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {NUMBERS.map((n) => (
              <div key={n.l} className="border-t-2 border-[#009519] pt-4">
                <p className="text-[30px] font-black leading-none tracking-[-0.02em] text-white">{n.v}</p>
                <p className="mt-2 text-[13px] font-bold leading-snug text-[#BDBDBD]">{n.l}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[12px] text-[#888]">* 더그로우 누적 운영·위탁 실적 기준</p>
        </section>

        {/* 8. 카톡 후기 */}
        <section className="flex flex-col gap-5 bg-[#F5F5F5] py-14">
          <div className="flex flex-col gap-3 px-6">
            <p className="text-sm font-bold tracking-[0.04em] text-[#007A14]">대표님 후기</p>
            <h2 className="text-[26px] font-black leading-[1.35] tracking-[-0.02em]">
              대표님들이 직접
              <br />
              보내주신 이야기
            </h2>
            <p className="text-sm text-[#666]">자동으로 넘어갑니다 · 옆으로 밀어서 보셔도 됩니다</p>
          </div>
          <AutoSlider label="위탁운영 대표님 카카오톡 후기">
            {REVIEWS.map((r, i) => (
              <div key={r.src} className="w-[72%] flex-none snap-center overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
                <Image src={r.src} alt={`위탁운영 대표님 카카오톡 후기 ${i + 1}`} width={r.w} height={r.h} sizes="340px" className="h-auto w-full" />
              </div>
            ))}
          </AutoSlider>
        </section>

        {/* 9. FAQ */}
        <section className="flex flex-col gap-5 px-6 py-14">
          <h2 className="text-[24px] font-black leading-[1.4] tracking-[-0.02em]">자주 묻는 질문</h2>
          <div className="flex flex-col divide-y divide-[#EEE] border-y border-[#EEE]">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[16px] font-bold leading-[1.5] [&::-webkit-details-marker]:hidden">
                  <span>Q. {f.q}</span>
                  <span className="mt-0.5 flex-none text-xl leading-none text-[#009519] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[15px] leading-[1.7] text-[#555]">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 10. 신청 */}
        <section id="apply" ref={applyRef} className="flex scroll-mt-20 flex-col gap-7 bg-[#111111] px-6 pb-10 pt-14">
          <div className="flex flex-col gap-3">
            <p className="text-[21px] font-black leading-[1.5] text-[#2FBF5F]">지금 이 시기, 함께 넘기겠습니다.</p>
            <h2 className="text-[27px] font-black leading-[1.35] tracking-[-0.02em] text-white">
              먼저 무료 방문 진단으로
              <br />
              점검받아 보세요
            </h2>
            <p className="text-[15px] leading-[1.6] text-[#BDBDBD]">진단만 받아보셔도 됩니다. 진행 여부는 결과를 보고 결정하세요.</p>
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
