"use client";

// 탭·월 이동을 누른 즉시 "불러오는 중" 표시를 띄운다. 반드시 <Link> 안에서 써야 한다(useLinkStatus).
// loading.tsx 를 쓰지 않는 이유: 먼저 200 으로 응답이 나가서, 비관리자에게 /admin 을 404 로 숨기는 규칙이 깨진다.

import { useLinkStatus } from "next/link";

export default function TabPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={"inline-block h-3 w-3 shrink-0 rounded-full border-2 border-current border-t-transparent " + (pending ? "animate-spin opacity-100" : "opacity-0")}
    />
  );
}
