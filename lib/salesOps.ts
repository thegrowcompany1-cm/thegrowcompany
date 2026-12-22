// ─────────────────────────────────────────────────────────────────────────────
// 피트니스 성장 마스터키 세미나 (/edu/sales-ops) — 회차마다 바뀌는 값은 이 파일만 수정한다.
//
// 확정 전인 값은 "미정" 이다. 값만 바꾸면 화면 표기(원·명 포맷)는 아래 함수가 처리한다.
// 구조는 lib/gxClass.ts 와 같다. 결제는 Supabase products 의 슬러그(아래 SO_PRODUCT_*)로 진행한다.
// ─────────────────────────────────────────────────────────────────────────────

export type Pending = "미정";
export const SO_PENDING: Pending = "미정";

/* ▼▼ 회차마다 이 상수만 수정 ▼▼ */
/** 일자 — 확정 */
export const SO_DATE = "2027.01.23(토)"; // 2기 (1기: 2026.11.21 서울 당산)
/** 시간 — 확정 */
export const SO_TIME = "13:00~17:00";
/** 장소 — 신청 포스터(public/edu/sales-ops/poster.jpg)에 기재된 내용 */
export const SO_PLACE: string | Pending = "부산 연제구 월드컵대로 190 (회의실닷컴 2층)";
/** 정원 — 화면에는 표시하지 않는다(2026-10-27 희소성 이유로 제거). 서버의 매진 판정(lib/seminarSeats.ts)에만 쓴다 */
export const SO_CAPACITY: number | Pending = 100;
/** 정상가 (원) — products 의 sales-ops 가격과 같아야 한다 (서버가 DB 가격으로 금액을 검증한다) */
export const SO_PRICE_NORMAL = 165000;
/** 스토리 인증가 (원) — products 의 sales-ops-story 가격과 같아야 한다 */
export const SO_PRICE_STORY = 55000;
/** 스토리 인증가의 이전 가격 (원) — 유니크짐 주관 부산 특별 할인 전 금액. 화면 표기(취소선·할인율)에만 쓴다. 결제 금액과 무관 */
export const SO_PRICE_STORY_WAS = 99000;
/** 주관사 — 유니크짐. 로고는 public/edu/sales-ops/unique-gym-logo.png (550×510) */
export const SO_HOST_NAME = "유니크짐";
export const SO_HOST_LOGO = "/edu/sales-ops/unique-gym-logo.png";
/** 신청 마감 시각 — 세미나 시작 시각(2027-01-23 13:00 KST). 하단 바의 카운트다운 기준 */
export const SO_DEADLINE_ISO = "2027-01-23T13:00:00+09:00";
export const SO_DEADLINE_MS = Date.parse(SO_DEADLINE_ISO);
/** 잔여석 집계 시작 시각(KST) — 상품을 연 날. 이전 거래는 세지 않는다 */
export const SO_SALES_FROM = "2026-12-07T00:00:00"; // 2기 판매 시작일 — 1기 판매분은 세지 않는다
/** 한 번에 결제할 수 있는 최대 인원 (단체 신청) — 금액 = 단가 × 인원 */
export const SO_MAX_QTY = 20;
/* ▲▲ 여기까지 ▲▲ */

/**
 * 1기 세미나 종료 (2026-11-21 개최 후).
 *  true 면 /edu/sales-ops·sales-ops2·sales-ops3 는 결제 카드·카운트다운·하단 결제 바 대신
 *  "다음 일정 오픈 알림"(components/edu/SalesOpsClosed.tsx → /api/edu-notify)을 받고,
 *  /checkout 은 sales-ops 상품 결제를 막는다. 다음 기수를 열 때 false 로 되돌리고 날짜 상수를 새로 채운다.
 */
export const SO_ENDED = false; // 2기 결제 오픈 (2026-12-07)

/** 신청 폼의 역할 선택값 중 대표·원장 — components/edu/SalesOpsPay.tsx 의 ROLES 와 같은 문자열이어야 한다 */
export const SO_ROLE_OWNER = "대표 · 원장";

/** 결제 상품 슬러그 — Supabase products 테이블의 slug(is_active=true)와 일치해야 결제창이 뜬다 */
export const SO_PRODUCT_NORMAL = "sales-ops";
export const SO_PRODUCT_STORY = "sales-ops-story";

/** 랜딩 구분값 — 어느 신청 페이지에서 결제까지 왔는지 (시트 "랜딩" 열, GA4·메타 이벤트의 landing) */
export const SO_LANDING_V1 = "sales-ops";
export const SO_LANDING_V2 = "sales-ops2";
export const SO_LANDING_V3 = "sales-ops3";
/** 사이트 전체 포스터 모달(components/SeminarPosterModal.tsx)을 거쳐 신청 페이지에 온 경우 */
export const SO_LANDING_POPUP = "popup-sales-ops";

/**
 * 결제 상품 슬러그와 (있다면) 신청 페이지가 남긴 랜딩 값으로 최종 랜딩을 정한다.
 *  · 신청 페이지가 값을 남겼으면 그 값 (영문 소문자·숫자·'-', 30자 이내만 인정)
 *  · 없으면 sales-ops 상품은 "sales-ops", 다른 상품은 빈 값
 */
export function soResolveLanding(productSlug: string, landing?: string | null): string {
  const clean = (landing ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
  if (clean) return clean;
  return productSlug === SO_PRODUCT_NORMAL || productSlug === SO_PRODUCT_STORY ? SO_LANDING_V1 : "";
}

/** 인증가 조건 미충족 시 안내하는 차액 (원) */
export const SO_PRICE_DIFF = SO_PRICE_NORMAL - SO_PRICE_STORY;

/** 인증가 할인율(%) — 취소선으로 보이는 이전 가격(SO_PRICE_STORY_WAS) 대비, 소수점 버림 */
export const SO_STORY_DISCOUNT_PCT = Math.floor(((SO_PRICE_STORY_WAS - SO_PRICE_STORY) / SO_PRICE_STORY_WAS) * 100);

export const soIsPending = (v: unknown): v is Pending => v === SO_PENDING;

/** 일자·시간 — "2026.11.21(토) 13:00~17:00" */
export const SO_SCHEDULE = `${SO_DATE} ${SO_TIME}`;

/** 209000 → "209,000원" */
export function soFormatPrice(v: number | Pending): string {
  return soIsPending(v) ? SO_PENDING : `${v.toLocaleString("ko-KR")}원`;
}

/** 30 → "30명" */
export function soFormatCapacity(v: number | Pending): string {
  return soIsPending(v) ? SO_PENDING : `${v}명`;
}
