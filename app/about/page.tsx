import type { Metadata } from "next";
import AboutPage from "@/components/about/AboutPage";

export const metadata: Metadata = {
  title: { absolute: "여긴 어떤곳일까 | 더그로우컴퍼니 소개" },
  description:
    "헬스장·필라테스를 직접 운영해 온 사람들이 만든 피트니스 비즈니스 컨설팅 회사. 창업부터 위탁운영, 진단, 교육까지 한 팀이 끝까지 갑니다. 고객은 언제나 소비자입니다.",
  robots: { index: false, follow: false }, // 메뉴 비노출 중 — 공개 시 이 줄 삭제
  alternates: { canonical: "/about" },
  openGraph: {
    title: { absolute: "여긴 어떤곳일까 | 더그로우컴퍼니 소개" },
    description: "직접 운영해 본 사람들이 만든 피트니스 컨설팅 회사, 더그로우컴퍼니 이야기.",
    url: "/about",
    type: "website",
    images: ["/legacy/startup-class/577699bfe5a3e.jpg"],
  },
};

export default function Page() {
  return <AboutPage />;
}
