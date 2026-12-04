import type { Metadata } from "next";
import AboutPage from "@/components/about/AboutPage";

export const metadata: Metadata = {
  title: { absolute: "여긴 어떤곳일까 | 더그로우컴퍼니 소개" },
  description:
    "헬스장·필라테스를 직접 운영해 온 사람들이 만든 피트니스 비즈니스 컨설팅 회사. 창업부터 위탁운영, 진단, 교육까지 한 팀이 끝까지 갑니다. 고객은 언제나 소비자입니다.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: { absolute: "여긴 어떤곳일까 | 더그로우컴퍼니 소개" },
    description: "직접 운영해 본 사람들이 만든 피트니스 컨설팅 회사, 더그로우컴퍼니 이야기.",
    url: "/about",
    type: "website",
    images: ["/edu/gx-class/gx-community-group.jpg"],
  },
};

export default function Page() {
  return <AboutPage />;
}
