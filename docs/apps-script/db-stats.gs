/**
 * 더그로우 /admin 광고 대시보드용 — 사업별·월별 DB 건수만 돌려주는 읽기 전용 웹앱
 * - 새 Apps Script 프로젝트로 따로 만든다. 문의 접수용 스크립트에는 붙이지 않는다.
 * - 날짜 열만 읽는다. 이름·연락처 열은 읽지도, 내보내지도 않는다.
 * - 프로젝트 설정 > 스크립트 속성에 STATS_TOKEN 을 넣어야 동작한다.
 */
var CRM_ID = '1mKLXo4t3EKIujY1ZJoiJvkzYIItAOVtcZ9smVodeWbI'; // crm 최신
var EDU_ID = '1GIjNV2enecdJJmZfe2pgK2MLDaH_yZnzPZO1Dk0O6IA'; // 그로우 에듀DB
var TZ = 'Asia/Seoul';

// col = 날짜가 들어 있는 열 번호. 진단 등을 추가할 때는 여기에 한 줄만 더한다.
var SOURCES = [
  { biz: 'startup',     file: CRM_ID, tab: '창업상담',           col: 1 },
  { biz: 'outsourcing', file: CRM_ID, tab: '위탁상담2',          col: 1 },
  { biz: 'interior',    file: CRM_ID, tab: '인테리어상담',       col: 1 },
  { biz: 'academy',     file: EDU_ID, tab: '기타',               col: 1 }, // 세미나 결제
  { biz: 'academy',     file: EDU_ID, tab: '정규FC클래스',       col: 1 },
  { biz: 'academy',     file: EDU_ID, tab: '창업클래스',         col: 1 },
  { biz: 'academy',     file: EDU_ID, tab: '그룹비즈니스클래스', col: 2 }
];

function doPost(e) {
  var token = PropertiesService.getScriptProperties().getProperty('STATS_TOKEN');
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  if (!token || body.token !== token) return json_({ ok: false, error: 'unauthorized' });
  return json_(collect_());
}

function collect_() {
  var counts = {}, warnings = [], books = {};
  SOURCES.forEach(function (s) {
    if (!counts[s.biz]) counts[s.biz] = {};
    try {
      var book = books[s.file] || (books[s.file] = SpreadsheetApp.openById(s.file));
      var sheet = book.getSheetByName(s.tab);
      if (!sheet) { warnings.push('탭 없음: ' + s.tab); return; }
      var last = sheet.getLastRow();
      if (last < 2) return;
      sheet.getRange(2, s.col, last - 1, 1).getValues().forEach(function (r) {
        var m = monthOf_(r[0]);
        if (m) counts[s.biz][m] = (counts[s.biz][m] || 0) + 1;
      });
    } catch (err) {
      warnings.push('읽기 실패: ' + s.tab);
    }
  });
  return { ok: true, updatedAt: new Date().toISOString(), counts: counts, warnings: warnings };
}

// 날짜 값, "2026-12-10 13:00", "2026. 7. 2" 같은 글자 모두 "2026-12" 로 바꾼다
function monthOf_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return isNaN(v.getTime()) ? null : Utilities.formatDate(v, TZ, 'yyyy-MM');
  }
  var m = String(v == null ? '' : v).match(/^\s*(20\d\d)\D{1,3}(\d{1,2})(?!\d)/);
  if (!m || +m[2] < 1 || +m[2] > 12) return null;
  return m[1] + '-' + ('0' + m[2]).slice(-2);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 배포 전에 편집기에서 실행해 권한을 허용하고, 실행 로그에서 건수를 확인한다
function testCounts() { Logger.log(JSON.stringify(collect_(), null, 2)); }

// 처음 한 번만 실행: 비밀번호(STATS_TOKEN)를 자동으로 만들어 저장하고 로그에 보여준다
function makeToken() {
  var p = PropertiesService.getScriptProperties();
  var t = p.getProperty('STATS_TOKEN');
  if (!t) { t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('STATS_TOKEN', t); }
  Logger.log(t);
}
