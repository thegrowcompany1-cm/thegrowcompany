"use client";

// ─────────────────────────────────────────────────────────────────────────────
// 결제 페이지 — /checkout?product=<슬러그>
//  · Supabase products 테이블에서 slug 일치 + is_active=true 상품 조회
//  · 좌: 주문 상품 정보 / 주문자 정보 · 우: 주문 요약 / 결제 수단(위젯) / 약관 / 결제하기
//  · 토스페이먼츠 결제위젯 v2 (주문서형): loadTossPayments → widgets(ANONYMOUS)
//    → setAmount → renderPaymentMethods + renderAgreement → requestPayment
//  · "구매조건 확인 및 결제진행 동의"는 위젯 약관(renderAgreement)으로 대체,
//    "개인정보 수집 및 이용 동의"는 자체 체크박스 유지
//  · 승인(2단계)은 successUrl 도착 후 /checkout/success 가 서버 라우트
//    (/api/payments/confirm)로 처리한다. 주문자 정보는 sessionStorage 로 넘긴다.
//  · CSS 클래스 접두사 chk-
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  loadTossPayments,
  ANONYMOUS,
  type TossPaymentsWidgets,
  type WidgetPaymentMethodWidget,
  type WidgetAgreementWidget,
} from "@tosspayments/tosspayments-sdk";
import {
  buildOrderId,
  fetchProductBySlug,
  readCheckoutPrefill,
  saveCheckoutCustomer,
  type CheckoutPrefill,
  type Product,
} from "@/lib/products";
import { EMAIL_RE, formatPhone } from "@/lib/authStyles";
import { SO_ENDED, SO_MAX_QTY, SO_PRODUCT_NORMAL, SO_PRODUCT_STORY, soResolveLanding } from "@/lib/salesOps";

export const CHK_STYLE = `
.chk{min-height:100vh;background:#f6f5f2;color:#161616;font-family:'Pretendard',-apple-system,BlinkMacSystemFont,system-ui,'Apple SD Gothic Neo',sans-serif;letter-spacing:-0.01em;overflow-x:hidden}
.chk *{box-sizing:border-box}
.chk-wrap{max-width:1080px;margin:0 auto;padding:48px 20px 80px}
.chk-title{font-size:26px;font-weight:900;margin:0 0 28px}
.chk-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:20px;align-items:start}
.chk-col{display:flex;flex-direction:column;gap:20px;min-width:0}
.chk-card{background:#fff;border:1px solid #e8e6e1;border-radius:16px;padding:26px 24px;box-shadow:0 4px 16px rgba(0,0,0,.04)}
.chk-card-t{font-size:16px;font-weight:800;margin:0 0 18px}
.chk-prod{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.chk-prod-name{font-size:16px;font-weight:700;margin:0}
.chk-prod-price{font-size:17px;font-weight:900;white-space:nowrap}
.chk-vat{font-size:12px;font-weight:600;color:#8a8a8a;margin-left:4px}
.chk-field{margin-bottom:14px}
.chk-field:last-child{margin-bottom:0}
.chk-label{display:block;font-size:13px;font-weight:700;color:#555;margin-bottom:7px}
.chk-input{width:100%;height:48px;border:1px solid #ddd;border-radius:10px;padding:0 14px;font-size:15px;color:#161616;background:#fff;outline:none;transition:border-color .2s}
.chk-input:focus{border-color:#009519}
.chk-input::placeholder{color:#b5b5b5}
.chk-row{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;color:#555;margin-bottom:12px}
.chk-row b{font-weight:700;color:#161616}
.chk-total{display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid #eee;padding-top:16px;margin-top:4px;font-size:15px;font-weight:800}
.chk-total-amt{font-size:22px;font-weight:900;color:#009519}
.chk-widget-card{background:#fff;border:1px solid #e8e6e1;border-radius:16px;padding:10px 4px;box-shadow:0 4px 16px rgba(0,0,0,.04);overflow:hidden}
.chk-agree{display:flex;flex-direction:column;gap:12px}
.chk-check{display:flex;align-items:flex-start;gap:10px;font-size:13.5px;color:#444;line-height:1.5;cursor:pointer;padding:0 20px 16px}
.chk-check input{flex:0 0 auto;width:18px;height:18px;margin:1px 0 0;accent-color:#009519;cursor:pointer}
.chk-check a{color:#009519;font-weight:700;text-decoration:underline;text-underline-offset:2px}
.chk-pay{width:100%;height:56px;border:none;border-radius:12px;background:#009519;color:#fff;font-size:16px;font-weight:800;cursor:pointer;transition:opacity .2s}
.chk-pay:hover{opacity:.9}
.chk-pay:disabled{opacity:.5;cursor:not-allowed}
.chk-center{min-height:60vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding:40px 20px}
.chk-center-t{font-size:20px;font-weight:800;margin:0}
.chk-center-p{font-size:14px;color:#777;margin:0;line-height:1.6}
.chk-info{width:100%;max-width:420px;background:#fff;border:1px solid #e8e6e1;border-radius:16px;padding:20px 22px;box-shadow:0 4px 16px rgba(0,0,0,.04);text-align:left}
.chk-info-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:13.5px;color:#555;padding:6px 0;border-bottom:1px solid #f2f0eb;word-break:break-all}
.chk-info-row:last-child{border-bottom:none}
.chk-info-row b{flex:0 0 auto;font-weight:700;color:#161616}
.chk-home{display:inline-block;background:#161616;color:#fff;font-size:14px;font-weight:800;padding:14px 32px;border-radius:12px;text-decoration:none;border:none;cursor:pointer}
@media(max-width:820px){.chk-grid{grid-template-columns:1fr}.chk-wrap{padding:32px 16px 64px}.chk-title{font-size:22px}}
`;

const formatKRW = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export default function Checkout() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("product");

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  // 종료된 세미나(sales-ops 상품)는 결제하지 않는다 — lib/salesOps.ts 의 SO_ENDED
  const [seminarEnded, setSeminarEnded] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  // 신청 페이지(/edu/sales-ops 등)에서 미리 받은 정보 — 없으면 null 이고 흐름은 기존과 같다
  const [prefill, setPrefill] = useState<CheckoutPrefill | null>(null);

  const widgetsRef = useRef<TossPaymentsWidgets | null>(null);
  const [widgetsReady, setWidgetsReady] = useState(false);

  // 신청 페이지가 남긴 랜딩 구분값 (sales-ops 상품은 값이 없으면 "sales-ops", 다른 상품은 빈 값)
  const landing = product ? soResolveLanding(product.slug, prefill?.landing) : "";

  // 인원 수 — 세미나 상품만 신청 페이지에서 고른 인원을 쓴다(최대 SO_MAX_QTY). 다른 상품은 항상 1
  const isSeminar = !!product && (product.slug === SO_PRODUCT_NORMAL || product.slug === SO_PRODUCT_STORY);
  const qty = isSeminar ? Math.min(Math.max(1, Math.floor(prefill?.qty ?? 1)), SO_MAX_QTY) : 1;
  const attendees = isSeminar && qty > 1 ? (prefill?.attendees ?? []).slice(0, qty - 1) : [];
  const total = product ? product.price * qty : 0;
  const orderName = product ? (qty > 1 ? `${product.name} (${qty}명)` : product.name) : "";


  useEffect(() => {
    let cancelled = false;
    if (!slug) {
      setLoading(false);
      return;
    }
    if (SO_ENDED && (slug === SO_PRODUCT_NORMAL || slug === SO_PRODUCT_STORY)) {
      setSeminarEnded(true);
      setLoading(false);
      return;
    }
    (async () => {
      const found = await fetchProductBySlug(slug);
      if (cancelled) return;
      setProduct(found);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // 신청 페이지에서 넘어온 이름·연락처가 있으면 채워 둔다 (이미 입력한 값은 덮어쓰지 않는다)
  useEffect(() => {
    if (!product) return;
    const pre = readCheckoutPrefill(product.slug);
    if (!pre) return;
    setPrefill(pre);
    setName((v) => v || pre.name);
    setPhone((v) => v || pre.phone);
  }, [product]);

  // 상품 로드 완료 후 결제위젯 초기화 (비회원 ANONYMOUS)
  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    let paymentMethodWidget: WidgetPaymentMethodWidget | null = null;
    let agreementWidget: WidgetAgreementWidget | null = null;

    (async () => {
      try {
        const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
        if (!clientKey) {
          console.error("NEXT_PUBLIC_TOSS_CLIENT_KEY 가 설정되지 않았습니다.");
          return;
        }
        const tossPayments = await loadTossPayments(clientKey);
        if (cancelled) return;
        const widgets = tossPayments.widgets({ customerKey: ANONYMOUS });
        widgetsRef.current = widgets;
        // 인원 수는 결제 페이지에서 바뀌지 않는다 — 신청 페이지가 남긴 값을 여기서 직접 읽어 금액을 정한다(아래 total 과 같은 계산)
        const pre = readCheckoutPrefill(product.slug);
        const seminar = product.slug === SO_PRODUCT_NORMAL || product.slug === SO_PRODUCT_STORY;
        const q = seminar ? Math.min(Math.max(1, Math.floor(pre?.qty ?? 1)), SO_MAX_QTY) : 1;
        await widgets.setAmount({ currency: "KRW", value: product.price * q });
        if (cancelled) return;
        [paymentMethodWidget, agreementWidget] = await Promise.all([
          widgets.renderPaymentMethods({
            selector: "#chk-payment-methods",
            variantKey: "DEFAULT",
          }),
          widgets.renderAgreement({
            selector: "#chk-agreement",
            variantKey: "AGREEMENT",
          }),
        ]);
        if (cancelled) return;
        setWidgetsReady(true);
      } catch (err) {
        console.error("결제위젯 초기화 실패:", err);
      }
    })();

    return () => {
      cancelled = true;
      setWidgetsReady(false);
      widgetsRef.current = null;
      paymentMethodWidget?.destroy().catch(() => {});
      agreementWidget?.destroy().catch(() => {});
    };
  }, [product]);

  // 메타 픽셀 InitiateCheckout — 상품 로드가 끝나면 상품당 1회 (StrictMode 이중 실행·재렌더 가드)
  const initiatedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!product) return;
    if (initiatedRef.current === product.slug) return;
    initiatedRef.current = product.slug;
    if (typeof window.__tgcFbTrack === "function") {
      // 결제 화면 진입 — 신청 페이지가 남긴 랜딩 구분값이 있으면 함께 보낸다
      const entryLanding = soResolveLanding(product.slug, readCheckoutPrefill(product.slug)?.landing);
      window.__tgcFbTrack("InitiateCheckout", {
        content_name: product.name,
        content_ids: [product.slug],
        value: product.price,
        currency: "KRW",
        ...(entryLanding ? { landing: entryLanding } : {}),
      });
    }
  }, [product]);

  const handlePay = async () => {
    if (!product) return;

    // 이름 — 공백만 입력 방지 + 최소 2자
    const trimmedName = name.trim();
    if (!trimmedName) {
      alert("주문자 이름을 입력해주세요.");
      return;
    }
    if (trimmedName.length < 2) {
      alert("이름을 2자 이상 입력해주세요.");
      return;
    }

    // 연락처 — 숫자만 세어 10~11자리가 아니면 결제 중단
    const phoneDigits = phone.replace(/\D/g, "");
    if (!phoneDigits) {
      alert("연락처를 입력해주세요.");
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      alert("연락처를 정확히 입력해주세요.");
      return;
    }

    // 이메일 — @ 와 점이 들어간 도메인 형식
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      alert("이메일을 입력해주세요.");
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      alert("이메일 형식을 확인해주세요.");
      return;
    }
    if (!agreePrivacy) {
      alert("개인정보 수집 및 이용에 동의해주세요.");
      return;
    }
    const widgets = widgetsRef.current;
    if (!widgets) {
      alert("결제 모듈을 불러오는 중입니다. 잠시 후 다시 시도해주세요.");
      return;
    }
    // GA4 전환 이벤트 — 검증을 모두 통과해 실제 결제창을 띄우는 시점.
    // gtag 가 없으면(측정 ID 미설정·차단 등) 조용히 넘어간다.
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void })
      .gtag;
    if (typeof gtag === "function") {
      gtag("event", "begin_checkout", {
        item_name: product.name,
        value: total,
        currency: "KRW",
        ...(landing ? { landing } : {}),
      });
    }
    // 메타 픽셀 AddPaymentInfo — GA4 begin_checkout 과 같은 시점
    if (typeof window.__tgcFbTrack === "function") {
      window.__tgcFbTrack("AddPaymentInfo", {
        content_name: product.name,
        content_ids: [product.slug],
        value: total,
        currency: "KRW",
        ...(landing ? { landing } : {}),
      });
    }

    // 주문번호에 상품 슬러그를 심어 둔다 — 승인 라우트가 이 값으로 원래 가격을
    // 조회해 금액을 검증한다.
    const orderId = buildOrderId(product.slug, qty);
    // 주문자 정보는 URL 대신 sessionStorage 로 승인 단계까지 넘긴다.
    saveCheckoutCustomer(orderId, {
      name: trimmedName,
      phone: formatPhone(phoneDigits),
      email: trimmedEmail,
      ...(prefill?.center ? { center: prefill.center } : {}),
      ...(prefill?.role ? { role: prefill.role } : {}),
      ...(prefill?.instagram ? { instagram: prefill.instagram } : {}),
      ...(landing ? { landing } : {}),
      ...(qty > 1 ? { qty, attendees } : {}),
    });
    try {
      await widgets.requestPayment({
        orderId,
        orderName,
        customerName: trimmedName,
        customerEmail: trimmedEmail,
        customerMobilePhone: phoneDigits,
        successUrl: `${window.location.origin}/checkout/success`,
        failUrl: `${window.location.origin}/checkout/fail`,
      });
    } catch (err) {
      // 사용자가 결제창을 닫은 경우 등 — 위젯이 표시하는 메시지 외 별도 처리 없음
      const e = err as { code?: string; message?: string };
      if (e?.code !== "USER_CANCEL" && e?.message) {
        alert(e.message);
      }
    }
  };

  if (seminarEnded) {
    return (
      <div className="chk">
        <style dangerouslySetInnerHTML={{ __html: CHK_STYLE }} />
        <div className="chk-center">
          <h1 className="chk-center-t">세미나 신청이 마감되어 결제할 수 없습니다</h1>
          <p className="chk-center-p">
            다음 일정이 정해지면 오픈 알림으로 가장 먼저 안내드립니다.
          </p>
          <Link href="/edu/sales-ops#notify" className="chk-home">
            오픈 알림 받기
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="chk">
        <style dangerouslySetInnerHTML={{ __html: CHK_STYLE }} />
        <div className="chk-center">
          <p className="chk-center-p">상품 정보를 불러오는 중입니다.</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="chk">
        <style dangerouslySetInnerHTML={{ __html: CHK_STYLE }} />
        <div className="chk-center">
          <h1 className="chk-center-t">상품을 찾을 수 없습니다</h1>
          <p className="chk-center-p">
            상품이 존재하지 않거나 현재 판매중이 아닙니다.
            <br />
            링크를 다시 확인해주세요.
          </p>
          <Link href="/" className="chk-home">
            홈으로
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="chk">
      <style dangerouslySetInnerHTML={{ __html: CHK_STYLE }} />
      <div className="chk-wrap">
        <h1 className="chk-title">결제하기</h1>
        <div className="chk-grid">
          {/* 좌측 */}
          <div className="chk-col">
            <section className="chk-card">
              <h2 className="chk-card-t">주문 상품 정보</h2>
              <div className="chk-prod">
                <p className="chk-prod-name">{orderName}</p>
                <p className="chk-prod-price">
                  {formatKRW(total)}
                  <span className="chk-vat">(VAT포함)</span>
                </p>
              </div>
            </section>

            <section className="chk-card">
              <h2 className="chk-card-t">주문자 정보</h2>
              <div className="chk-field">
                <label className="chk-label" htmlFor="chk-name">
                  이름
                </label>
                <input
                  id="chk-name"
                  className="chk-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="이름을 입력해주세요"
                  autoComplete="name"
                />
              </div>
              <div className="chk-field">
                <label className="chk-label" htmlFor="chk-phone">
                  연락처
                </label>
                <input
                  id="chk-phone"
                  className="chk-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={phone}
                  // 숫자만 남기고 010-1234-5678 형식으로 자동 하이픈
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  placeholder="010-0000-0000"
                  autoComplete="tel"
                />
              </div>
              <div className="chk-field">
                <label className="chk-label" htmlFor="chk-email">
                  이메일
                </label>
                <input
                  id="chk-email"
                  className="chk-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  autoComplete="email"
                />
              </div>
              {attendees.length > 0 && (
                <div className="chk-field">
                  <span className="chk-label">함께 참석하는 분 ({attendees.length}명)</span>
                  {attendees.map((a, i) => (
                    <div className="chk-row" key={i}>
                      <span>{a.name}</span>
                      <b>{a.phone}</b>
                    </div>
                  ))}
                </div>
              )}
              {prefill && (prefill.center || prefill.role || prefill.instagram) && (
                <div className="chk-field">
                  <span className="chk-label">신청 정보</span>
                  {prefill.center && (
                    <div className="chk-row">
                      <span>센터명</span>
                      <b>{prefill.center}</b>
                    </div>
                  )}
                  {prefill.role && (
                    <div className="chk-row">
                      <span>역할</span>
                      <b>{prefill.role}</b>
                    </div>
                  )}
                  {prefill.instagram && (
                    <div className="chk-row">
                      <span>인스타그램</span>
                      <b>@{prefill.instagram}</b>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* 우측 */}
          <div className="chk-col">
            <section className="chk-card">
              <h2 className="chk-card-t">주문 요약</h2>
              <div className="chk-row">
                <span>상품가격</span>
                <b>{formatKRW(product.price)}</b>
              </div>
              {qty > 1 && (
                <div className="chk-row">
                  <span>인원</span>
                  <b>× {qty}명</b>
                </div>
              )}
              <div className="chk-total">
                <span>총 주문금액</span>
                <span className="chk-total-amt">{formatKRW(total)}</span>
              </div>
            </section>

            {/* 결제 수단 (토스 위젯) */}
            <section className="chk-widget-card">
              <div id="chk-payment-methods" />
            </section>

            {/* 약관: 위젯 약관(구매조건 동의) + 자체 개인정보 동의 */}
            <section className="chk-widget-card">
              <div id="chk-agreement" />
              <label className="chk-check">
                <input
                  type="checkbox"
                  checked={agreePrivacy}
                  onChange={(e) => setAgreePrivacy(e.target.checked)}
                />
                <span>
                  개인정보 수집 및 이용 동의{" "}
                  <a href="/legal/privacy" target="_blank" rel="noopener noreferrer">
                    자세히 보기
                  </a>
                </span>
              </label>
            </section>

            <button
              type="button"
              className="chk-pay"
              onClick={handlePay}
              disabled={!widgetsReady}
            >
              {widgetsReady ? "결제하기" : "결제 모듈 불러오는 중"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
