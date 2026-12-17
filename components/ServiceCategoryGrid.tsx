// ─────────────────────────────────────────────────────────────────────────────
// 서비스 카테고리 섹션 (정관장 쇼핑몰 스타일 그리드)
//
// 각 카드의 상단 이미지 영역은 회색 placeholder 박스입니다.
// 나중에 이미지를 넣을 때는 각 항목의 `img` 경로(public/ 기준)에 파일을 넣고,
// 아래 ServiceCard의 placeholder 블록을 <Image .../> 로 교체하시면 됩니다.
// 가격 표기는 price 값으로 제어합니다.
// 단, FREE_CONSULT_SLUGS 에 포함된 상담형 상품은 가격 대신 "무료 상담 받아보기" 문구를
// 표시합니다. 대상 식별은 카드 이름이 아니라 slug 로만 하므로, 표시명이 바뀌어도
// 로직이 깨지지 않습니다.
// ─────────────────────────────────────────────────────────────────────────────

import Image from "next/image";
import MentorImage from "@/components/MentorImage";
import Link from "next/link";

type Card = {
  /** 상품 식별자 — 표시명이 바뀌어도 유지되는 안정적인 키 */
  slug?: string;
  title: string;
  desc?: string;
  price?: string;
  img: string; // public 기준 경로 (예정 파일명)
  accent?: boolean; // 카드 안에 초록(#009519) 악센트 바 표시 여부
  photo?: boolean; // img 파일이 실제로 존재하여 placeholder 대신 사진을 표시할지 여부
  objectPosition?: string; // 사진 노출 위치 (기본: top). 천장이 많은 사진은 아래쪽으로 내림
  status?: { text: string; glow?: boolean; tone?: "yellow" }; // 제목 아래 상태 문구 (glow: 형광 반짝임, tone: "yellow" 면 노란색)
  href?: string; // 설정 시 카드 클릭하면 해당 상세페이지로 이동
  external?: boolean; // 외부 사이트 — next/link 대신 <a target="_blank"> 로 렌더링
};

// 가격 대신 무료 상담 안내를 노출할 상담형 상품.
// 이 세 상품은 정가가 정해진 판매 상품이 아니라 무료 상담으로 시작하는 서비스라
// "0원" 대신 상담 유도 문구를 보여준다. (Supabase products 데이터는 변경하지 않는다)
const FREE_CONSULT_SLUGS = ["startup", "startup-location", "startup-takeover", "outsourcing", "community", "community-corp", "community-univ"] as const;

const FREE_CONSULT_LABEL = "무료 상담 받아보기 →";

const isFreeConsult = (slug?: string) =>
  !!slug && (FREE_CONSULT_SLUGS as readonly string[]).includes(slug);

type Group = {
  category: string;
  desc?: string; // 카테고리 헤더 아래 표시되는 설명 문구
  cards: Card[];
};

const groups: Group[] = [
  {
    category: "창업 솔루션",
    cards: [
      {
        slug: "startup",
        title: "올인원 창업 패키지",
        desc: "입지부터 인테리어, 오픈 프리세일, 운영까지 한 팀이 끝까지",
        price: "0원",
        img: "/startup/startup50.png", // 올인원 창업 패키지 카드 이미지
        photo: true,
        href: "/consulting/startup", // 클릭 시 올인원 창업 패키지 상세페이지로 이동
      },
      {
        slug: "startup-location",
        title: "입지·상권·부동산 임장",
        desc: "자리 하나만큼은 제대로 고르고 싶은 대표님",
        img: "/startup/card-location-map.png",
        photo: true,
        href: "/consulting/startup/location",
      },
      {
        slug: "startup-takeover",
        title: "인수창업",
        desc: "매물로 나온 센터, 이 가격에 들어가도 되는지 확인하고 싶은 대표님",
        img: "/startup/card-takeover.jpg",
        photo: true,
        href: "/consulting/startup/takeover",
      },
    ],
  },
  {
    category: "위탁 솔루션",
    cards: [
      {
        slug: "outsourcing",
        title: "매장 위탁운영",
        desc: "헬스장, 필라테스 샵 등 매장 운영이 어려우신 대표님을 위한 솔루션",
        price: "0원",
        img: "/wt/wt.png", // 매장 위탁운영 카드 이미지
        href: "/consulting/outsourcing", // 클릭 시 매장 위탁운영 상세페이지로 이동
        photo: true,
        accent: true,
      },
      {
        slug: "community",
        title: "아파트 커뮤니티 위탁",
        desc: "입주민 민원은 줄이고 이용률은 올리는 아파트 커뮤니티 시설 운영",
        img: "/legacy/community/837b72cda206d.png", // 아파트 커뮤니티 위탁 카드 이미지
        href: "/consulting/community",
        photo: true,
      },
      {
        slug: "community-corp",
        title: "기업·호텔·공공기관 위탁",
        desc: "사내 피트니스, 호텔 피트니스, 공공체육시설 운영과 보고까지",
        img: "/legacy/community/0ff52097117d9.png", // 기업·호텔·공공기관 위탁 카드 이미지
        href: "/consulting/community2",
        photo: true,
      },
      {
        slug: "community-univ",
        title: "대학교 체육시설 위탁",
        desc: "학기와 방학에 맞춘 대학교 체육시설 리뉴얼과 운영",
        img: "/wt/community.png", // 대학교 체육시설 위탁 카드 이미지 (전용 사진 들어오면 교체)
        href: "/consulting/community3",
        photo: true,
      },
    ],
  },
  {
    category: "진단 솔루션",
    desc: "우리 매장에 직접 방문하여 1:1로 매장 운영을 개선해드립니다.",
    cards: [
      { title: "김재강 멘토", desc: "매장 운영 개선 · 조직 성장", img: "/consultants/kim-jaegang.jpg", href: "/consulting/diagnosis/kim-jaegang", photo: true },
      { title: "김승호 멘토", desc: "매장 운영 개선 · 조직 성장", img: "/consultants/kim-seungho.jpg", href: "/consulting/diagnosis/kim-seungho", photo: true },
      { title: "박정민 멘토", desc: "매장 운영 개선 · PT 매출 증대", img: "/consultants/park-jungmin.png", href: "/consulting/diagnosis/park-jungmin", photo: true },
      { title: "구진완 멘토", desc: "매장 운영 개선 · 조직 성장", img: "/consultants/gu-jinwan.png", href: "/consulting/diagnosis/gu-jinwan", photo: true },
      { title: "허준영 멘토", desc: "신규 고객 유입 · AI", img: "/consultants/heo-junyoung.jpg", href: "/consulting/diagnosis/heo-junyoung", photo: true },
      { title: "황현진 멘토", desc: "상담 등록률 · 세일즈 화법", img: "/consultants/hwang-hyunjin.png", href: "/consulting/diagnosis/hwang-hyunjin", photo: true },
      { title: "박국진 멘토", desc: "자금 · 보증", img: "/consultants/park-gukjin.jpg", href: "/consulting/diagnosis/park-gukjin", photo: true },
      { title: "심준보 멘토", desc: "AI 업무 자동화 · 시스템", img: "/consultants/sim-junbo-card.jpg", href: "/consulting/diagnosis/sim-junbo", photo: true },
      { title: "이석훈 멘토", desc: "운영시스템 · 데이터·AI", img: "/consultants/lee-seokhun.png", href: "/consulting/diagnosis/lee-seokhoon", photo: true },
    ],
  },
  {
    category: "그로우 에듀",
    desc: "피트니스 업계에 도움이 필요한 세미나를 진행합니다.",
    cards: [
      { title: "운영/세일즈 부산세미나", img: "/edu/sales-ops/poster.jpg", href: "/edu/sales-ops", photo: true, objectPosition: "50% 0%", status: { text: "1월 23일(토)", glow: true, tone: "yellow" } }, // 운영/세일즈 서울세미나 카드 이미지
      { title: "창업 세미나", img: "/edu/edustartup.jpg", href: "/edu/startup-class#notify", photo: true, status: { text: "사전 알림 받기", glow: true, tone: "yellow" }, objectPosition: "center top" }, // 창업 세미나 카드 이미지
      { title: "정규 FC 세미나", img: "/edu/edufc-poster.jpg", href: "/edu/fc-class#notify", photo: true, status: { text: "1월 30일(토)", glow: true, tone: "yellow" } }, // 정규 FC 세미나 카드 이미지
      { title: "그룹운동 비즈니스 클래스", img: "/edu/edugx.jpg", href: "/edu/gx-class#notify", photo: true, status: { text: "사전 알림 받기", glow: true, tone: "yellow" } }, // 그룹운동 비즈니스 클래스 카드 이미지
      { title: "진단 컨설턴트 양성과정", img: "/edu/edudcc.jpg", href: "/edu/diagnostic-consultant", photo: true, status: { text: "(모집중)", glow: true }, objectPosition: "center top" }, // 진단 컨설턴트 양성과정 카드 이미지
    ],
  },
];

function ServiceCard({ card }: { card: Card }) {
  const cardClass =
    "group flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#161616] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#009519] hover:shadow-[0_16px_40px_rgba(0,0,0,0.5)]";

  const inner = (
    <>
      {/*
        이미지 placeholder — 정사각형 회색 박스.
        실제 이미지 적용 시 이 블록을 next/image <Image src={card.img} ... /> 로 교체하세요.
        파일 위치(public 기준): {card.img}
      */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#2a2a2a]">
        {card.photo ? (
          <MentorImage
            src={card.img}
            alt={`${card.title} - 더그로우컴퍼니 헬스장·필라테스 피트니스 솔루션`}
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
            style={{ objectPosition: card.objectPosition ?? "center top", filter: "brightness(0.9)" }}
            sizes="(min-width: 1024px) 25vw, 50vw"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#555555]">
            <svg className="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M2.25 6.75h19.5M3.75 4.5h16.5a1.5 1.5 0 011.5 1.5v12a1.5 1.5 0 01-1.5 1.5H3.75a1.5 1.5 0 01-1.5-1.5V6a1.5 1.5 0 011.5-1.5z"
              />
            </svg>
            <span className="px-2 text-center text-[10px] leading-tight break-all opacity-70">
              {card.img}
            </span>
          </div>
        )}
      </div>

      {/* 텍스트 영역: 제목 / 부제 / 가격 */}
      <div className="flex flex-1 flex-col p-4">
        {/* 제목 — accent 카드는 제목 옆에 초록(#009519) 세로 바 */}
        <div className="flex items-start gap-2">
          {card.accent && (
            <span className="mt-0.5 h-4 w-1 flex-shrink-0 rounded-full bg-[#009519]" />
          )}
          <h4 className="break-keep text-sm font-bold leading-snug text-[#EEEEEE] sm:text-base">
            {card.title}
          </h4>
        </div>
        {card.status && (
          <p
            className={
              card.status.glow
                ? `${card.status.tone === "yellow" ? "edu-neon-yellow" : "edu-neon"} mt-1.5 text-sm font-black sm:text-base`
                : "mt-1.5 text-sm font-bold text-[#8A8A8A] sm:text-base"
            }
          >
            {card.status.text}
          </p>
        )}
        {card.desc && (
          <p className="break-keep mt-1.5 text-xs leading-relaxed text-[#999999] sm:text-[13px]">
            {card.desc}
          </p>
        )}
        {isFreeConsult(card.slug) ? (
          <p className="mt-auto pt-3 text-[13px] font-black leading-snug text-[#009519] sm:text-[15px]">
            {FREE_CONSULT_LABEL}
          </p>
        ) : (
          card.price && (
            <p className="mt-auto pt-3 text-base font-black text-[#009519] sm:text-lg">
              {card.price}
            </p>
          )
        )}
      </div>
    </>
  );

  // href가 있으면 카드를 상세페이지 링크로 렌더링
  if (card.href && card.external) {
    return (
      <a href={card.href} target="_blank" rel="noopener" className={cardClass}>
        {inner}
      </a>
    );
  }

  if (card.href) {
    return (
      <Link href={card.href} className={cardClass}>
        {inner}
      </Link>
    );
  }

  return <div className={cardClass}>{inner}</div>;
}

export default function ServiceCategoryGrid() {
  return (
    <section id="services" className="scroll-mt-24 bg-[#0A0A0A] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 섹션 헤더 */}
        <div className="mb-10 text-center sm:mb-14">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#009519] sm:text-sm">
            SERVICES
          </p>
          <h2 className="text-2xl font-black leading-tight text-[#EEEEEE] sm:text-3xl lg:text-4xl">
            나에게 필요한 서비스를 골라보세요
          </h2>
        </div>

        {/* 카테고리 그룹 */}
        <div className="space-y-12 sm:space-y-16">
          {groups.map((group) => (
            <div key={group.category}>
              {/* 카테고리 구분 헤더 */}
              <div className="mb-5 sm:mb-6">
                <div className="flex items-center gap-3">
                  <span className="h-5 w-1 rounded-full bg-[#009519]" />
                  <h3 className="text-lg font-bold text-[#EEEEEE] sm:text-xl">
                    {group.category}
                  </h3>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
                {group.desc && (
                  <p className="desc-shimmer mt-2 pl-4 text-xs font-medium leading-relaxed sm:text-sm">
                    {group.desc}
                  </p>
                )}
              </div>

              {/* 카드 그리드: 모바일 2열 / 태블릿 2열 / PC 4열 */}
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {group.cards.map((card) => (
                  <ServiceCard key={card.title} card={card} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
