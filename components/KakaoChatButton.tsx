"use client";

// 창업·위탁 컨설팅 랜딩 오른쪽 하단 카카오톡 채널 1:1 문의 버튼.
// 설문(폼) 대신 바로 질문하고 싶은 방문자용. 경로 목록만 바꾸면 노출 페이지 조정 가능.
import { usePathname } from "next/navigation";

const KAKAO_CHAT_URL = "https://pf.kakao.com/_NrzWb/chat";

const SHOW_PATHS = [
  "/consulting/startup",
  "/consulting/startup2",
  "/consulting/startup3",
  "/consulting/outsourcing",
  "/consulting/outsourcing2",
  "/consulting/outsourcing3",
];

// 하단 고정 CTA 바가 버튼 자리와 겹치는 페이지만 --kakao-fab-bottom 을 (바 높이 + 12px)로 올린다.
// max 는 겹치는 화면 폭. 바 높이나 노출 구간이 바뀌면 여기도 같이 맞춘다.
const BAR_OFFSETS: Record<string, { bottom: number; max?: number }> = {
  "/consulting/startup2": { bottom: 90, max: 820 }, // 가운데 480px 바(78px) — 넓은 화면에서는 안 겹침
  "/consulting/startup3": { bottom: 90, max: 820 },
  "/consulting/outsourcing": { bottom: 72, max: 767 }, // StickyCtaBar(60px)는 모바일에서만
  "/consulting/outsourcing2": { bottom: 72, max: 767 },
  "/consulting/outsourcing3": { bottom: 91 }, // 전체 폭 바(79px)
};

export default function KakaoChatButton() {
  const pathname = usePathname();
  if (!pathname || !SHOW_PATHS.includes(pathname)) return null;

  const onClick = () => {
    try {
      const w = window as unknown as { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };
      w.gtag?.("event", "kakao_chat_click", { page_path: pathname });
      w.fbq?.("trackCustom", "KakaoChatClick", { page: pathname });
    } catch {}
  };

  const offset = BAR_OFFSETS[pathname];
  const offsetRule = offset && `.kakao-chat-fab{--kakao-fab-bottom:${offset.bottom}px}`;
  const offsetCss = offset?.max ? `@media(max-width:${offset.max}px){${offsetRule}}` : offsetRule ?? "";

  return (
    <a
      href={KAKAO_CHAT_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      aria-label="카카오톡으로 바로 문의하기"
      className="kakao-chat-fab"
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          fill="#191919"
          d="M12 3C6.48 3 2 6.53 2 10.88c0 2.8 1.86 5.26 4.66 6.65l-.95 3.48c-.08.3.26.54.52.37l4.15-2.74c.53.06 1.06.1 1.62.1 5.52 0 10-3.53 10-7.86S17.52 3 12 3z"
        />
      </svg>
      <span>카톡 문의하기</span>
      <style>{`
        .kakao-chat-fab{position:fixed;right:16px;bottom:calc(var(--kakao-fab-bottom,20px) + env(safe-area-inset-bottom));z-index:60;
          display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 18px 0 14px;border-radius:999px;
          background:#FEE500;color:#191919;font-weight:800;font-size:15px;letter-spacing:-.2px;text-decoration:none;
          box-shadow:0 8px 24px rgba(0,0,0,.18);transition:transform .15s ease,box-shadow .15s ease}
        .kakao-chat-fab:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(0,0,0,.22)}
        @media(max-width:640px){.kakao-chat-fab{right:12px;height:48px;padding:0 14px 0 12px;font-size:14px}}
      `}</style>
      <style>{offsetCss}</style>
    </a>
  );
}
