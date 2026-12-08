"use client";

// ─────────────────────────────────────────────────────────────────────────────
// 진단 멘토 상세페이지 — 심준보 (AI 업무 자동화 · 시스템 구축) · 이석훈 페이지 구조를 그대로 재사용
//  카피 출처: 심준보 멘토가 보낸 상세페이지 문구(구글 드라이브 「상세페이지 문구_심준보」) — 문구 외 수치·실적은 만들지 않는다
//  구조(다크/화이트 교차): 히어로 → 공감(이런 고민) → 쉽게 말하면(시스템이 맡는 일 / 사람이 하는 일)
//   → 왜 심준보 멘토인가(경력) + 보는 4가지 → 강의·교육 현장 사진(가로 스와이프) → 진행 방식 3단계
//   → 클로징 + 신청(하단 상담폼) → ConsultantCarousel → 추천 카드. 모바일 하단 고정 CTA.
//  · 클래스 접두사 sjb-, 스타일은 SJB_CSS. 글꼴은 사이트 기본 Noto Sans KR.
//  · 상담폼은 다른 멘토와 같은 전송 구조(네이티브 form + 숨김 iframe, source="진단상담", token·action 동일).
//    멘토는 hidden consultant="심준보", 분야 체크박스만 이 페이지용 항목.
//  · 카피 규칙: 물음표는 인용한 대사에서만, 영문 eyebrow 금지, "컨설턴트" 대신 "멘토".
// ─────────────────────────────────────────────────────────────────────────────

import { memo, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ConsultantCarousel from "@/components/ConsultantCarousel";
import { SITE_URL } from "@/lib/site";

// 진단 솔루션 Service 구조화 데이터 — 담당자는 provider.employee(Person)로 중첩
const SERVICE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Service",
  serviceType: "피트니스 센터 AI 업무 자동화·운영 시스템 구축 진단",
  name: "심준보 멘토 시스템 진단",
  url: `${SITE_URL}/consulting/diagnosis/sim-junbo`,
  areaServed: "KR",
  description:
    "대표님 머릿속에서 돌아가던 센터 운영을 시스템이 대신 챙기도록. 심준보 멘토가 문의·회원 연락·직원 업무·매일 반복 업무를 운영 시스템으로 구축해 드립니다.",
  provider: {
    "@type": "Organization",
    name: "더그로우컴퍼니",
    url: SITE_URL,
    employee: {
      "@type": "Person",
      name: "심준보",
      jobTitle: "AI 업무 자동화·시스템 구축 멘토",
    },
  },
};

// 하단 "다른 서비스 둘러보기" 추천 카드 (현재 페이지인 진단 솔루션은 제외)
const RELATED_SERVICES = [
  {
    title: "창업 솔루션",
    desc: "헬스장·필라테스 등 창업 준비를 위한 솔루션",
    href: "/consulting/startup",
    img: "/startup/startup50.png",
  },
  {
    title: "매장 위탁운영",
    desc: "운영이 어려운 매장을 위한 단기 위탁",
    href: "/consulting/outsourcing",
    img: "/wt/wt.png",
  },
  {
    title: "시설 위탁운영",
    desc: "아파트·기업·공공기관 장기 위탁",
    href: "/consulting/community",
    img: "/wt/community.png",
  },
  {
    title: "그로우 에듀",
    desc: "피트니스 실무 교육 프로그램",
    href: "/edu/fc-class",
    img: "/edu/edufc.jpg",
  },
];

function RelatedServiceCard({
  service,
}: {
  service: (typeof RELATED_SERVICES)[number];
}) {
  const [imgError, setImgError] = useState(false);

  const cardCls =
    "group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#009519] hover:shadow-lg";

  return (
    <Link href={service.href} className={cardCls}>
      <div className="relative aspect-square w-full overflow-hidden bg-[#ececec]">
        {!imgError ? (
          <Image
            src={service.img}
            alt={service.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(min-width: 1024px) 25vw, 50vw"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[10px] text-gray-400">
            {service.img}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <h3 className="text-sm font-bold text-[#1a1a1a] group-hover:text-[#009519] sm:text-base">
          {service.title}
        </h3>
        <p className="text-xs leading-snug text-[#777] sm:text-sm">
          {service.desc}
        </p>
      </div>
    </Link>
  );
}

// ─── 진단 상담 폼 HTML (허준영 폼과 동일 구조, 폼 스코프 스크립트) ────────────────
const FORM_HTML = `<div class="consult-form-wrapper">
  <div class="form-header">
    <h2>진단 솔루션 상담 신청(무료)</h2>
  </div>

  <!-- 전송은 네이티브 폼 POST + 숨김 iframe 방식이다. action/method/target 과
       source·token hidden 을 마크업에 직접 둬서, 아래 주입 스크립트가 죽어도
       브라우저가 폼을 그대로 전송한다 (리드 유실 방지 폴백). -->
  <form id="consultForm" class="consult-form"
        action="https://script.google.com/macros/s/AKfycbyTIVLMDS-DQjOZ1fIP9DbzJ2NONxyn6mdjEik1_ZG31XB9TVO0Y5_odvFwO1M0AcJ21Q/exec"
        method="POST" target="diag_iframe_top">
    <div class="form-group">
      <label class="form-label">이름 <span class="required">*</span></label>
      <input type="text" name="name" id="name" required>
    </div>

    <div class="form-group">
      <label class="form-label">연락처를 입력해주세요. <span class="required">*</span></label>
      <div class="phone-inputs">
        <input type="text" name="phone1" id="phone1" maxlength="3" required>
        <span class="phone-dash">-</span>
        <input type="text" name="phone2" id="phone2" maxlength="4" required>
        <span class="phone-dash">-</span>
        <input type="text" name="phone3" id="phone3" maxlength="4" required>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">연락처를 입력해주세요(중복확인). <span class="required">*</span></label>
      <div class="phone-inputs">
        <input type="text" name="phoneConfirm1" id="phoneConfirm1" maxlength="3" required>
        <span class="phone-dash">-</span>
        <input type="text" name="phoneConfirm2" id="phoneConfirm2" maxlength="4" required>
        <span class="phone-dash">-</span>
        <input type="text" name="phoneConfirm3" id="phoneConfirm3" maxlength="4" required>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">업종 <span class="required">*</span></label>
      <div class="checkbox-group">
        <label class="checkbox-label">
          <input type="checkbox" name="industry" value="헬스장" class="industry-checkbox">
          <span class="checkbox-text">헬스장</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="industry" value="PT샵" class="industry-checkbox">
          <span class="checkbox-text">PT샵</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="industry" value="필라테스샵" class="industry-checkbox">
          <span class="checkbox-text">필라테스샵</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="industry" value="골프장" class="industry-checkbox">
          <span class="checkbox-text">골프장</span>
        </label>
        <label class="checkbox-label etc-label">
          <input type="checkbox" name="industry" value="기타" class="industry-checkbox" id="industryEtcCheck">
          <span class="checkbox-text">기타</span>
          <input type="text" name="industryEtc" id="industryEtc" class="etc-input" placeholder="직접입력" disabled>
        </label>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">지역을 알려주세요. <span class="required">*</span></label>
      <input type="text" name="area" id="area" placeholder="예) 서울 마포구, 경기 남부, 부산 서면 인근 등" required>
    </div>

    <div class="form-group">
      <label class="form-label">신청 경로를 알려주세요. <span class="required">*</span></label>
      <div class="checkbox-group">
        <label class="checkbox-label">
          <input type="checkbox" name="route" value="네이버 검색" class="route-checkbox">
          <span class="checkbox-text">네이버 검색</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="route" value="인스타/페이스북 광고" class="route-checkbox">
          <span class="checkbox-text">인스타/페이스북 광고</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="route" value="네이버 블로그" class="route-checkbox">
          <span class="checkbox-text">네이버 블로그</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="route" value="지인 소개 / 아카데미 수강생" class="route-checkbox">
          <span class="checkbox-text">지인 소개 / 아카데미 수강생</span>
        </label>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">시스템에 맡기고 싶은 일을 선택해주세요. (중복 선택 가능합니다) <span class="required">*</span></label>
      <div class="checkbox-group">
        <label class="checkbox-label">
          <input type="checkbox" name="consultField" value="문의·상담 기록 관리" class="consultField-checkbox">
          <span class="checkbox-text">문의·상담 기록 관리</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="consultField" value="만료 회원 연락·재등록 관리" class="consultField-checkbox">
          <span class="checkbox-text">만료 회원 연락·재등록 관리</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="consultField" value="직원 업무 누락 관리" class="consultField-checkbox">
          <span class="checkbox-text">직원 업무 누락 관리</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="consultField" value="매일 반복 업무 자동화" class="consultField-checkbox">
          <span class="checkbox-text">매일 반복 업무 자동화 (매출 정리·플레이스·블로그·리뷰)</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" name="consultField" value="아침 브리핑·운영 화면" class="consultField-checkbox">
          <span class="checkbox-text">매일 아침 브리핑·한눈에 보는 운영 화면</span>
        </label>
      </div>
    </div>

    <!-- 페이지 구분 · 보안 토큰 · 멘토 — 스크립트 상황과 무관하게 항상 전송된다 -->
<input type="hidden" name="source" value="진단상담">
    <input type="hidden" name="token" value="grow2026secure">
    <input type="hidden" name="consultant" value="심준보">

    <!-- 전송용 조립 필드 — 제출 핸들러가 검증 통과 후 값을 넣고 disabled 를 푼다.
         기본이 disabled 인 이유: 스크립트가 죽은 폴백 경로에서 보내지지 않아야
         화면 입력칸(phone1~3 / phoneConfirm1~3 / 체크박스)의 값이 살아남는다.
         (반대로 항상 enabled 이면 폴백에서 빈 industry 가 먼저 전송되어 값을 덮어버린다) -->
    <input type="hidden" name="phone" class="diag-h-phone" value="" disabled>
    <input type="hidden" name="phoneCheck1" class="diag-h-pc1" value="" disabled>
    <input type="hidden" name="phoneCheck2" class="diag-h-pc2" value="" disabled>
    <input type="hidden" name="phoneCheck3" class="diag-h-pc3" value="" disabled>
    <input type="hidden" name="industry" class="diag-h-industry" value="" disabled>
    <input type="hidden" name="route" class="diag-h-route" value="" disabled>
    <input type="hidden" name="consultField" class="diag-h-cfield" value="" disabled>

    <div class="form-submit">
      <button type="submit" id="submitBtn">작성</button>
    </div>
  </form>

  <!-- 전송 대상 iframe. 화면에 전혀 자리를 차지하지 않도록 display:none · 0×0.
       src="about:blank" 은 초기 load 이벤트를 주입 시점에 발생시켜,
       제출 직전에 붙이는 1회용 load 리스너가 오지 않게 한다. -->
  <iframe name="diag_iframe_top" class="diag-iframe" title="진단 상담 신청 전송" src="about:blank"
          style="display:none;width:0;height:0;border:0"></iframe>
</div>

<style>
.consult-form-wrapper {
  max-width: 800px;
  margin: 0 auto;
  background: #fff;
  font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif;
}

.form-header {
  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
  padding: 25px 20px;
  text-align: center;
}

.form-header h2 {
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  margin: 0;
}

.consult-form {
  padding: 40px 50px;
}

.form-group {
  margin-bottom: 30px;
}

.form-label {
  display: block;
  font-size: 14px;
  color: #333;
  margin-bottom: 10px;
  font-weight: 500;
}

.required {
  color: #e53935;
}

.consult-form input[type="text"] {
  width: 100%;
  padding: 12px 15px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  color: #333;
  background: #fff;
  box-sizing: border-box;
  transition: border-color 0.3s;
}

.consult-form input[type="text"]:focus {
  outline: none;
  border-color: #4CAF50;
}

.consult-form input[type="text"]::placeholder {
  color: #999;
}

.phone-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.phone-inputs input {
  width: 100px !important;
  text-align: center;
}

.phone-dash {
  color: #333;
  font-weight: 400;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.checkbox-label input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin-right: 10px;
  cursor: pointer;
  accent-color: #4CAF50;
}

.checkbox-label input[type="radio"] {
  width: 18px;
  height: 18px;
  margin-right: 10px;
  cursor: pointer;
  accent-color: #4CAF50;
}

.checkbox-text {
  font-size: 14px;
  color: #333;
  font-weight: 400;
}

.etc-label {
  flex-wrap: wrap;
  gap: 10px;
}

.etc-input {
  width: 150px !important;
  margin-left: auto;
  padding: 8px 12px !important;
  font-size: 13px !important;
}

.etc-input:disabled {
  background: #f5f5f5;
  cursor: not-allowed;
}

.form-submit {
  text-align: center;
  margin-top: 40px;
}

.form-submit button {
  background: #4CAF50;
  color: #fff;
  border: none;
  padding: 14px 60px;
  border-radius: 25px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.form-submit button:hover {
  background: #45a049;
  box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
}

.form-submit button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .consult-form {
    padding: 30px 20px;
  }

  .phone-inputs input {
    width: 80px !important;
  }

  .etc-input {
    width: 120px !important;
  }

  .form-header h2 {
    font-size: 18px;
  }
}
</style>

<script>
(function(){
  // 전송 URL·token·source 는 모두 마크업의 form[action] / hidden input 으로 옮겼다.
  // 이 스크립트가 한 줄도 실행되지 않아도 및에 발생하는 상황을 막기 위해 마크업에 둔다.

  // 폼 스코프(각 .consult-form-wrapper) 기준으로 동작 — id 하드코딩 없이 초기화.
  // 상단/하단 두 개의 폼이 있어도 각자 정상 동작하며, id 접미사(-bottom)와 무관.
  // DOMContentLoaded 대신 즉시 실행하고, data-sjb-init 로 재실행 시 중복 바인딩을 막는다.
  function initForm(wrapper){
    if (!wrapper || wrapper.getAttribute('data-sjb-init')) return;
    wrapper.setAttribute('data-sjb-init', '1');

    var form = wrapper.querySelector('.consult-form');
    if (!form) return;

    function q(sel){ return wrapper.querySelector(sel); }
    function qa(sel){ return wrapper.querySelectorAll(sel); }
    function val(sel){ var el = q(sel); return el ? el.value : ''; }

    var etcCheckbox = q('.industry-checkbox[value="기타"]');
    var etcInput = q('.etc-input');
    if (etcCheckbox && etcInput){
      etcCheckbox.addEventListener('change', function(){
        etcInput.disabled = !this.checked;
        if (this.checked) etcInput.focus(); else etcInput.value = '';
      });
    }

    var phoneInputs = qa('.phone-inputs input');
    phoneInputs.forEach(function(input, index){
      input.addEventListener('input', function(){
        this.value = this.value.replace(/[^0-9]/g, '');
        if (this.value.length >= this.maxLength && index < phoneInputs.length - 1){
          phoneInputs[index + 1].focus();
        }
      });
    });

    var submitBtn = q('.form-submit button');
    var iframe = wrapper.querySelector('.diag-iframe');

    // 전송용 조립 hidden (기본 disabled — 마크업 주석 참고)
    var hid = {
      phone:        q('.diag-h-phone'),
      phoneCheck1:  q('.diag-h-pc1'),
      phoneCheck2:  q('.diag-h-pc2'),
      phoneCheck3:  q('.diag-h-pc3'),
      industry:     q('.diag-h-industry'),
      route:        q('.diag-h-route'),
      consultField: q('.diag-h-cfield')
    };

    function setHidDisabled(flag){
      for (var k in hid){ if (hid[k]) hid[k].disabled = flag; }
    }

    // industry / route / consultField 는 체크박스와 조립 hidden 의 name 이 같다.
    // 정상 경로에서는 체크박스를 disabled 로 빼서 조립값만 전송되게 한다.
    // (체크박스를 그대로 두면 같은 name 이 여러 번 전송되어 값 형식이 달라진다)
    function setBoxesDisabled(flag){
      var boxes = qa('.industry-checkbox, .route-checkbox, .consultField-checkbox');
      for (var b = 0; b < boxes.length; b++){ boxes[b].disabled = flag; }
    }

    // 전송이 끝나면(성공·실패 무관) 화면을 다시 쓸 수 있는 상태로 되돌린다.
    // form.reset() 은 disabled 를 건드리지 않으므로 여기서 직접 복구해야 한다.
    function restoreForm(){
      setBoxesDisabled(false);
      setHidDisabled(true);
      if (etcInput) etcInput.disabled = !(etcCheckbox && etcCheckbox.checked);
      if (submitBtn){ submitBtn.disabled = false; submitBtn.textContent = '작성'; }
    }

    form.addEventListener('submit', function(e){
      e.preventDefault();

      var done = false;
      var timer = null;
      var onLoad = null;

      try {
        // 번호 일치 — 창업 폼과 같은 칸별 비교.
        // 이어붙여 비교하면 010|1234|5678 과 0101|234|5678 이 같다고 판정되던 문제가 있었다.
        var p1 = val('[name="phone1"]'), p2 = val('[name="phone2"]'), p3 = val('[name="phone3"]');
        var c1 = val('[name="phoneConfirm1"]'), c2 = val('[name="phoneConfirm2"]'), c3 = val('[name="phoneConfirm3"]');
        if (p1 !== c1 || p2 !== c2 || p3 !== c3){ alert('연락처가 일치하지 않습니다. 다시 확인해주세요.'); return; }

        var selectedIndustry = qa('.industry-checkbox:checked');
        if (selectedIndustry.length === 0){ alert('업종을 선택해주세요.'); return; }
        var selectedRoute = qa('.route-checkbox:checked');
        if (selectedRoute.length === 0){ alert('신청 경로를 선택해주세요.'); return; }
        var selectedConsultField = qa('.consultField-checkbox:checked');
        if (selectedConsultField.length === 0){ alert('시스템에 맡기고 싶은 일을 선택해주세요.'); return; }

        var industryValues = Array.prototype.map.call(selectedIndustry, function(cb){ return cb.value; });
        if (etcCheckbox && etcCheckbox.checked && etcInput && etcInput.value.trim()){
          industryValues = industryValues.filter(function(v){ return v !== '기타'; });
          industryValues.push('기타 - ' + etcInput.value.trim());
        }

        // 조립 hidden 채우기 — 값 형식은 기존 fetch 페이로드와 동일하게 유지한다.
        if (hid.phone)        hid.phone.value = p1 + '-' + p2 + '-' + p3;
        if (hid.phoneCheck1)  hid.phoneCheck1.value = c1;
        if (hid.phoneCheck2)  hid.phoneCheck2.value = c2;
        if (hid.phoneCheck3)  hid.phoneCheck3.value = c3;
        if (hid.industry)     hid.industry.value = industryValues.join(', ');
        if (hid.route)        hid.route.value = Array.prototype.map.call(selectedRoute, function(cb){ return cb.value; }).join(', ');
        if (hid.consultField) hid.consultField.value = Array.prototype.map.call(selectedConsultField, function(cb){ return cb.value; }).join(', ');

        setHidDisabled(false);
        setBoxesDisabled(true);

        if (submitBtn){ submitBtn.disabled = true; submitBtn.textContent = '전송중...'; }

        if (!iframe) throw new Error('diag iframe not found');

        // 성공 판정은 iframe 의 load 1회. 응답 본문은 교차 출처라 읽을 수 없으므로
        // "요청이 완료되어 응답 문서가 로드됨" 까지만 확인한다.
        onLoad = function(){
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          iframe.removeEventListener('load', onLoad);

          /* GA4 전환 이벤트 (gtag 미로드 시 조용히 무시) */
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'form_submit', { form_source: '진단상담' });
          }
          /* 메타 픽셀 Lead — 이 페이지에 픽셀이 매핑된 경우에만 전송된다 */
          if (typeof window.__tgcFbTrack === 'function') {
            window.__tgcFbTrack('Lead', { content_name: '진단상담' });
          }
          alert('진단 솔루션 상담 신청이 정상적으로 접수되었습니다.\\n빠른 시일 내에 연락드리겠습니다.');
          form.reset();
          restoreForm();
        };
        iframe.addEventListener('load', onLoad);

        // 15초 안에 load 가 오지 않으면 실패로 보고 버튼을 돌려준다.
        timer = setTimeout(function(){
          if (done) return;
          done = true;
          iframe.removeEventListener('load', onLoad);
          alert('전송 중 오류가 발생했습니다. 다시 시도해주세요.');
          restoreForm();
        }, 15000);

        form.submit();
      } catch (err) {
        // 예외로 전송이 끊긴 경우 — 리스너·타이머를 걷고 버튼을 되돌린다.
        done = true;
        if (timer) clearTimeout(timer);
        if (iframe && onLoad) iframe.removeEventListener('load', onLoad);
        alert('전송 중 오류가 발생했습니다. 다시 시도해주세요.');
        restoreForm();
      }
    });
  }

  var wrappers = document.querySelectorAll('.consult-form-wrapper');
  for (var i = 0; i < wrappers.length; i++){ initForm(wrappers[i]); }
})();
</script>`;

// 하단 상담폼: 상단과 동일하되 마크업의 모든 id 에 -bottom 접미사를 붙여 중복 방지.
const FORM_HTML_BOTTOM = FORM_HTML
  .replace(/id="([\w-]+)"/g, 'id="$1-bottom"')
  // iframe 이름과 form[target] 은 id 가 아니어서 위 치환에 걸리지 않는다.
  // 상단/하단 폼이 서로 다른 iframe 을 쓰도록 따로 바꾼다.
  .replace(/diag_iframe_top/g, "diag_iframe_bottom");

// ─── 심준보 멘토 (AI 업무 자동화 · 시스템 구축) ─────────────────────────────────
// 이미지: 프로필 /consultants/sim-junbo.jpg, 현장 사진 /consultants/sim-junbo/lec-XX.jpg (멘토 제공 사진)

const IMG_PROFILE = "/consultants/sim-junbo.jpg";
const IMG_DIR = "/consultants/sim-junbo";
const IMG_FULL = `${IMG_DIR}/full.jpg`; // 모바일 히어로용 전신 사진

const PAINS = [
  { q: "“그 문의, 누가 받았어요?”", d: "문의가 엑셀, 메모장, 단톡방에 흩어집니다." },
  { q: "“이번 달 만료되는 분, 누가 챙겨요?”", d: "연락할 명단을 매번 사람이 뽑고 나눕니다." },
  { q: "“제가 없으면 센터가 멈춰요.”", d: "쉬는 날에도 휴대폰을 내려놓지 못합니다." },
  { q: "“그거 했어요?”", d: "직원이 일을 했는지 안 했는지, 대표가 하나하나 물어봐야 압니다." },
  { q: "“그 직원 그만두니까 아무도 몰라요.”", d: "일이 사람 머릿속에만 있어서, 퇴사하면 같이 사라집니다." },
];

const SYS_JOBS = ["직원별 오늘 할 일 만들어 주기", "연락할 회원 매일 정리하기", "매일 아침 센터 상황 알려 주기", "누가 언제 무슨 일을 했는지 기록하기"];
const HUMAN_JOBS = ["상담하고 회원과 관계 만들기", "무엇을 권할지 판단하기", "우리 센터의 규칙 정하기"];

const CAREER = [
  "스테이피트니스 대표 (2019년~, 용인 2개 지점 직영)",
  "주식회사 짐에이전트 대표 — 피트니스 센터 리드 마케팅 CRM 서비스 개발 및 운영",
  "센터 자체 운영 시스템(STAY OS) 직접 구축 및 운영",
  "AI 스타트업 PoC 참여",
  "피트니스 센터 대표·직원 대상 AI 실무 자동화 교육 다수 진행",
];

const FOUR = [
  { no: "01", title: "흩어진 기록을 한곳에", body: "회원·상담·매출·업무 기록이 엑셀, 노션, 단톡방에 흩어져 있으면 하나의 운영 화면으로 모읍니다. 찾아다니지 않아도 한눈에 보입니다." },
  { no: "02", title: "매일 반복하는 일은 자동으로", body: "회원관리 프로그램의 회원·매출 숫자 정리, 네이버 플레이스 노출 순위 확인, 블로그 글 발행, 리뷰 답글처럼 매일 하던 일을 자동으로 돌립니다." },
  { no: "03", title: "직원 업무 누락 막기", body: "청소, 회원 연락, SNS 같은 반복 업무를 한 번 등록해 두면 매일 담당 직원의 할 일로 내려갑니다. 직원은 휴대폰에서 체크만 하고, 대표님은 누가 무엇을 안 했는지 한 화면에서 봅니다." },
  { no: "04", title: "매일 아침 오늘 할 일 브리핑", body: "오늘 상담, 아직 답하지 않은 문의, 챙길 회원을 매일 아침 정리해서 보내 드립니다. 대표님이 센터에 없어도 상황을 알 수 있습니다." },
];

const GALLERY = [
  { f: "lec-01.jpg", w: 1100, h: 826, cap: "AI 실무 자동화 강의 현장" },
  { f: "lec-02.jpg", w: 1100, h: 826, cap: "AI 기반 웰니스 솔루션 도입 발표" },
  { f: "lec-04.jpg", w: 1100, h: 660, cap: "피트니스 운영 시스템 강의" },
  { f: "lec-03.jpg", w: 1100, h: 660, cap: "교육 수료 단체 사진" },
  { f: "lec-06.jpg", w: 1100, h: 618, cap: "“회사와 시스템을 이해하는 사람들이 있어야 사업을 운영할 수 있었습니다”" },
  { f: "lec-10.jpg", w: 1000, h: 951, cap: "실습 현장 1:1 코칭" },
  { f: "lec-09.jpg", w: 720, h: 1280, cap: "AI 실무 교육 실습" },
  { f: "lec-08.jpg", w: 1100, h: 1466, cap: "정규과정 2기 성과 공유" },
  { f: "lec-07.jpg", w: 1100, h: 1466, cap: "대표 대상 토크 세션" },
];

const STEPS = [
  { no: "01", title: "시스템 진단", body: "지금 쓰는 프로그램과 엑셀, 매일 반복하는 일을 같이 보고 시스템에 넘길 일을 고릅니다." },
  { no: "02", title: "시스템 구축", body: "우리 센터 규칙에 맞춰 운영 시스템을 세팅하고, 지금 쓰는 회원관리 프로그램과 연결합니다. 첫 자동화가 실제로 돌아가는 것까지 확인합니다." },
  { no: "03", title: "매주 개선", body: "자동화가 잘 돌고 있는지 결과를 같이 보고, 시스템에 넘길 일을 하나씩 늘려 갑니다." },
];

const SJB_CSS = `
.sjb{--bg:#111111;--bg2:#0A0A0A;--card:#161616;--chip:#1E1E1E;--tx:#EEEEEE;--sub:#BDBDBD;--sub2:#9A9A9A;--g:#009519;--gt:#2FBF5F;--line:rgba(255,255,255,.1);background:var(--bg);color:var(--tx);font-family:inherit;font-size:16px;line-height:1.75;word-break:keep-all;overflow-wrap:anywhere}
.sjb *{box-sizing:border-box}
.sjb [id]{scroll-margin-top:104px}
.sjb a:focus-visible,.sjb button:focus-visible{outline:2px solid var(--gt);outline-offset:3px}
.sjb a,.sjb button{touch-action:manipulation}
.sjb-wrap{max-width:1152px;margin:0 auto;padding:0 16px}
@media(min-width:640px){.sjb-wrap{padding:0 24px}}
@media(min-width:1024px){.sjb-wrap{padding:0 32px}}
.sjb-sec{padding:56px 0}
@media(min-width:640px){.sjb-sec{padding:80px 0}}
/* 다크/화이트 교차 — 같은 색 섹션은 한 덩어리로 묶고 구분선 없이 여백(64px)으로만 나눈다 */
.sjb-blk{padding:64px 0}
.sjb-blk .sjb-sec{padding:0}
.sjb-blk .sjb-sec+.sjb-sec{margin-top:64px}
.sjb-light{--tx:#111111;--sub:#333333;--sub2:#666666;--card:#F5F5F5;--chip:#F0F0F0;--gt:#007A14;--line:transparent;background:#FFFFFF;color:#111111}
.sjb-light .sjb-stat span,.sjb-light .sjb-vid-cap,.sjb-light .sjb-left small,.sjb-light .sjb-scene-l{color:#666666}
.sjb-light .sjb-chips li{color:#333333}
.sjb-light .sjb-check:hover{border-color:#CCCCCC}
.sjb-light .sjb-check-ic{border-color:#CCCCCC}
.sjb-light .sjb-check.is-on{border-color:var(--g)}
.sjb-light .sjb-check.is-on .sjb-check-ic{border-color:var(--g)}
.sjb-light .sjb-bad{color:#111111}
.sjb-light .is-fixed .sjb-bad{color:#999999}
.sjb-light .sjb-strike{background-image:linear-gradient(#999999,#999999)}
.sjb-light .sjb-fix-in{background:#EAF6EC}
.sjb-light .sjb-good{color:#0B3D17}
.sjb-light .sjb-note{color:#2E6B3F}
.sjb-light .is-fixed .sjb-sw{background:#2A2A2A;color:#EEEEEE}
.sjb-light .sjb-left{border:0;box-shadow:inset 4px 0 0 var(--g)}
.sjb-eyebrow{margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--gt)}
.sjb-h2{margin:0 0 16px;max-width:22em;font-size:clamp(24px,3.4vw,36px);font-weight:900;line-height:1.35;letter-spacing:-.02em;color:var(--tx)}
.sjb-bt{display:flex;align-items:center;gap:12px;margin:0 0 20px}
.sjb-bt::before{content:"";flex:0 0 4px;height:20px;border-radius:999px;background:var(--g)}
.sjb-bt h2{margin:0;font-size:clamp(22px,3vw,30px);font-weight:900;line-height:1.35;letter-spacing:-.02em}
.sjb-p{margin:0 0 16px;max-width:34em;color:var(--sub)}
.sjb-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px}
@media(min-width:640px){.sjb-card{padding:32px}}
.sjb-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:54px;padding:0 28px;border:0;border-radius:12px;background:var(--g);color:#fff;font:inherit;font-size:19px;font-weight:900;text-decoration:none;cursor:pointer;transition:background-color .2s}
.sjb-cta:hover{background:#007a14}

/* 1. 히어로 — 모바일은 사진을 화면 가득 깔고 아래 60% 를 #111 로 녹인다. 데스크톱은 좌 텍스트 / 우 사진 카드 */
.sjb-hero{position:relative;overflow:hidden;min-height:720px;display:flex;align-items:flex-end}
.sjb-hero-in{width:100%;padding-top:470px;padding-bottom:48px}
.sjb-hero-text{position:relative;z-index:1}
.sjb-hero-photo{position:absolute;inset:0}
.sjb-hero-photo img{object-position:52% 0}
@media(min-width:1024px){.sjb-hero-photo img{object-position:50% 15%}}
.sjb-hero-photo::after{content:"";position:absolute;left:0;right:0;bottom:0;height:60%;background:linear-gradient(to bottom,rgba(17,17,17,0) 0%,rgba(17,17,17,.92) 28%,#111111 52%)}
.sjb-h1{margin:0 0 20px;font-size:clamp(34px,5.6vw,60px);font-weight:900;line-height:1.2;letter-spacing:-.03em}
.sjb-sub{margin:0 0 28px;max-width:28em;font-size:17px;color:var(--sub)}
@media(min-width:1024px){
  .sjb-hero{display:block;min-height:0;padding:72px 0}
  .sjb-hero-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:56px;align-items:center;padding-top:0;padding-bottom:0}
  .sjb-hero-photo{position:relative;inset:auto;order:2;aspect-ratio:4/5;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:var(--card)}
  .sjb-hero-photo::after{display:none}
}

/* 3. 공감 체크 */
.sjb-checks{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:24px 0 0}
@media(min-width:768px){.sjb-checks{grid-template-columns:repeat(2,minmax(0,1fr))}}
.sjb-check{display:flex;align-items:center;gap:14px;width:100%;padding:20px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--tx);font:inherit;font-size:16px;font-weight:600;text-align:left;cursor:pointer;transition:border-color .2s}
.sjb-check:hover{border-color:rgba(255,255,255,.3)}
.sjb-check-ic{flex:0 0 26px;width:26px;height:26px;display:grid;place-items:center;border:2px solid #4a4a4a;border-radius:50%;color:transparent;transition:background-color .2s,border-color .2s}
.sjb-check-ic svg{width:14px;height:14px}
.sjb-check.is-on{border-color:var(--g)}
.sjb-check.is-on .sjb-check-ic{background:var(--g);border-color:var(--g);color:#fff}
.sjb-count{margin:20px 0 0;font-size:16px;font-weight:700;color:var(--gt)}

/* 4. 방치 비용 · 11. 솔직히 */
.sjb-card .sjb-h2{max-width:24em}

/* 5. 뒤집기 */
.sjb-old{margin:0 0 12px;font-size:18px;color:var(--sub2);text-decoration:line-through}
.sjb-em{color:var(--gt)}

/* 6. 권위 */
.sjb-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:28px 0 0;max-width:640px}
.sjb-stat{padding:22px 20px;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.sjb-stat b{display:block;font-size:clamp(26px,3.6vw,36px);font-weight:900;line-height:1.15;color:var(--gt);font-variant-numeric:tabular-nums;white-space:nowrap}
.sjb-stat span{display:block;margin-top:6px;font-size:13px;color:var(--sub)}
.sjb-hist{list-style:none;margin:28px 0 0;padding:0;display:grid;gap:10px;max-width:40em}
.sjb-hist li{position:relative;padding-left:16px;color:var(--tx)}
.sjb-hist li::before{content:"";position:absolute;left:0;top:.8em;width:6px;height:6px;border-radius:50%;background:var(--g)}
.sjb-chips{display:flex;flex-wrap:wrap;gap:8px;margin:28px 0 0;padding:0;list-style:none}
.sjb-chips li{padding:8px 16px;border-radius:999px;background:var(--chip);font-size:14px;font-weight:600;color:var(--tx)}
.sjb-books{display:flex;gap:14px;margin:28px 0 0;padding:0 0 8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
.sjb-books img{flex:0 0 auto;display:block;height:180px;width:auto;border-radius:6px;scroll-snap-align:start;background:var(--chip)}

/* 상담폼 래퍼 — 폼 내부는 다른 멘토 페이지와 같은 원래 초록. 감싸는 상자만 둥글게 */
.sjb-formbox{max-width:840px;margin:0 auto;border-radius:16px;overflow:hidden}
.sjb-formsec{padding:56px 0}
@media(min-width:640px){.sjb-formsec{padding:72px 0}}
.sjb-formsec .sjb-h2{max-width:26em}

/* 7. 교정본 */
.sjb-scenes{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin:32px 0 0}
@media(min-width:900px){.sjb-scenes{grid-template-columns:repeat(3,minmax(0,1fr))}}
.sjb-scene{display:flex;flex-direction:column;padding:24px;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.sjb-scene-l{margin:0 0 14px;font-size:13px;font-weight:700;color:var(--sub2)}
.sjb-scene-l b{margin-right:8px;font-size:15px;font-weight:900;color:var(--gt)}
.sjb-bad{margin:0;font-size:17px;font-weight:700;line-height:1.7;color:var(--tx);transition:color .4s ease}
.sjb-strike{background-image:linear-gradient(#9A9A9A,#9A9A9A);background-repeat:no-repeat;background-position:0 58%;background-size:0% 2px;-webkit-box-decoration-break:clone;box-decoration-break:clone;transition:background-size .4s ease-out}
.is-fixed .sjb-bad{color:var(--sub2)}
.is-fixed .sjb-strike{background-size:100% 2px}
.sjb-fix{max-height:0;margin:0;opacity:0;overflow:hidden;transition:opacity .4s ease .2s,max-height .4s ease .2s,margin .4s ease .2s}
.is-fixed .sjb-fix{max-height:360px;margin:14px 0 0;opacity:1}
.sjb-fix-in{padding:16px;border-radius:12px;background:#0F2416}
.sjb-good{margin:0 0 8px;font-size:18px;font-weight:900;line-height:1.55;color:#FFFFFF}
.sjb-note{margin:0;font-size:14px;line-height:1.65;color:#A7D8B5}
.sjb-sw{margin-top:20px;min-height:48px;padding:0 16px;border:0;border-radius:12px;background:var(--g);color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer;transition:background-color .2s}
.sjb-sw:hover{background:#007a14}
.is-fixed .sjb-sw{background:#2A2A2A;color:var(--tx)}
.is-fixed .sjb-sw:hover{background:#363636}
.sjb-after{margin:16px 0 0;padding:24px;border:1px solid var(--line);border-radius:16px;background:var(--card);font-size:18px;font-weight:700;line-height:1.6}
@media(prefers-reduced-motion:reduce){.sjb-strike,.sjb-fix,.sjb-bad,.sjb-check,.sjb-check-ic,.sjb-sw,.sjb-cta{transition:none}}

/* 8. 영상 */
.sjb-vids{display:flex;gap:16px;margin:28px 0 0;padding:0 0 8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
.sjb-vid{flex:0 0 min(260px,72vw);scroll-snap-align:start}
.sjb-vid-card{position:relative;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:var(--card)}
.sjb-vid-card video{display:block;width:100%;height:100%;object-fit:cover}
.sjb-vid-cap{margin:8px 0 0;font-size:13px;color:var(--sub)}

/* 9. 솔루션 */
.sjb-steps{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:28px 0 16px}
@media(min-width:640px){.sjb-steps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1024px){.sjb-steps{grid-template-columns:repeat(4,minmax(0,1fr))}}
.sjb-step{padding:22px;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.sjb-step-no{display:block;margin:0 0 10px;font-size:13px;font-weight:900;letter-spacing:.08em;color:var(--gt)}
.sjb-step h3{margin:0 0 8px;font-size:18px;font-weight:700}
.sjb-step p{margin:0;font-size:14px;line-height:1.7;color:var(--sub)}
.sjb-left{margin:0;padding:24px;border:1px solid var(--g);border-radius:16px;background:var(--card)}
.sjb-left b{display:block;margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:.08em;color:var(--gt)}
.sjb-left p{margin:0 0 8px;color:var(--tx)}
.sjb-left small{display:block;font-size:13px;color:var(--sub)}

/* 10. 대상 */
.sjb-fits{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:12px;max-width:40em}
.sjb-fits li{display:flex;align-items:flex-start;gap:12px;font-size:17px;font-weight:600}
.sjb-fits svg{flex:0 0 24px;width:24px;height:24px;margin-top:2px;color:var(--gt)}

/* 11. 솔직히 */
.sjb-link{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-weight:700;color:var(--gt);text-decoration:none}
.sjb-link:hover{text-decoration:underline;text-underline-offset:4px}

/* 모바일 고정 CTA */
.sjb-stick{position:fixed;left:0;right:0;bottom:0;z-index:40;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:rgba(17,17,17,.97);border-top:1px solid var(--line);transform:translateY(100%);visibility:hidden;transition:transform .25s ease,visibility 0s linear .25s}
.sjb-stick.is-on{transform:none;visibility:visible;transition-delay:0s}
.sjb-stick .sjb-cta{width:100%}
@media(min-width:1024px){.sjb-stick{display:none}}
@media(prefers-reduced-motion:reduce){.sjb-stick,.sjb-stick.is-on{transition:none}}
.sjb-spacer{height:84px}
@media(min-width:1024px){.sjb-spacer{display:none}}

/* ── 공통 확장 (이석훈 페이지에서 가져옴) ── */
.sjb-name{margin:0 0 6px;font-size:clamp(20px,2.6vw,26px);font-weight:900;line-height:1.4;color:var(--tx)}
.sjb-org{margin:0 0 22px;font-size:15px;color:var(--sub)}
.sjb-hero .sjb-h1{margin-bottom:18px}
.sjb-em{font-style:normal;color:var(--gt)}
.sjb-light .sjb-em{color:var(--gt)}
.sjb-xs{list-style:none;margin:24px 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
@media(min-width:768px){.sjb-xs{grid-template-columns:repeat(2,minmax(0,1fr))}}
.sjb-x{display:flex;align-items:center;gap:14px;padding:20px;border-radius:16px;background:var(--card);font-size:16px;font-weight:600;color:var(--tx)}
.sjb-x svg{flex:0 0 22px;width:22px;height:22px;color:#999999}
.sjb-close{margin:24px 0 0;max-width:34em;font-size:17px;font-weight:700;line-height:1.6;color:var(--tx)}
.sjb-lines{margin:0;padding:0;list-style:none;display:grid;gap:6px}
.sjb-lines li{font-size:clamp(17px,2.2vw,20px);line-height:1.7;color:var(--sub)}
.sjb-lines li:last-child{color:var(--tx);font-weight:700}
.sjb-two{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;align-items:center}
@media(min-width:900px){.sjb-two{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px}}
.sjb-fig{margin:0}
.sjb-fig img{display:block;width:100%;height:auto;border-radius:16px;background:var(--chip)}
.sjb-fig figcaption{margin:10px 0 0;font-size:13px;line-height:1.6;color:var(--sub2)}
.sjb-light .sjb-fits li{font-weight:600}
.sjb-four{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
@media(min-width:640px){.sjb-four{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1024px){.sjb-four{grid-template-columns:repeat(4,minmax(0,1fr))}}
.sjb-shot{margin:28px auto 0;max-width:760px}
.sjb-shot img{display:block;width:100%;height:auto;border-radius:20px;box-shadow:0 16px 40px rgba(0,0,0,.5)}
.sjb-chip6{list-style:none;margin:24px auto 0;padding:0;max-width:760px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sjb-chip6 li{padding:12px 14px;border-radius:999px;background:var(--chip);font-size:14px;font-weight:600;text-align:center;color:var(--tx)}
.sjb-shotcap{margin:14px auto 0;max-width:760px;font-size:13px;line-height:1.6;color:var(--sub2);text-align:center}
.sjb-flow{list-style:none;margin:24px 0 20px;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
@media(min-width:768px){.sjb-flow{grid-template-columns:repeat(3,minmax(0,1fr));gap:28px}}
.sjb-flow li{position:relative;padding:22px;border-radius:16px;background:var(--card);font-size:18px;font-weight:700}
.sjb-flow li b{display:block;margin:0 0 6px;font-size:13px;font-weight:900;letter-spacing:.08em;color:var(--gt)}
@media(min-width:768px){.sjb-flow li+li::before{content:"";position:absolute;left:-20px;top:50%;width:12px;height:12px;border-top:2px solid var(--gt);border-right:2px solid var(--gt);transform:translateY(-50%) rotate(45deg)}}
@media(max-width:767px){.sjb-flow li+li::before{content:"";position:absolute;left:50%;top:-8px;width:10px;height:10px;border-bottom:2px solid var(--gt);border-right:2px solid var(--gt);transform:translateX(-50%) rotate(45deg);background:transparent}}
.sjb-voices{display:flex;gap:16px;margin:28px 0 0;padding:0 0 8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;list-style:none}
.sjb-voice{flex:0 0 min(340px,82vw);scroll-snap-align:start;display:flex;flex-direction:column;margin:0;border-radius:16px;background:var(--card);overflow:hidden}
.sjb-voice-lb{margin:0;padding:12px 20px;background:var(--g);font-size:14px;font-weight:900;color:#FFFFFF}
.sjb-voice blockquote{margin:0;padding:20px 20px 8px;font-size:16px;line-height:1.75;color:var(--tx)}
.sjb-voice blockquote::before{content:"\\201C";display:block;margin:0 0 4px;font-size:34px;font-weight:900;line-height:1;color:var(--gt)}
.sjb-voice cite{display:block;padding:0 20px 20px;font-size:14px;font-style:normal;color:var(--sub2)}
.sjb-disc{margin:14px 0 0;font-size:13px;line-height:1.6;color:var(--sub2)}
.sjb-ctasec .sjb-h2{max-width:26em}
/* ── 심준보 페이지 전용 ── */
.sjb-pains{list-style:none;margin:24px 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
@media(min-width:768px){.sjb-pains{grid-template-columns:repeat(2,minmax(0,1fr))}}
.sjb-pain{padding:20px 22px;border-radius:16px;background:var(--card)}
.sjb-pain b{display:block;margin:0 0 6px;font-size:17px;font-weight:900;line-height:1.5;color:var(--tx)}
.sjb-pain span{display:block;font-size:15px;line-height:1.65;color:var(--sub)}
.sjb-split{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:28px 0 0}
@media(min-width:768px){.sjb-split{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}}
.sjb-col{padding:24px;border-radius:16px;background:var(--chip)}
.sjb-col.is-sys{background:#0F2416;border:1px solid rgba(47,191,95,.35)}
.sjb-col h3{margin:0 0 14px;font-size:18px;font-weight:900;color:var(--tx)}
.sjb-col.is-sys h3{color:var(--gt)}
.sjb-col ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.sjb-col li{position:relative;padding-left:18px;font-size:16px;line-height:1.6;color:var(--tx)}
.sjb-col li::before{content:"";position:absolute;left:0;top:.62em;width:8px;height:8px;border-radius:50%;background:var(--sub2)}
.sjb-col.is-sys li::before{background:var(--gt)}
.sjb-gal{display:flex;gap:14px;margin:28px 0 0;padding:0 0 10px;list-style:none;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
.sjb-gal li{flex:0 0 auto;scroll-snap-align:start;margin:0}
.sjb-gal img{display:block;height:300px;width:auto;border-radius:14px;background:var(--chip)}
@media(min-width:768px){.sjb-gal img{height:380px}}
.sjb-gal figcaption{margin:10px 0 0;max-width:min(520px,80vw);font-size:13px;line-height:1.55;color:var(--sub2)}
.sjb-hint{margin:6px 0 0;font-size:13px;color:var(--sub2)}
.sjb-steps{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:28px 0 0}
@media(min-width:900px){.sjb-steps{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;

const smoothTo = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
};

const CheckSvg = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const XSvg = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

// 하단 상담폼 — 페이지와 분리해 memo 로 감싼다. 폼 영역이 다시 그려지면 주입한 폼 스크립트의 바인딩이 풀려
// 필수 선택·번호 확인 없이 전송되므로, 부모 상태(고정 CTA 등)가 바뀌어도 여기는 다시 렌더하지 않는다.
// 마크업 객체도 상수로 둔다(객체가 새로 만들어지면 React 가 innerHTML 을 다시 쓴다).
const BOTTOM_FORM_MARKUP = { __html: FORM_HTML_BOTTOM };

// 컨테이너 내부 <script> 재생성 + 중복 id dedupe 공통 처리
function injectContainer(container: HTMLDivElement) {
  const seen = new Set<string>();
  container.querySelectorAll<HTMLElement>("[id]").forEach((el) => {
    if (!seen.has(el.id)) {
      seen.add(el.id);
      return;
    }
    let n = 2;
    while (document.getElementById(`${el.id}-${n}`)) n++;
    el.id = `${el.id}-${n}`;
  });

  const injected: HTMLScriptElement[] = [];
  container.querySelectorAll("script").forEach((oldScript) => {
    const newScript = document.createElement("script");
    Array.from(oldScript.attributes).forEach((attr) => {
      newScript.setAttribute(attr.name, attr.value);
    });
    newScript.textContent = oldScript.textContent;
    document.body.appendChild(newScript);
    injected.push(newScript);
  });
  return injected;
}

const BottomConsultForm = memo(function BottomConsultForm() {
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const container = ref.current;
    if (!container) return;
    const injected = injectContainer(container);
    return () => injected.forEach((s) => s.remove());
  }, [mounted]);

  return mounted ? (
    <div ref={ref} suppressHydrationWarning dangerouslySetInnerHTML={BOTTOM_FORM_MARKUP} />
  ) : (
    <div ref={ref} suppressHydrationWarning />
  );
});

export default function SimJunboDiagnosisPage() {
  const [photoErr, setPhotoErr] = useState(false);
  const [stickOn, setStickOn] = useState(false);

  // 모바일 고정 CTA — 히어로와 하단 신청 영역이 보이는 동안은 숨긴다
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Set<string>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) visible.add(e.target.id);
        else visible.delete(e.target.id);
      });
      setStickOn(visible.size === 0);
    });
    ["sjb-hero", "apply"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const CTA_LABEL = "우리 센터 시스템 진단 받기 →";

  return (
    <div className="sjb overflow-x-hidden">
      <style dangerouslySetInnerHTML={{ __html: SJB_CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SERVICE_SCHEMA) }} />

      {/* 1. 히어로 (다크) */}
      <section className="sjb-hero" id="sjb-hero">
        <div className="sjb-wrap sjb-hero-in">
          <div className="sjb-hero-text">
            <p className="sjb-eyebrow">AI 업무 자동화 · 시스템 구축 멘토</p>
            <p className="sjb-name">심준보 멘토</p>
            <p className="sjb-org">스테이피트니스 대표 · 주식회사 짐에이전트 대표</p>
            <h1 className="sjb-h1">
              대표님 머릿속에서 돌아가던 센터 운영,
              <br />
              <em className="sjb-em">시스템이 대신 챙깁니다</em>
            </h1>
            <p className="sjb-sub">
              직접 운영하는 센터에 운영 시스템을 만들어 3년째 대표가 매일 출근하지 않아도 돌아가게 만든 방식 그대로, 대표님 센터에 맞춰 구축해
              드립니다.
            </p>
            <button type="button" className="sjb-cta" onClick={() => smoothTo("sjb-form-bottom-wrap")}>
              {CTA_LABEL}
            </button>
          </div>
          <div className="sjb-hero-photo">
            {!photoErr && (
              // 1024px 미만은 전신 사진(얼굴·상반신이 글자 위에 오도록), 이상은 프로필 사진. 노출 위치는 SJB_CSS
              <picture>
                <source media="(max-width: 1023px)" srcSet={IMG_FULL} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG_PROFILE} alt="심준보 멘토" onError={() => setPhotoErr(true)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              </picture>
            )}
          </div>
        </div>
      </section>

      {/* 2. 공감 — 이런 고민이 있다면 (화이트) */}
      <div className="sjb-blk sjb-light">
        <section className="sjb-sec">
          <div className="sjb-wrap">
            <div className="sjb-bt">
              <h2>센터에서 이런 말이 자주 나온다면</h2>
            </div>
            <ul className="sjb-pains">
              {PAINS.map((p) => (
                <li className="sjb-pain" key={p.q}>
                  <b>{p.q}</b>
                  <span>{p.d}</span>
                </li>
              ))}
            </ul>
            <p className="sjb-close">
              직원이 부족해서도, 대표님이 부족해서도 아닙니다. 일이 사람 머릿속에만 있고, 그걸 받쳐 줄 시스템이 없어서입니다.
            </p>
          </div>
        </section>
      </div>

      {/* 3. 쉽게 말하면 (다크) */}
      <div className="sjb-blk">
        <section className="sjb-sec">
          <div className="sjb-wrap">
            <div className="sjb-card">
              <h2 className="sjb-h2">
                일 잘하는 매니저에게 인수인계하듯, <em className="sjb-em">센터의 규칙을 시스템에</em> 넘깁니다
              </h2>
              <p className="sjb-p" style={{ marginBottom: 0 }}>
                “문의가 오면 이렇게, 만료가 다가오면 이렇게” 하는 우리 센터의 규칙을 사람 대신 시스템에 넘겨 두는 일입니다. 한 번 넘겨 두면 쉬는 날에도,
                밤에도 그대로 돌아갑니다.
              </p>
              <div className="sjb-split">
                <div className="sjb-col is-sys">
                  <h3>시스템이 맡는 일</h3>
                  <ul>
                    {SYS_JOBS.map((j) => (
                      <li key={j}>{j}</li>
                    ))}
                  </ul>
                </div>
                <div className="sjb-col">
                  <h3>사람이 하는 일</h3>
                  <ul>
                    {HUMAN_JOBS.map((j) => (
                      <li key={j}>{j}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 4. 왜 심준보 멘토인가 + 5. 보는 4가지 (화이트) */}
      <div className="sjb-blk sjb-light">
        <section className="sjb-sec">
          <div className="sjb-wrap">
            <div className="sjb-two">
              <div>
                <div className="sjb-bt">
                  <h2>센터를 직접 운영하면서, 시스템도 직접 만든 사람</h2>
                </div>
                <ul className="sjb-fits">
                  {CAREER.map((c) => (
                    <li key={c}>
                      <CheckSvg />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <figure className="sjb-fig">
                <Image src={`${IMG_DIR}/lec-05.jpg`} alt="심준보 멘토의 피트니스 운영 시스템 강의 현장" width={1100} height={660} sizes="(min-width: 900px) 540px, 100vw" />
                <figcaption>“왜 시스템을 만들게 되었나” — 피트니스 운영 시스템 강의</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="sjb-sec">
          <div className="sjb-wrap">
            <div className="sjb-bt">
              <h2>
                심준보 멘토가 보는 <em className="sjb-em">4가지</em>
              </h2>
            </div>
            <div className="sjb-four">
              {FOUR.map((f) => (
                <div className="sjb-step" key={f.no}>
                  <span className="sjb-step-no">{f.no}</span>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </div>
              ))}
            </div>
            <p className="sjb-close">“그거 했어요?”를 묻지 않아도 되는 센터가 목표입니다.</p>
          </div>
        </section>
      </div>

      {/* 6. 강의·교육 현장 (다크) */}
      <div className="sjb-blk">
        <section className="sjb-sec">
          <div className="sjb-wrap">
            <h2 className="sjb-h2">
              대표·직원과 함께 <em className="sjb-em">현장에서 직접</em> 만들어 왔습니다
            </h2>
            <p className="sjb-p" style={{ marginBottom: 0 }}>
              피트니스 센터 대표와 직원을 대상으로 한 AI 실무 자동화 강의와 교육 현장입니다.
            </p>
            <p className="sjb-hint">옆으로 넘겨 보세요 →</p>
            <ul className="sjb-gal" aria-label="심준보 멘토 강의·교육 현장 사진">
              {GALLERY.map((g) => (
                <li key={g.f}>
                  <figure style={{ margin: 0 }}>
                    <Image src={`${IMG_DIR}/${g.f}`} alt={g.cap} width={g.w} height={g.h} sizes="520px" />
                    <figcaption>{g.cap}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* 7. 진행 방식 (화이트) */}
      <div className="sjb-blk sjb-light">
        <section className="sjb-sec">
          <div className="sjb-wrap">
            <div className="sjb-bt">
              <h2>
                진단부터 구축, <em className="sjb-em">매주 개선</em>까지
              </h2>
            </div>
            <div className="sjb-steps">
              {STEPS.map((s) => (
                <div className="sjb-step" key={s.no}>
                  <span className="sjb-step-no">{s.no}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 8. 클로징 + 폼 (다크) */}
      <div className="sjb-blk">
        <section className="sjb-sec sjb-ctasec" id="apply">
          <div className="sjb-wrap">
            <div className="sjb-card">
              <h2 className="sjb-h2">
                대표님이 챙기던 일을 <em className="sjb-em">시스템이 먼저 챙기는</em> 센터, 같이 만들어 보시죠
              </h2>
              <p className="sjb-p" style={{ marginBottom: 0 }}>
                지금 쓰는 프로그램과 매일 반복하는 일부터 같이 보겠습니다.
              </p>
            </div>
            <div className="sjb-formbox" id="sjb-form-bottom-wrap" style={{ marginTop: 24 }}>
              <BottomConsultForm />
            </div>
          </div>
        </section>
      </div>

      {/* 다른 멘토 확인 → 추천 서비스 */}
      <ConsultantCarousel currentSlug="sim-junbo" />

      <section className="w-full bg-[#f8f9fa]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <h2 className="mb-8 text-center text-xl font-extrabold text-[#1a1a1a] sm:mb-12 sm:text-2xl">이런 서비스도 있어요</h2>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {RELATED_SERVICES.map((s) => (
              <RelatedServiceCard key={s.href} service={s} />
            ))}
          </div>
        </div>
      </section>

      {/* 모바일 고정 CTA 가 푸터를 가리지 않도록 */}
      <div className="sjb-spacer" aria-hidden="true" />
      <div className={`sjb-stick${stickOn ? " is-on" : ""}`} aria-hidden={!stickOn} data-sticky-cta>
        <button type="button" className="sjb-cta" tabIndex={stickOn ? 0 : -1} onClick={() => smoothTo("sjb-form-bottom-wrap")}>
          {CTA_LABEL}
        </button>
      </div>
    </div>
  );
}
