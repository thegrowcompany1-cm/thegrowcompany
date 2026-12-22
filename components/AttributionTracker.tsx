"use client";

// 유입 경로 수집 — 루트 레이아웃에 한 번만 둔다. 화면에 아무것도 그리지 않는다.
//  · 문서가 처음 열릴 때 lib/attribution.ts 의 규칙으로 최초·마지막 유입을 localStorage 에 저장한다.
//  · 세션(자체 방문 추적의 30분 세션)마다 한 번, 그 세션이 어떤 채널로 시작했는지를 /api/track 으로 보낸다
//    (관리자 "유입·상담" 의 채널별 방문 수). 개인정보는 보내지 않는다.
//  · /admin, /api 와 봇 UA 는 건너뛴다. 쿠키를 쓰지 않는다.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureAttribution, type Touch } from "@/lib/attribution";
import { submitFormLead } from "@/lib/leadSubmit";

const EXCLUDED = ["/admin", "/api"];
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|bingpreview|headless|lighthouse|pagespeed|monitor|uptime/i;
const SENT_KEY = "tgc:at:sent"; // sessionStorage — 마지막으로 보낸 세션 ID

let documentTouch: Touch | null | undefined; // 이 문서(전체 페이지 로드)의 유입. undefined = 아직 계산 전

export default function AttributionTracker() {
  const pathname = usePathname() ?? "/";

  // 인라인 HTML 폼(위탁 1·2)이 상담 신청 저장·전환 이벤트를 부를 수 있게 진입점을 등록한다
  useEffect(() => {
    window.__tgcLead = { submitForm: submitFormLead };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (EXCLUDED.some((p) => pathname === p || pathname.startsWith(p + "/")) || BOT_RE.test(navigator.userAgent)) return;

    const isDocumentLoad = documentTouch === undefined;
    if (isDocumentLoad) documentTouch = captureAttribution();

    try {
      const visitorId = localStorage.getItem("tgc:vt:visitor") ?? "";
      const sessionId = (JSON.parse(localStorage.getItem("tgc:vt:session") ?? "null") as { id?: string } | null)?.id ?? "";
      if (!visitorId || !sessionId || sessionStorage.getItem(SENT_KEY) === sessionId) return;
      sessionStorage.setItem(SENT_KEY, sessionId);

      // 문서가 열린 직후 시작된 세션은 그 문서의 유입으로, 오래 머문 뒤 이어진 새 세션은 직접 유입으로 본다
      const t = isDocumentLoad ? documentTouch : null;
      const body = JSON.stringify({
        type: "attr",
        visitorId,
        sessionId,
        channel: t?.ch ?? "direct",
        utmSource: t?.src ?? "",
        utmMedium: t?.med ?? "",
        utmCampaign: t?.cmp ?? "",
        utmContent: t?.cnt ?? "",
        utmTerm: t?.trm ?? "",
        clickIdType: t?.cidType ?? "",
        referrer: t?.ref ?? "",
        landing: pathname,
      });
      void fetch("/api/track", { method: "POST", headers: { "Content-Type": "text/plain" }, body, keepalive: true }).catch(() => {});
    } catch {
      /* 추적 실패는 사이트에 영향을 주지 않는다 */
    }
  }, [pathname]);

  return null;
}
