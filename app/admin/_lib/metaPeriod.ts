// 메타 광고 대시보드 기간 계산 — 순수 함수(서버·테스트 공용). 모든 날짜는 KST "YYYY-MM-DD" 문자열.
// 주는 월요일 시작. "이번 주/이번 달"은 오늘까지 지난 일수만큼만 이전 기간과 비교한다(같은 요일 수·같은 일수).

export type PeriodKey = "thisweek" | "lastweek" | "thismonth" | "lastmonth" | "custom";

export type MetaPeriod = {
  key: PeriodKey;
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  /** 비교 대상 이름 — 전주 / 전월 / 직전 기간 */
  prevLabel: string;
  days: number;
};

const DAY = 86_400_000;
const RE = /^\d{4}-\d{2}-\d{2}$/;

const toMs = (d: string) => {
  const [y, m, dd] = d.split("-").map(Number);
  return Date.UTC(y, m - 1, dd);
};
const fromMs = (t: number) => new Date(t).toISOString().slice(0, 10);

export const addDays = (d: string, n: number) => fromMs(toMs(d) + n * DAY);
export const diffDays = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY);
export const isValidDay = (d: string | undefined | null): d is string => {
  if (!d || !RE.test(d)) return false;
  return fromMs(toMs(d)) === d;
};
/** 그 날이 속한 주의 월요일 */
export const mondayOf = (d: string) => {
  const dow = new Date(toMs(d)).getUTCDay(); // 일0 월1 … 토6
  return addDays(d, -((dow + 6) % 7));
};
export const monthFirst = (d: string) => d.slice(0, 7) + "-01";
const monthLast = (d: string) => {
  const t = new Date(toMs(monthFirst(d)));
  return fromMs(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0));
};
export const prevMonthFirst = (d: string) => {
  const t = new Date(toMs(monthFirst(d)));
  return fromMs(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 1));
};
export const addMonths = (first: string, n: number) => {
  const t = new Date(toMs(first));
  return fromMs(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + n, 1));
};

export function resolveMetaPeriod(
  range: string | undefined,
  from: string | undefined,
  to: string | undefined,
  today: string,
): MetaPeriod {
  const mk = (
    key: PeriodKey,
    f: string,
    t: string,
    pf: string,
    pt: string,
    prevLabel: string,
  ): MetaPeriod => ({ key, from: f, to: t, prevFrom: pf, prevTo: pt, prevLabel, days: diffDays(f, t) + 1 });

  if (range === "custom" && isValidDay(from) && isValidDay(to) && from <= to) {
    const t = to > today ? today : to;
    let f = from;
    if (diffDays(f, t) > 365) f = addDays(t, -365);
    if (f <= t) {
      const len = diffDays(f, t) + 1;
      return mk("custom", f, t, addDays(f, -len), addDays(f, -1), "직전 기간");
    }
  }
  if (range === "lastweek") {
    const f = addDays(mondayOf(today), -7);
    return mk("lastweek", f, addDays(f, 6), addDays(f, -7), addDays(f, -1), "전주");
  }
  if (range === "thismonth") {
    const f = monthFirst(today);
    const pf = prevMonthFirst(today);
    const elapsed = diffDays(f, today);
    const pl = monthLast(pf);
    const pt = addDays(pf, elapsed) > pl ? pl : addDays(pf, elapsed);
    return mk("thismonth", f, today, pf, pt, "전월");
  }
  if (range === "lastmonth") {
    const pf = prevMonthFirst(today);
    const ppf = prevMonthFirst(pf);
    return mk("lastmonth", pf, monthLast(pf), ppf, monthLast(ppf), "전월");
  }
  // 기본: 이번 주
  const f = mondayOf(today);
  const pf = addDays(f, -7);
  return mk("thisweek", f, today, pf, addDays(pf, diffDays(f, today)), "전주");
}

/** 추이 차트 구간(최근 12개) — 주는 월요일 시작, 월은 1일 시작 */
export type Bucket = { key: string; from: string; to: string; label: string };
export function trendBuckets(mode: "week" | "month", today: string): Bucket[] {
  const out: Bucket[] = [];
  if (mode === "week") {
    const cur = mondayOf(today);
    for (let i = 11; i >= 0; i--) {
      const f = addDays(cur, -7 * i);
      out.push({ key: f, from: f, to: addDays(f, 6), label: `${Number(f.slice(5, 7))}/${Number(f.slice(8, 10))}` });
    }
  } else {
    const cur = monthFirst(today);
    for (let i = 11; i >= 0; i--) {
      const f = addMonths(cur, -i);
      out.push({ key: f, from: f, to: monthLast(f), label: `${Number(f.slice(5, 7))}월` });
    }
  }
  return out;
}
