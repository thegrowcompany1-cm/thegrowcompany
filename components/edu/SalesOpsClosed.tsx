"use client";

// 2기 세미나(운영/세일즈, 부산) 오픈 알림 폼 — 신청 오픈 전까지 결제 카드 자리에 노출.
// /edu/sales-ops · sales-ops2 · sales-ops3 의 결제 카드(SalesOpsPay) 자리에 들어간다. lib/salesOps.ts 의 SO_ENDED 가 true 일 때만 쓴다.
// 폼·저장은 components/edu/OpenNotifyForm.tsx (course="sales-ops") 가 맡는다.

import { NotifySection } from "@/components/edu/OpenNotifyForm";

export default function SalesOpsClosed({ page }: { page: string }) {
  return (
    <NotifySection
      course="sales-ops"
      page={page}
      tone="bare"
      title="2기 세미나 · 2027년 1월 23일(토) 부산"
      sub="신청이 열리면 가장 먼저 알려드립니다. 오픈 알림을 받아보세요"
    />
  );
}
