import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "심준보 멘토 | 헬스장·필라테스 AI 업무 자동화·운영 시스템 구축" },
  description:
    "대표님 머릿속에서 돌아가던 센터 운영, 시스템이 대신 챙기게. 심준보 멘토가 문의·회원 연락·직원 업무·매일 반복 업무를 우리 센터 규칙에 맞춘 운영 시스템으로 구축합니다. 더그로우컴퍼니 진단 솔루션.",
  keywords: ["헬스장 운영 시스템", "피트니스 AI 자동화", "센터 업무 자동화", "회원 관리 자동화", "직원 업무 관리", "심준보 멘토"],
  alternates: { canonical: "/consulting/diagnosis/sim-junbo" },
  openGraph: {
    title: "심준보 멘토 | AI 업무 자동화·운영 시스템 구축",
    description: "대표님이 챙기던 일을 시스템이 먼저 챙기는 센터. 심준보 멘토의 시스템 진단.",
    url: "/consulting/diagnosis/sim-junbo",
    type: "profile",
    images: ["/consultants/sim-junbo.jpg"],
  },
};

export default function DiagnosisMentorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
