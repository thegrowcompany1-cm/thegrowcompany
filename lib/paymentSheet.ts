// ─────────────────────────────────────────────────────────────────────────────
// 결제내역 → 구글시트 기록 (Apps Script 웹앱)
//
//  · 서버 전용. 승인 라우트(app/api/payments/confirm)에서만 import 한다.
//  · URL·토큰은 상담 폼 Apps Script 와 같은 방식으로 코드에 직접 둔다 (환경변수 아님).
//  · 이 모듈의 전송 함수는 절대 예외를 던지지 않는다. 시트 기록이 실패해도
//    결제 승인은 이미 끝났으므로, 고객에게 실패 화면을 보여주면 안 된다.
//    실패 시에는 수동 복구에 필요한 값(orderId · paymentKey · 사유)을 서버 로그로 남긴다.
// ─────────────────────────────────────────────────────────────────────────────

export const PAYMENT_SHEET_URL =
  "https://script.google.com/macros/s/AKfycbxmo4P7VOk4fGsLY6ZOHQL819Eoe7un_KboLj6BHY6JUuxM0dsFWC2UyMdc0YP0EAk/exec";

export const PAYMENT_SHEET_TOKEN = "grow2026pay";

/** 시트 응답을 기다리는 최대 시간 — 결제 완료 화면이 늦어지지 않게 */
const PAYMENT_SHEET_TIMEOUT_MS = 5000;

/** 승인 라우트가 만든 결제 정보 중 시트에 기록하는 값 */
export type PaymentSheetRow = {
  approvedAt: string;
  orderId: string;
  productSlug: string;
  orderName: string;
  amount: number;
  method: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentKey: string;
  receiptUrl: string | null;
  /** 신청 페이지에서 받은 추가 정보 — 없는 상품은 비어 있다 (필드 추가만, 기존 키는 그대로) */
  instagramId?: string;
  center?: string;
  role?: string;
  /** 신청 페이지 구분값 — 해당 없는 상품은 빈 값 */
  landing?: string;
  /** 인원 수 (단체 신청) — 1 이면 1 */
  qty?: number;
  /** 신청자 외 참석자 "이름 010-0000-0000 / 이름 …" — 없으면 빈 값 */
  attendees?: string;
};

/**
 * 결제내역 1건을 시트로 전송한다. 실패·타임아웃이어도 throw 하지 않는다.
 * 반환값은 기록 성공 여부 (호출부에서 승인 응답을 바꾸는 데 쓰지 말 것).
 */
export async function sendPaymentToSheet(p: PaymentSheetRow): Promise<boolean> {
  // Apps Script 가 읽는 키 이름과 정확히 일치시킨다 — 키를 명시해 목록 밖 값이 섞이지 않게
  const body = {
    token: PAYMENT_SHEET_TOKEN,
    approvedAt: p.approvedAt,
    orderId: p.orderId,
    productSlug: p.productSlug,
    orderName: p.orderName,
    amount: p.amount,
    method: p.method,
    customerName: p.customerName,
    customerPhone: p.customerPhone,
    customerEmail: p.customerEmail,
    paymentKey: p.paymentKey,
    receiptUrl: p.receiptUrl,
    // 추가 필드 — Apps Script 가 모르는 키는 무시하므로 기존 시트 기록은 깨지지 않는다
    인스타ID: p.instagramId ?? "",
    센터명: p.center ?? "",
    역할: p.role ?? "",
    랜딩: p.landing ?? "",
    수량: p.qty ?? 1,
    참석자: p.attendees ?? "",
    // 시트 Apps Script 가 수량·참석자 열을 아직 모르면 버려지므로, 비어 있는 센터명 열에도 함께 남긴다
    ...(!p.center && (p.qty ?? 1) > 1 ? { 센터명: `[${p.qty}명] ${p.attendees ?? ""}`.trim() } : {}),
  };

  // 전송 내용 확인용 로그 — 개인정보(이름·연락처·이메일·참석자)는 남기지 않는다. 센터명은 원래 값만(단체 예비 기록은 참석자 정보라 찍지 않는다)
  console.log(
    `결제내역 시트 전송 — orderId=${p.orderId} productSlug=${p.productSlug} amount=${p.amount} 인스타ID=${body.인스타ID || "(없음)"} 센터명=${p.center || "(없음)"} 역할=${body.역할 || "(없음)"} 랜딩=${body.랜딩 || "(없음)"} 수량=${p.qty ?? 1} 참석자=${p.attendees ? "(있음·로그 생략)" : "(없음)"}`,
  );

  const logFail = (reason: string) =>
    console.error(
      `결제내역 시트 기록 실패 — orderId=${p.orderId} paymentKey=${p.paymentKey} amount=${p.amount} 사유=${reason}`,
    );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PAYMENT_SHEET_TIMEOUT_MS);

  try {
    const res = await fetch(PAYMENT_SHEET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });

    const text = await res.text().catch(() => "");

    if (!res.ok) {
      logFail(`HTTP ${res.status} ${text.slice(0, 200)}`);
      return false;
    }

    // Apps Script 는 오류도 200 으로 돌려줄 수 있다 (예: 토큰 불일치) — 본문의 실패 표시도 확인
    try {
      const json = JSON.parse(text) as { ok?: unknown; result?: unknown; error?: unknown };
      if (json.ok === false || json.result === "error" || json.error) {
        logFail(`시트 응답 실패 ${text.slice(0, 200)}`);
        return false;
      }
    } catch {
      // JSON 이 아닌 응답은 HTTP 성공만으로 기록 완료로 본다
    }

    return true;
  } catch (err) {
    const reason =
      err instanceof Error && err.name === "AbortError"
        ? `타임아웃(${PAYMENT_SHEET_TIMEOUT_MS}ms)`
        : err instanceof Error
          ? err.message
          : String(err);
    logFail(reason);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
