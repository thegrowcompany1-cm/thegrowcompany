-- ============================================================================
-- 상담 신청(leads) + 유입 경로(attribution_sessions) — 아직 실행하지 않음
--
-- 이 저장소는 Supabase CLI 마이그레이션을 돌리지 않습니다. 실행은 Supabase 대시보드 →
-- SQL Editor 에서 직접 하세요. (다른 마이그레이션과 같은 방식)
-- 기존 테이블·함수(visits, track_visit_* 등)는 건드리지 않는다. 이 파일은 새 테이블 2개와 함수 1개만 만든다.
--
-- 용도
--   leads                 상담 신청 한 건 = 한 줄. 이름·연락처와 함께 "최초 유입(first_*)"과
--                         "마지막 유효 유입(last_*)"을 자동으로 저장한다. 계약 상태·금액 칸은 매출 연동용.
--   attribution_sessions  방문 세션마다 한 줄. 그 세션이 어떤 채널로 시작했는지 (관리자 "유입·상담"의 채널별 방문 수).
--
-- 보안
--   · 두 테이블 모두 RLS 를 켜고 정책을 하나도 만들지 않는다 → anon/authenticated 는 읽기·쓰기 모두 불가.
--   · leads 쓰기는 /api/leads 가 service role(SUPABASE_SERVICE_ROLE_KEY)로만 한다. 읽기·수정은 관리자 화면이 같은 키로만 한다.
--     (edu_notify 와 같은 방식. 이름·연락처가 들어 있으므로 테이블 권한도 anon/authenticated 에서 회수해 이중으로 막는다.)
--   · attribution_sessions 에는 개인정보가 없다. 기록은 security definer 함수(track_attribution_session)로만 하며
--     /api/track 이 anon 키로 부른다 (visits 와 같은 방식). 테이블 직접 접근은 막혀 있다.
--
-- 되돌리기 (맨 아래 "ROLLBACK" 참고) — 이 파일이 만든 것만 지운다.
-- ============================================================================

-- ── leads ──────────────────────────────────────────────────────────────────
create table if not exists public.leads (
  id               uuid primary key default gen_random_uuid(),
  lead_id          text not null unique
                   check (lead_id ~ '^[A-Za-z0-9_-]{8,64}$'),   -- 브라우저가 제출 시점에 만든 ID. 같은 신청의 중복 저장을 막는다
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  form_source      text not null,                -- 예: 위탁상담2, 창업지원상담_아임웹
  page_path        text,                         -- 신청한 페이지 경로 (쿼리 제외)

  name             text not null,
  phone            text not null,                -- 숫자만 (예: 01012345678)
  email            text,
  extra            jsonb not null default '{}'::jsonb,   -- 폼마다 다른 선택 항목(업종·지역 등). 자유 입력은 길이를 잘라 넣는다

  visitor_id       text,                         -- 방문 추적과 같은 익명 방문자 ID
  session_id       text,

  -- 최초 유입 (First Touch) — 방문자당 한 번, 90일 보존
  first_channel    text check (first_channel in ('paid_meta','paid_naver','paid_google','organic_naver','organic_google','organic_other','naver_blog','social','kakao','ai','referral','direct')),
  first_source     text,
  first_medium     text,
  first_campaign   text,
  first_content    text,
  first_term       text,
  first_click_id_type text check (first_click_id_type in ('gclid','fbclid','napm','ttclid')),
  first_click_id   text,
  first_referrer   text,                         -- 출처 사이트 + 경로 (쿼리 제외)
  first_landing    text,
  first_touch_at   timestamptz,

  -- 마지막 유효 유입 (Last Touch) — UTM·광고 클릭 식별자·외부 리퍼러가 있던 마지막 방문, 30일 보존. 없으면 direct
  last_channel     text check (last_channel in ('paid_meta','paid_naver','paid_google','organic_naver','organic_google','organic_other','naver_blog','social','kakao','ai','referral','direct')),
  last_source      text,
  last_medium      text,
  last_campaign    text,
  last_content     text,
  last_term        text,
  last_click_id_type text check (last_click_id_type in ('gclid','fbclid','napm','ttclid')),
  last_click_id    text,
  last_referrer    text,
  last_landing     text,
  last_touch_at    timestamptz,

  -- 영업·매출 (관리자 화면에서 입력)
  status           text not null default 'new'
                   check (status in ('new','contacted','consulted','contracted','lost')),
  contract_amount  bigint check (contract_amount is null or contract_amount >= 0),
  contracted_at    timestamptz,
  memo             text
);

comment on table public.leads is '상담 신청 + 최초/마지막 유입 경로. 쓰기·읽기 모두 service role 전용(RLS 켜짐, 정책 없음). 이름·연락처 포함.';

create index if not exists leads_created_idx       on public.leads (created_at desc);
create index if not exists leads_last_channel_idx  on public.leads (last_channel, created_at desc);
create index if not exists leads_first_channel_idx on public.leads (first_channel, created_at desc);
create index if not exists leads_last_campaign_idx on public.leads (last_campaign, created_at desc);
create index if not exists leads_phone_idx         on public.leads (phone);
create index if not exists leads_status_idx        on public.leads (status, created_at desc);

create or replace function public.leads_touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at before update on public.leads
  for each row execute function public.leads_touch_updated_at();

alter table public.leads enable row level security;
revoke all on table public.leads from anon, authenticated;

-- ── attribution_sessions ───────────────────────────────────────────────────
create table if not exists public.attribution_sessions (
  session_id      text primary key,              -- 방문 추적의 세션 ID (30분 무활동 시 갱신)
  visitor_id      text not null,
  created_at      timestamptz not null default now(),
  channel         text not null default 'direct'
                  check (channel in ('paid_meta','paid_naver','paid_google','organic_naver','organic_google','organic_other','naver_blog','social','kakao','ai','referral','direct')),
  utm_source      text,
  utm_medium      text,
  utm_campaign    text,
  utm_content     text,
  utm_term        text,
  click_id_type   text check (click_id_type in ('gclid','fbclid','napm','ttclid')),   -- 종류만. 클릭 ID 값은 저장하지 않는다
  referrer        text,                          -- 출처 사이트 + 경로 (쿼리 제외)
  landing_path    text
);

comment on table public.attribution_sessions is '세션별 시작 채널. 개인정보 없음. 기록은 track_attribution_session() 으로만.';

create index if not exists attribution_sessions_created_idx on public.attribution_sessions (created_at desc);
create index if not exists attribution_sessions_channel_idx on public.attribution_sessions (channel, created_at desc);
create index if not exists attribution_sessions_campaign_idx on public.attribution_sessions (utm_campaign, created_at desc);

alter table public.attribution_sessions enable row level security;
revoke all on table public.attribution_sessions from anon, authenticated;

create or replace function public.track_attribution_session(
  p_session text, p_visitor text, p_channel text,
  p_utm_source text, p_utm_medium text, p_utm_campaign text, p_utm_content text, p_utm_term text,
  p_click_id_type text, p_referrer text, p_landing text
) returns void
language sql security definer set search_path = public as $$
  insert into public.attribution_sessions
    (session_id, visitor_id, channel, utm_source, utm_medium, utm_campaign, utm_content, utm_term,
     click_id_type, referrer, landing_path)
  values
    (left(p_session, 64), left(p_visitor, 64),
     case when p_channel in ('paid_meta','paid_naver','paid_google','organic_naver','organic_google','organic_other','naver_blog','social','kakao','ai','referral','direct') then p_channel else 'direct' end,
     left(p_utm_source, 100), left(p_utm_medium, 100), left(p_utm_campaign, 150), left(p_utm_content, 150), left(p_utm_term, 150),
     case when p_click_id_type in ('gclid','fbclid','napm','ttclid') then p_click_id_type else null end,
     left(p_referrer, 300), left(p_landing, 300))
  on conflict (session_id) do nothing;
$$;

revoke all on function public.track_attribution_session(text, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.track_attribution_session(text, text, text, text, text, text, text, text, text, text, text) to anon, authenticated, service_role;

-- 오래된 세션 정리(선택): 1년 지난 행 삭제 예시
--   delete from public.attribution_sessions where created_at < now() - interval '365 days';

-- ============================================================================
-- ROLLBACK — 이 파일이 만든 것만 지운다. leads 에는 실제 신청이 쌓일 수 있으니 지우기 전에 반드시 백업(export)할 것.
--   drop function if exists public.track_attribution_session(text, text, text, text, text, text, text, text, text, text, text);
--   drop table    if exists public.attribution_sessions;
--   drop trigger  if exists leads_set_updated_at on public.leads;
--   drop function if exists public.leads_touch_updated_at();
--   drop table    if exists public.leads;
-- ============================================================================
