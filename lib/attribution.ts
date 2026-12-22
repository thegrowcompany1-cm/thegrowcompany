// ─────────────────────────────────────────────────────────────────────────────
// 유입 경로(Attribution) 수집·보존 — 브라우저 전용 로직 + 서버가 같이 쓰는 상수
//
//  · 최초 유입(First Touch): 방문자당 한 번만 저장하고 90일 안에는 덮어쓰지 않는다. 90일이 지나면 새로 시작한다.
//  · 마지막 유효 유입(Last Touch): UTM · 광고 클릭 식별자 · 외부 리퍼러가 있는 방문일 때만 갱신한다. 30일 보존.
//    직접 재방문(주소 입력·즐겨찾기), 사이트 내부 이동, 결제·로그인 복귀는 덮어쓰지 않는다.
//  · 저장은 localStorage 한 키(tgc:at:v1). 쿠키를 쓰지 않는다. 저장소를 못 쓰면 조용히 아무것도 하지 않는다.
//  · 이름·연락처 등 개인정보는 읽지도 저장하지도 않는다. 리퍼러는 출처와 경로까지만(검색어가 든 쿼리스트링 제외).
//  · 채널 분류 규칙과 UTM 작성 규칙은 docs/utm-rules.md 에 있다. 규칙을 바꾸면 그 문서도 같이 고친다.
// ─────────────────────────────────────────────────────────────────────────────

export const CHANNELS = [
  "paid_meta", // 메타(인스타·페이스북) 광고
  "paid_naver", // 네이버 파워링크
  "paid_google", // 구글 광고
  "organic_naver",
  "organic_google",
  "organic_other", // 다음·빙 등 기타 검색
  "naver_blog", // 네이버 블로그
  "social", // 인스타·페이스북·유튜브 등 광고 아닌 SNS
  "kakao",
  "ai", // ChatGPT·Perplexity 등 AI 검색
  "referral", // 그 밖의 외부 사이트·UTM 만 있는 유입
  "direct",
] as const;
export type Channel = (typeof CHANNELS)[number];
export const CHANNEL_SET: ReadonlySet<string> = new Set(CHANNELS);

export const CLICK_ID_TYPES = ["gclid", "fbclid", "napm", "ttclid"] as const;
export type ClickIdType = (typeof CLICK_ID_TYPES)[number];

export const FIRST_TOUCH_DAYS = 90;
export const LAST_TOUCH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type Touch = {
  /** 이 유입이 일어난 시각 (epoch ms) */
  at: number;
  ch: Channel;
  src: string;
  med: string;
  cmp: string;
  cnt: string;
  trm: string;
  /** 광고 클릭 식별자 종류와 값 (없으면 빈 문자열) */
  cidType: ClickIdType | "";
  cid: string;
  /** 리퍼러: 출처 사이트 + 경로 (쿼리 제외) */
  ref: string;
  /** 이 유입으로 처음 들어온 페이지 경로 (쿼리 제외) */
  lp: string;
};

export type Attribution = {
  visitorId: string;
  /** 자체 방문 추적의 세션 ID (없으면 빈 문자열) */
  sessionId: string;
  first: Touch;
  last: Touch;
};

type Stored = { v: 1; first: Touch; last: Touch | null };

const KEY = "tgc:at:v1";
const LS_VISITOR = "tgc:vt:visitor"; // VisitTracker 와 같은 키 — 같은 방문자 ID 를 쓴다
const LS_SESSION = "tgc:vt:session";

const AI_RE = /chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai|wrtn/i;
const META_SRC_RE = /facebook|^fb$|instagram|^ig$|meta/i;
const PAID_MEDIUM_RE = /paid|cpc|ppc|cpm|ads?$|^ads?|social_paid|paid_social|powerlink|display/;
/** 유입으로 치지 않는 외부 호스트 — 결제·로그인 뒤 돌아오는 경로가 마지막 유입을 덮어쓰지 않게 한다 */
const NON_TOUCH_HOST_RE = /(^|\.)(tosspayments\.com|toss\.im|toss\.me|accounts\.google\.com|kauth\.kakao\.com|accounts\.kakao\.com|nid\.naver\.com|appleid\.apple\.com|supabase\.co)$/;

const clip = (s: string | null | undefined, n: number) => (s ?? "").trim().slice(0, n);

function hostOf(referrer: string, ownHost: string): string {
  try {
    const h = referrer ? new URL(referrer).hostname.toLowerCase() : "";
    return h && h !== ownHost.toLowerCase() ? h : "";
  } catch {
    return "";
  }
}

/** 리퍼러는 출처와 경로까지만 남긴다 */
export function stripReferrer(referrer: string): string {
  try {
    const u = new URL(referrer);
    return `${u.origin}${u.pathname}`.slice(0, 300);
  } catch {
    return "";
  }
}

export function clickIdOf(p: URLSearchParams): { type: ClickIdType | ""; value: string } {
  const g = p.get("gclid") || p.get("gbraid") || p.get("wbraid");
  if (g) return { type: "gclid", value: clip(g, 200) };
  const f = p.get("fbclid");
  if (f) return { type: "fbclid", value: clip(f, 200) };
  const n = p.get("NaPm");
  if (n) return { type: "napm", value: clip(n, 200) };
  const t = p.get("ttclid");
  if (t) return { type: "ttclid", value: clip(t, 200) };
  return { type: "", value: "" };
}

/** UTM · 클릭 식별자 · 리퍼러로 채널을 정한다. 우선순위는 위에서 아래로 */
export function classifyChannel(p: URLSearchParams, referrer: string, ownHost: string): Channel {
  const s = (p.get("utm_source") ?? "").toLowerCase();
  const m = (p.get("utm_medium") ?? "").toLowerCase();
  const host = hostOf(referrer, ownHost);
  const paid = PAID_MEDIUM_RE.test(m);
  const cid = clickIdOf(p).type;

  if (AI_RE.test(s) || AI_RE.test(host)) return "ai";
  // 네이버 파워링크: 광고 URL 파라미터(NaPm·n_media)이거나, UTM 이 naver + 유료 매체
  if (cid === "napm" || p.get("n_media") || (/naver/.test(s) && paid)) return "paid_naver";
  if (cid === "gclid" || (/google/.test(s) && paid)) return "paid_google";
  // 메타: fbclid 는 광고 클릭에만 붙는다. 단 UTM 매체가 social·organic 으로 명시돼 있으면 광고로 세지 않는다
  const organicMedium = /^(social|organic|referral|bio|profile)/.test(m);
  if (cid === "fbclid" ? !organicMedium || paid : META_SRC_RE.test(s) && (paid || (!m && !host))) return "paid_meta";
  if (/kakao/.test(s) || /(^|\.)kakao\.com$/.test(host) || /(^|\.)kakaocorp\.com$/.test(host)) return "kakao";
  if (/blog/.test(s) && /naver/.test(s)) return "naver_blog";
  if (/(^|\.)blog\.naver\.com$/.test(host) || /(^|\.)m\.blog\.naver\.com$/.test(host)) return "naver_blog";
  if (/(^|\.)google\.[a-z.]+$/.test(host) && !/mail|docs|drive/.test(host)) return "organic_google";
  if (/(^|\.)naver\.com$/.test(host)) return "organic_naver";
  if (/(^|\.)(daum\.net|bing\.com|duckduckgo\.com|yahoo\.com|zum\.com)$/.test(host)) return "organic_other";
  if (META_SRC_RE.test(s) || /(^|\.)(instagram\.com|facebook\.com|fb\.com|threads\.net|youtube\.com|youtu\.be|t\.co|x\.com|twitter\.com)$/.test(host)) return "social";
  if (s || host) return "referral";
  return "direct";
}

/** 마지막 유입을 갱신할 만한 방문인가 — UTM · 클릭 식별자 · 외부 리퍼러 중 하나라도 있어야 한다 */
export function isCampaignTouch(p: URLSearchParams, referrer: string, ownHost: string): boolean {
  if (clickIdOf(p).type || p.get("n_media")) return true;
  if (["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].some((k) => (p.get(k) ?? "").trim())) return true;
  const host = hostOf(referrer, ownHost);
  return !!host && !NON_TOUCH_HOST_RE.test(host);
}

export function buildTouch(p: URLSearchParams, referrer: string, ownHost: string, pathname: string, now: number): Touch {
  const cid = clickIdOf(p);
  return {
    at: now,
    ch: classifyChannel(p, referrer, ownHost),
    src: clip((p.get("utm_source") ?? "").toLowerCase(), 100),
    med: clip((p.get("utm_medium") ?? "").toLowerCase(), 100),
    cmp: clip(p.get("utm_campaign"), 150),
    cnt: clip(p.get("utm_content"), 150),
    trm: clip(p.get("utm_term"), 150),
    cidType: cid.type,
    cid: cid.value,
    ref: stripReferrer(referrer),
    lp: clip(pathname.split(/[?#]/)[0] || "/", 300),
  };
}

// ── 저장소 ────────────────────────────────────────────────────────────────

function readStored(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Stored;
    if (s && s.v === 1 && s.first && typeof s.first.at === "number") return s;
  } catch {
    /* 새로 시작 */
  }
  return null;
}

function writeStored(s: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 무시 */
  }
}

/**
 * 페이지 문서가 열릴 때 한 번 호출한다. 최초·마지막 유입을 규칙대로 갱신해 저장하고, 이번 방문의 Touch 를 돌려준다.
 * (사이트 안에서 라우트만 바뀌는 이동에서는 호출하지 않는다 — 그때의 document.referrer 는 낡은 값이다)
 */
export function captureAttribution(): Touch | null {
  if (typeof window === "undefined") return null;
  try {
    const now = Date.now();
    const ownHost = location.hostname;
    const params = new URLSearchParams(location.search);
    const here = buildTouch(params, document.referrer, ownHost, location.pathname, now);
    const campaign = isCampaignTouch(params, document.referrer, ownHost);

    let st = readStored();
    if (st && now - st.first.at > FIRST_TOUCH_DAYS * DAY_MS) st = null; // 90일 지나면 새로 시작
    if (st && st.last && now - st.last.at > LAST_TOUCH_DAYS * DAY_MS) st = { ...st, last: null }; // 30일 지난 마지막 유입은 버린다

    if (!st) {
      st = { v: 1, first: here, last: campaign ? here : null }; // 최초 유입은 직접 방문이어도 기록한다
    } else if (campaign) {
      st = { ...st, last: here }; // first 는 그대로
    }
    writeStored(st);
    return here;
  } catch {
    return null;
  }
}

function visitorIdOf(): string {
  try {
    return localStorage.getItem(LS_VISITOR) ?? "";
  } catch {
    return "";
  }
}

function sessionIdOf(): string {
  try {
    const s = JSON.parse(localStorage.getItem(LS_SESSION) ?? "null") as { id?: string } | null;
    return s?.id ?? "";
  } catch {
    return "";
  }
}

/**
 * 상담 신청 시점에 부른다. 최초·마지막 유입을 돌려준다.
 * 유효한 마지막 유입(30일 안)이 없으면 이번 방문을 직접 유입으로 본다. 저장된 것이 없으면(저장소 불가 등) null.
 */
export function getAttribution(): Attribution | null {
  if (typeof window === "undefined") return null;
  try {
    const now = Date.now();
    const st = readStored();
    const params = new URLSearchParams(location.search);
    const here = buildTouch(params, document.referrer, location.hostname, location.pathname, now);
    if (!st) {
      return { visitorId: visitorIdOf(), sessionId: sessionIdOf(), first: here, last: here };
    }
    const lastOk = st.last && now - st.last.at <= LAST_TOUCH_DAYS * DAY_MS;
    const firstOk = now - st.first.at <= FIRST_TOUCH_DAYS * DAY_MS;
    const direct: Touch = { ...here, ch: "direct", src: "", med: "", cmp: "", cnt: "", trm: "", cidType: "", cid: "", ref: "" };
    return {
      visitorId: visitorIdOf(),
      sessionId: sessionIdOf(),
      first: firstOk ? st.first : here,
      last: lastOk && st.last ? st.last : direct,
    };
  } catch {
    return null;
  }
}
