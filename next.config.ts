import type { NextConfig } from "next";

// 아임웹 서비스 종료에 대비해 아임웹 CDN 이미지를 전부 public/legacy 로 옮겼다.
// 원격 이미지가 더 이상 없어 images.remotePatterns 도 함께 제거했다.
const nextConfig: NextConfig = {
  // 그로우 인테리어는 자체 랜딩 없이 외부 사이트로 영구 이동한다 (2026-11-06)
  async redirects() {
    return [
      {
        // 창업 광고 랜딩 주소 변경(2026-11-17): 이미 집행 중인 광고 링크가 끊기지 않도록 옛 주소는 새 주소로 보낸다(쿼리 유지)
        source: "/lp/startup",
        destination: "/consulting/startup2",
        permanent: true,
      },
      {
        source: "/lp/startup-guide",
        destination: "/consulting/startup3",
        permanent: true,
      },
      {
        // 위탁 B안 주소 변경(2026-11-17): 이미 나간 링크·광고가 끊기지 않도록 옛 주소는 새 주소로 보낸다(쿼리 유지)
        source: "/consulting/outsourcing-v2",
        destination: "/consulting/outsourcing2",
        permanent: true,
      },
      {
        // sales-ops2 는 1기(11/21 서울) 내용이 본문에 박혀 있다 — 2기 결제를 연 동안 잘못 결제되지 않게 본 페이지로 보낸다(임시, 쿼리 유지)
        source: "/edu/sales-ops2",
        destination: "/edu/sales-ops",
        permanent: false,
      },
      {
        source: "/consulting/startup/interior",
        destination: "https://www.growinterior.co.kr/",
        permanent: true,
      },
    ];
  },
  images: {
    // 이미지 최적화 전역 해제.
    //
    // 왜: Vercel Image Optimization 변환 한도(5,000)를 소진해 /_next/image 가
    // 402(Payment Required)를 돌려주고 있었다. 헤더·푸터 사이트 로고까지
    // 최적화를 거치는 이미지가 전부 로드되지 않았다. 느리게 뜨는 편이
    // 아예 안 뜨는 것보다 낫다고 보고 전역으로 껐다.
    //
    // 되돌리는 법: 아래 unoptimized 줄만 지우면 된다. <Image> 컴포넌트는
    // 손대지 않았으므로 설정만 되돌리면 최적화가 그대로 복구된다.
    //
    // 되돌리기 전에 확인할 것:
    //  · 한도가 리셋됐는지(보통 월 단위), 또는 플랜을 올렸는지
    //  · public/consultants 의 대용량 원본을 줄였는지 — 최적화가 꺼진 동안은
    //    이 원본이 그대로 전송된다. 2026-09 기준 heo-junyoung.jpg 23.9MB,
    //    kim-seungho.jpg 11.1MB, kim-jaegang.jpg 10.3MB 로, 이 셋만 45MB 다.
    //
    // 참고: 히어로·파트너 로고 마퀴는 이 설정과 별개로 각 <Image> 에
    // unoptimized 를 직접 달아두었다. 여기를 되돌려도 그 둘은 계속 정적 서빙.
    unoptimized: true,
  },
};

export default nextConfig;
