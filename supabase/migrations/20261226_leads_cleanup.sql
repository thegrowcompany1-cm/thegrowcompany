-- ============================================================================
-- leads 정리 — 아직 실행하지 않음 (실행은 사용자가 Supabase SQL Editor 에서 직접)
--
-- 배경: 상담 신청의 DB 저장을 껐다(/api/leads 는 검증만 한다). 고객 DB 는 구글 시트가 원본이다.
--       그동안 leads 에 쌓인 행에는 이름·연락처가 들어 있으므로, 시트와 대조해 빠진 게 없는지 확인한 뒤 지운다.
--
-- 순서: 1) 확인용 조회 → 2) 시트와 대조 → 3) 아래 삭제문 중 하나만 주석을 풀어 실행
-- 이 파일이 건드리는 것은 leads 뿐이다. attribution_sessions · track_attribution_session 은 그대로 둔다(개인정보 없음).
-- ============================================================================

-- 1) 확인용 조회 (읽기 전용)
select count(*) as 전체, min(created_at) as 처음, max(created_at) as 마지막 from public.leads;
select form_source, count(*) as 건수 from public.leads group by form_source order by 건수 desc;
-- 대조할 목록 (이름·연락처 포함 — 화면 공유 주의)
-- select created_at, form_source, page_path, name, phone from public.leads where form_source <> '__test__' order by created_at;

-- 2-a) 테스트 행만 삭제
-- delete from public.leads where form_source = '__test__';

-- 2-b) 대조가 끝났으면 행 전체 삭제 (테이블은 남긴다)
-- delete from public.leads;

-- 2-c) 테이블까지 완전히 제거 (되돌릴 수 없음 — 20261225_lead_attribution.sql 로 빈 테이블은 다시 만들 수 있다)
-- drop trigger  if exists leads_set_updated_at on public.leads;
-- drop function if exists public.leads_touch_updated_at();
-- drop table    if exists public.leads;
