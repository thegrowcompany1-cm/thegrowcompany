// 회사 소개 페이지(/about) — 헤더 메뉴 "여긴 어떤곳일까?"
// 구조: 히어로(질문) → 답 → 현장 이야기 → 결심 → 원칙(고객은 언제나 소비자) → 숫자 → 하는 일 → 현장 → 사람들 → 환영
// 규칙: 수치는 사이트 다른 페이지에 이미 쓰인 것만. 사진은 자체 사진만.
import Image from "next/image";
import Link from "next/link";
import Reveal from "./Reveal";

/**
 * 직원 단체 사진 — 파일을 public/about/team.jpg 로 넣고 아래 값을 "/about/team.jpg" 로 바꾸면
 * "자랑스러운 구성원들" 섹션이 나타난다. null 이면 섹션을 숨긴다.
 */
const TEAM_PHOTO: string | null = null;

const HERO_IMG = "/edu/gx-class/gx-community-group.jpg";

const NUMBERS = [
  { v: "250+", l: "함께 연 헬스장·필라테스 센터" },
  { v: "52", l: "직접 총괄 운영한 센터" },
  { v: "130%", l: "매장 위탁운영 평균 매출 상승률" },
  { v: "1,000+", l: "그로우 에듀 교육 수강생" },
];

const SERVICES = [
  { t: "창업 솔루션", d: "입지·상권 분석부터 인테리어, 오픈 프리세일, 운영 세팅까지 한 팀이 갑니다.", href: "/consulting/startup" },
  { t: "매장 위탁운영", d: "운영이 막힌 매장에 팀이 직접 들어갑니다. 매출이 오르지 않으면 수수료를 받지 않습니다.", href: "/consulting/outsourcing" },
  { t: "시설 위탁운영", d: "아파트, 기업·호텔·공공기관, 대학교 체육시설을 장기로 맡아 운영합니다.", href: "/consulting/community" },
  { t: "진단 솔루션", d: "분야별 멘토가 센터를 1:1로 진단하고, 내일 바로 바꿀 것부터 처방합니다.", href: "/consulting/diagnosis" },
  { t: "그로우 에듀", d: "운영·세일즈·창업·FC까지, 현장에서 바로 쓰는 것만 가르칩니다.", href: "/edu" },
  { t: "그로우 인테리어", d: "피트니스 전문 계열사가 동선과 매출을 기준으로 공간을 짓습니다.", href: "https://www.growinterior.co.kr/", external: true },
];

const FIELD = [
  { src: "/legacy/startup/6aeda0e2f50ad.jpg", c: "입지 임장", w: 1050, h: 1400 },
  { src: "/legacy/startup/482325a2e8663.jpg", c: "오픈 프리세일 상담", w: 1600, h: 1200 },
  { src: "/legacy/startup-class/577699bfe5a3e.jpg", c: "그로우 아카데미 원데이 클래스", w: 1080, h: 1184 },
  { src: "/legacy/fc-class/4b9ce2fb80778.jpg", c: "정규 FC 세미나", w: 1440, h: 1440 },
  { src: "/edu/dcc/field.jpg", c: "현장 진단 미팅", w: 1144, h: 644 },
  { src: "/legacy/startup/badee82e80f1a.jpg", c: "공실 실측", w: 1050, h: 1400 },
  { src: "/legacy/startup-class/14ef0952b9b0d.jpg", c: "창업 세미나 수료", w: 1080, h: 808 },
  { src: "/legacy/startup/57d1714abddb9.jpg", c: "센터 직원 교육", w: 1600, h: 2133 },
  { src: "/legacy/startup/3fe6ca005fb28.jpg", c: "입지 분석 미팅", w: 1440, h: 1080 },
];

const PEOPLE = [
  { n: "김재강", r: "매장 운영 개선 · 조직 성장", img: "/consultants/kim-jaegang.jpg", href: "/consulting/diagnosis/kim-jaegang" },
  { n: "김승호", r: "매장 운영 개선 · 조직 성장", img: "/consultants/kim-seungho.jpg", href: "/consulting/diagnosis/kim-seungho" },
  { n: "박정민", r: "매장 운영 개선 · PT 매출", img: "/consultants/park-jungmin.png", href: "/consulting/diagnosis/park-jungmin" },
  { n: "구진완", r: "매장 운영 개선 · 조직 성장", img: "/consultants/gu-jinwan.png", href: "/consulting/diagnosis/gu-jinwan" },
  { n: "허준영", r: "신규 고객 유입 · AI", img: "/consultants/heo-junyoung.jpg", href: "/consulting/diagnosis/heo-junyoung" },
  { n: "황현진", r: "상담 등록률 · 세일즈 화법", img: "/consultants/hwang-hyunjin.png", href: "/consulting/diagnosis/hwang-hyunjin" },
  { n: "박국진", r: "자금 · 보증", img: "/consultants/park-gukjin.jpg", href: "/consulting/diagnosis/park-gukjin" },
  { n: "이석훈", r: "운영시스템 · 데이터·AI", img: "/consultants/lee-seokhun.png", href: "/consulting/diagnosis/lee-seokhoon" },
];

const CSS = `
.ab{word-break:keep-all}
@media (scripting:enabled){.ab-rv{opacity:0;transform:translateY(28px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}.ab-rv.is-in{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ab-rv{opacity:1;transform:none;transition:none}}
.ab-hero-green{background:linear-gradient(160deg,#00b81f 0%,#009519 45%,#006b12 100%);clip-path:polygon(0 0,68% 0,44% 100%,0 100%)}
.ab-hero-m{background:linear-gradient(180deg,#009519 0%,#007a14 100%)}
@media (min-width:1024px){.ab-hero-m{background:none}}
.ab-quote{font-family:Georgia,'Times New Roman',serif}
.ab-think{position:relative;padding-left:22px}
.ab-think::before{content:"";position:absolute;left:0;top:.35em;bottom:.35em;width:4px;border-radius:2px;background:#009519}
.ab-svc{transition:background-color .25s,color .25s}
.ab-svc:hover{background:#009519;color:#fff}
.ab-svc:hover .ab-svc-d{color:rgba(255,255,255,.92)}
.ab-svc:hover .ab-svc-i{color:#fff}
.ab-svc .ab-arrow{transition:transform .25s}
.ab-svc:hover .ab-arrow{transform:translateX(6px)}
.ab-mason{columns:2;column-gap:10px}
@media (min-width:1024px){.ab-mason{columns:3;column-gap:16px}}
.ab-mason figure{break-inside:avoid;margin:0 0 10px}
@media (min-width:1024px){.ab-mason figure{margin-bottom:16px}}
.ab-cue{animation:ab-bob 1.8s ease-in-out 3}
@keyframes ab-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}
@media (prefers-reduced-motion:reduce){.ab-cue{animation:none}}
`;

function Eyebrow({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`mb-4 text-xs font-bold uppercase tracking-[0.3em] sm:text-sm ${light ? "text-[#007A14]" : "text-[#2FBF5F]"}`}>
      {children}
    </p>
  );
}

export default function AboutPage() {
  return (
    <main className="ab bg-[#111111] text-[#EEEEEE]">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* 1. 히어로 — 질문 */}
      <section className="relative isolate overflow-hidden lg:flex lg:min-h-[720px] lg:items-center">
        <div className="relative aspect-[16/9] w-full lg:absolute lg:inset-0 lg:-z-20 lg:aspect-auto">
          <Image src={HERO_IMG} alt="더그로우컴퍼니 현장 행사 단체 사진" fill priority sizes="100vw" className="object-cover object-center" />
          <div className="absolute inset-0 hidden bg-black/45 lg:block" />
        </div>
        <div className="ab-hero-green absolute inset-0 -z-10 hidden opacity-[.94] lg:block" />
        <div className="ab-hero-m mx-auto w-full max-w-6xl px-5 pb-14 pt-10 sm:px-8 lg:bg-none lg:py-0">
          <div className="max-w-[640px]">
            <p className="mb-6 text-base font-black tracking-[0.5em] text-white sm:text-lg">여 긴 어 떤 곳 일 까</p>
            <h1 className="text-[30px] font-black leading-[1.3] text-white sm:text-[44px] lg:text-[54px]">
              “헬스장 컨설팅 회사는 이렇게 많은데, 왜 믿고 맡길 곳은 없을까?”
            </h1>
            <p className="mt-6 text-lg font-bold text-white sm:text-xl">더그로우는 이 한 줄에서 시작했습니다.</p>
          </div>
          <a href="#why" className="ab-cue mt-10 inline-flex flex-col items-center gap-2 text-sm font-bold text-white lg:mt-16">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#009519]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
            </span>
            이유가 궁금하다면
          </a>
        </div>
      </section>

      {/* 2~3. 답 + 현장 이야기 (화이트, 긴 글) */}
      <section id="why" className="scroll-mt-24 bg-white px-5 py-20 text-[#333333] sm:px-8 sm:py-28">
        <div className="mx-auto max-w-[680px]">
          <Reveal>
            <p className="text-lg text-[#666666]">처음 오신 대표님들이 가장 먼저 묻는 말이 있습니다.</p>
            <p className="mt-3 text-2xl font-black text-[#111111] sm:text-3xl">“다른 컨설팅이랑 뭐가 다른데요?”</p>
            <p className="mt-10 text-lg text-[#666666]">저희는 이렇게 답합니다.</p>
          </Reveal>
          <Reveal>
            <blockquote className="relative mt-6 rounded-2xl bg-[#F5F5F5] px-7 py-9 sm:px-10 sm:py-12">
              <span className="ab-quote pointer-events-none absolute -top-6 left-5 text-[88px] leading-none text-[#009519]" aria-hidden="true">“</span>
              <p className="text-[22px] font-black leading-[1.55] text-[#111111] sm:text-[28px]">
                컨설팅 회사를 찾는 대표님의 마음을 너무 잘 압니다.
                <br />
                <span className="text-[#007A14]">저희도 매달 매출표 앞에서 답을 찾던 운영자였으니까요.</span>
              </p>
            </blockquote>
          </Reveal>

          <Reveal className="mt-24">
            <Eyebrow light>STORY</Eyebrow>
            <h2 className="text-[26px] font-black leading-snug text-[#111111] sm:text-[34px]">잠시 현장 이야기를 해보겠습니다.</h2>
          </Reveal>
          <Reveal>
            <div className="mt-8 space-y-6 text-[17px] leading-[1.9] sm:text-lg">
              <p>
                더그로우는 책상에서 시작한 컨설팅 회사가 아닙니다. 필라테스 46개, 대형 피트니스 6개.{" "}
                <b className="text-[#111111]">52개 센터를 직접 총괄하며 10년 넘게 현장</b>에 있던 사람들이 모였습니다.
              </p>
              <p>센터를 운영하는 동안 저희도 수많은 업체에 일을 맡겼습니다. 그리고 매번 같은 곳에서 답답했습니다.</p>
            </div>
          </Reveal>
          <div className="mt-10 space-y-7">
            {[
              "“센터를 한 번도 운영해 보지 않은 사람이 왜 운영을 가르칠까?”",
              "“입지 따로, 인테리어 따로, 마케팅 따로. 문제가 생기면 대체 누가 책임지지?”",
              "“광고 노출은 늘었다는데, 왜 등록은 그대로일까?”",
            ].map((t, i) => (
              <Reveal key={t} delay={i * 120}>
                <p className="ab-think text-xl font-bold leading-relaxed text-[#111111] sm:text-[22px]">{t}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-14">
            <p className="text-[17px] leading-[1.9] sm:text-lg">어느 순간 깨달았습니다.</p>
            <p className="mt-5 text-[24px] font-black leading-[1.5] text-[#111111] sm:text-[30px]">
              대표님은 돈을 내고 서비스를 사는 <span className="bg-[#EAF6EC] px-1 text-[#0B3D17]">소비자</span>인데,
              <br className="hidden sm:block" /> 아무도 소비자처럼 대해 주지 않았습니다.
            </p>
            <p className="mt-6 text-[17px] leading-[1.9] sm:text-lg">
              돈을 낸 쪽이 결과를 걱정하고, 돈을 받은 쪽은 보고서만 남기고 떠나는 구조. 저희가 겪은 불편은 대부분 여기서 나왔습니다.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 4. 결심 (다크, 큰 글씨) */}
      <section className="bg-[#111111] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="text-xl font-bold text-[#BDBDBD] sm:text-2xl">그렇다면…</p>
            <h2 className="mt-4 text-[32px] font-black leading-[1.3] text-white sm:text-[48px] lg:text-[60px]">
              우리가 불편했던 걸
              <br />
              <span className="text-[#2FBF5F]">전부 없앤 회사</span>를 만들자.
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-4 sm:gap-5 lg:grid-cols-3">
            {[
              { k: "01", t: "한 팀이 끝까지 가는 회사", d: "입지부터 인테리어, 오픈, 운영까지 따로 맡기지 않습니다. 처음 만난 팀이 마지막까지 책임집니다." },
              { k: "02", t: "운영해 본 사람만 앞에 서는 회사", d: "대표님 앞에 서는 사람은 모두 센터를 직접 운영해 본 사람입니다. 이론이 아니라 겪은 것을 말합니다." },
              { k: "03", t: "결과로 돈을 받는 회사", d: "매장 위탁운영은 매출이 오르지 않으면 수수료를 받지 않습니다. 저희 성적표는 대표님의 매출입니다." },
            ].map((c, i) => (
              <Reveal key={c.k} delay={i * 120}>
                <div className="h-full rounded-2xl border border-white/10 bg-[#161616] p-7 sm:p-8">
                  <p className="text-sm font-black tracking-widest text-[#2FBF5F]">{c.k}</p>
                  <h3 className="mt-4 text-xl font-black text-white sm:text-[22px]">{c.t}</h3>
                  <p className="mt-3 text-[15px] leading-[1.8] text-[#BDBDBD] sm:text-base">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 원칙 — 고객은 언제나 소비자 (시그니처, 초록) */}
      <section className="relative overflow-hidden bg-[#009519] px-5 py-24 text-white sm:px-8 sm:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[.08]"
          style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 0)", backgroundSize: "28px 28px" }}
        />
        <div className="relative mx-auto max-w-5xl">
          <Reveal>
            <p className="text-lg font-black tracking-[0.2em] text-white sm:text-xl">더그로우의 단 하나의 원칙</p>
            <h2 className="mt-5 text-[42px] font-black leading-[1.15] sm:text-[64px] lg:text-[84px]">
              고객은 언제나
              <br />
              소비자입니다.
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-5 lg:grid-cols-2 lg:gap-6">
            <Reveal>
              <div className="h-full rounded-2xl bg-white p-8 text-[#333333] sm:p-10">
                <p className="text-sm font-black tracking-widest text-[#007A14]">하나</p>
                <h3 className="mt-3 text-[22px] font-black text-[#111111] sm:text-[26px]">대표님은 저희의 소비자입니다.</h3>
                <p className="mt-4 text-base leading-[1.85] sm:text-[17px]">
                  계약서에 도장 찍으면 끝나는 관계로 일하지 않습니다. 대표님이 쓴 돈이 매출로 돌아왔는지, 그게 저희가 받는 유일한 평가입니다.
                </p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-2xl bg-white p-8 text-[#333333] sm:p-10">
                <p className="text-sm font-black tracking-widest text-[#007A14]">둘</p>
                <h3 className="mt-3 text-[22px] font-black text-[#111111] sm:text-[26px]">대표님의 회원도 소비자입니다.</h3>
                <p className="mt-4 text-base leading-[1.85] sm:text-[17px]">
                  모든 제안은 회원의 눈으로 먼저 봅니다. 간판을 보고, 문을 열고, 상담을 받고, 결제하기까지. 소비자가 망설이는 지점을 찾는 데서 전략이 시작됩니다.
                </p>
              </div>
            </Reveal>
          </div>
          <Reveal>
            <p className="mt-12 max-w-3xl text-xl font-bold leading-[1.7] text-white sm:text-2xl">
              그래서 저희는 회의실보다 현장에 더 오래 있습니다. 상권을 직접 걷고, 상담 동선을 직접 서 보고, 오픈 프리세일을 직접 뜁니다.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 6. 숫자 */}
      <section className="bg-[#0A0A0A] px-5 py-24 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <Eyebrow>PROOF</Eyebrow>
            <h2 className="text-[28px] font-black leading-snug text-white sm:text-[40px]">말보다 숫자로 보여드립니다.</h2>
          </Reveal>
          <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
            {NUMBERS.map((n, i) => (
              <Reveal key={n.l} delay={i * 100}>
                <div className="border-t-2 border-[#009519] pt-6">
                  <p className="text-[40px] text-white font-black leading-none sm:text-[60px] lg:text-[68px]">{n.v}</p>
                  <p className="mt-4 text-[15px] font-bold leading-snug text-[#CCCCCC] sm:text-base">{n.l}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-12 text-xs text-[#9A9A9A]">* 더그로우 각 서비스 페이지에 표기된 누적 실적 기준입니다.</p>
        </div>
      </section>

      {/* 7. 하는 일 (화이트, 리스트) */}
      <section className="bg-white px-5 py-24 text-[#333333] sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <Eyebrow light>WHAT WE DO</Eyebrow>
            <h2 className="text-[28px] font-black leading-snug text-[#111111] sm:text-[40px]">
              그래서 더그로우는
              <br className="sm:hidden" /> 이런 일을 합니다.
            </h2>
            <p className="mt-4 text-[17px] text-[#666666]">대표님 센터의 시작부터 성장까지, 필요한 일을 한 지붕 아래에 모았습니다.</p>
          </Reveal>
          <ul className="mt-12 border-t border-[#E5E5E5]">
            {SERVICES.map((s, i) => {
              const inner = (
                <>
                  <span className="ab-svc-i w-10 shrink-0 text-sm font-black text-[#007A14] sm:w-16 sm:text-base">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1">
                    <span className="block text-xl font-black sm:text-[26px]">{s.t}</span>
                    <span className="ab-svc-d mt-1.5 block text-[15px] leading-relaxed text-[#666666] sm:text-base">{s.d}</span>
                  </span>
                  <span className="ab-arrow shrink-0 text-2xl font-black" aria-hidden="true">→</span>
                </>
              );
              const cls = "ab-svc flex items-center gap-4 border-b border-[#E5E5E5] px-2 py-6 text-[#111111] sm:gap-6 sm:px-5 sm:py-8";
              return (
                <li key={s.t}>
                  {s.external ? (
                    <a href={s.href} target="_blank" rel="noopener" className={cls}>
                      {inner}
                    </a>
                  ) : (
                    <Link href={s.href} className={cls}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 8. 현장 사진 */}
      <section className="bg-[#111111] px-5 py-24 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <Eyebrow>FIELD</Eyebrow>
            <h2 className="text-[28px] font-black leading-snug text-white sm:text-[40px]">책상보다 현장에 더 오래 있습니다.</h2>
            <p className="mt-4 text-[17px] text-[#BDBDBD]">보여드리기 위해 찍은 사진이 아닙니다. 일하다 남은 사진들입니다.</p>
          </Reveal>
          <div className="ab-mason mt-12">
            {FIELD.map((f) => (
              <figure key={f.src} className="group relative overflow-hidden rounded-xl bg-[#1c1c1c]">
                <Image
                  src={f.src}
                  alt={`더그로우컴퍼니 ${f.c} 현장 사진`}
                  width={f.w}
                  height={f.h}
                  sizes="(min-width:1024px) 33vw, 50vw"
                  className="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-3 pt-10 text-[13px] font-bold text-white sm:text-sm">
                  {f.c}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 9. 사람들 */}
      <section className="bg-[#0A0A0A] px-5 py-24 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          {TEAM_PHOTO ? (
            <Reveal className="mb-20">
              <Eyebrow>OUR PEOPLE</Eyebrow>
              <h2 className="text-[28px] font-black leading-snug text-white sm:text-[40px]">자랑스러운 더그로우 구성원들입니다.</h2>
              <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-2xl">
                <Image src={TEAM_PHOTO} alt="더그로우컴퍼니 구성원 단체 사진" fill sizes="(min-width:1152px) 1152px, 100vw" className="object-cover" />
              </div>
            </Reveal>
          ) : null}
          <Reveal>
            <Eyebrow>MENTORS</Eyebrow>
            <h2 className="text-[28px] font-black leading-snug text-white sm:text-[40px]">대표님 앞에 서는 사람들</h2>
            <p className="mt-4 text-[17px] text-[#BDBDBD]">각자 한 분야를 현장에서 끝까지 겪어 본 사람들입니다.</p>
          </Reveal>
          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {PEOPLE.map((p, i) => (
              <Reveal key={p.n} delay={(i % 4) * 80}>
                <Link
                  href={p.href}
                  className="group block overflow-hidden rounded-2xl border border-white/10 bg-[#161616] transition-all duration-200 hover:-translate-y-1 hover:border-[#009519]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#1c1c1c]">
                    <Image src={p.img} alt={`${p.n} 멘토`} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]" />
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-lg font-black text-white">{p.n} 멘토</p>
                    <p className="mt-1 text-[13px] leading-snug text-[#9A9A9A] sm:text-sm">{p.r}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10. 환영 */}
      <section className="bg-[#111111] px-5 pb-28 pt-24 sm:px-8 sm:pb-36 sm:pt-32">
        <div className="mx-auto max-w-[760px] text-center">
          <Reveal>
            <p className="text-lg text-[#BDBDBD] sm:text-xl">갑자기 자랑이 길어졌네요.</p>
            <h2 className="mt-4 text-[30px] font-black leading-[1.35] text-white sm:text-[44px]">
              더그로우에 오신 것을
              <br />
              <span className="text-[#2FBF5F]">환영합니다.</span>
            </h2>
            <p className="mx-auto mt-8 max-w-[560px] text-[17px] leading-[1.9] text-[#CCCCCC] sm:text-lg">
              지금 바로 상담하지 않으셔도 괜찮습니다. 칼럼과 운영 노하우만 읽으셔도 대표님 센터에 1%라도 도움이 되도록 쓰고 있습니다.
            </p>
          </Reveal>
          <Reveal>
            <div className="mt-12 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link
                href="/#services"
                className="inline-flex h-[58px] items-center justify-center rounded-xl bg-[#009519] px-8 text-[19px] font-black text-white transition-colors hover:bg-[#007a14]"
              >
                나에게 맞는 서비스 고르기 →
              </Link>
              <Link
                href="/info/column"
                className="inline-flex h-[58px] items-center justify-center rounded-xl border border-white/20 px-8 text-[17px] font-bold text-[#EEEEEE] transition-colors hover:border-[#009519] hover:text-[#2FBF5F]"
              >
                창업 칼럼 먼저 읽어보기
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
