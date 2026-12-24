"use client";

// 유입 경로 수집 — 루트 레이아웃에 한 번만 둔다. 화면에 아무것도 그리지 않는다.
//  · 문서가 처음 열릴 때 lib/attribution.ts 의 규칙으로 최초·마지막 유입을 브라우저(localStorage)에 저장한다.
//    상담 신청 성공 시 generate_lead 이벤트의 채널·캠페인 값으로만 쓰인다. 서버로 보내거나 DB 에 저장하지 않는다.
//  · /admin, /api 와 봇 UA 는 건너뛴다. 쿠키를 쓰지 않는다.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureAttribution, type Touch } from "@/lib/attribution";
import { submitFormLead } from "@/lib/leadSubmit";

const EXCLUDED = ["/admin", "/api"];
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|bingpreview|headless|lighthouse|pagespeed|monitor|uptime/i;

let documentTouch: Touch | null | undefined; // 이 문서(전체 페이지 로드)의 유입. undefined = 아직 계산 전

export default function AttributionTracker() {
  const pathname = usePathname() ?? "/";

  // 인라인 HTML 폼(위탁 1·2)이 상담 신청 성공 판정·전환 이벤트를 부를 수 있게 진입점을 등록한다
  useEffect(() => {
    window.__tgcLead = { submitForm: submitFormLead };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (EXCLUDED.some((p) => pathname === p || pathname.startsWith(p + "/")) || BOT_RE.test(navigator.userAgent)) return;

    if (documentTouch === undefined) documentTouch = captureAttribution();
  }, [pathname]);

  return null;
}
