// 주차별·월간 표와 요약 카드용 계산 — 순수 함수(서버·테스트 어디서든). 데이터는 metaApi 의 캠페인 시계열을 받는다.

import { addMetrics, emptyMetrics, type Metrics } from "./metaApi";
import { addDays, addMonths, mondayOf, monthFirst, prevMonthFirst } from "./metaPeriod";

export type SeriesIn = { key: string; name: string; date: string; m: Metrics };

/** 표 한 칸 — [광고비, 노출, 링크클릭, 리드, 구매] (화면으로 넘기는 용도라 숫자 배열) */
export type Cell = [number, number, number, number, number];
export const toCell = (m: Metrics): Cell => [m.spend, m.impressions, m.linkClicks, m.leads, m.purchases];

export type SheetRow = { key: string; name: string; cells: Cell[] };
export type Week = { label: string; range: string; from: string; to: string };
export type SummaryCard = { name: string; cur: number; delta: number; pct: number | null } | null;

export type Sheets = {
  month: string; // YYYY-MM
  monthLabel: string; // 2026년 12월
  prevMonth: string | null;
  nextMonth: string | null;
  weeks: Week[];
  weekly: SheetRow[];
  monthLabels: string[];
  monthly: SheetRow[];
  top: SummaryCard;
  up: SummaryCard;
  down: SummaryCard;
  compareNote: string;
};

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
const monthEnd = (first: string) => addDays(addMonths(first, 1), -1);
const hasActivity = (m: Metrics) => m.spend > 0 || m.impressions > 0;
const sum = (list: Metrics[]) => list.reduce(addMetrics, emptyMetrics());

export function buildSheets(args: { month: string; today: string; daily: SeriesIn[]; monthly: SeriesIn[] }): Sheets {
  const { today, daily, monthly } = args;
  const thisFirst = monthFirst(today);
  const thisMonth = thisFirst.slice(0, 7);
  // 선택한 달: 형식이 틀리거나 미래면 이번 달
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(args.month) && args.month <= thisMonth ? args.month : thisMonth;
  const first = `${month}-01`;
  const last = monthEnd(first);

  // 주차 — 월요일 시작, 월 경계에서 자른다
  const weeks: Week[] = [];
  for (let s = first; s <= last; ) {
    const e = Math.min(Date.parse(addDays(mondayOf(s), 6)), Date.parse(last));
    const to = new Date(e).toISOString().slice(0, 10);
    weeks.push({ label: `${weeks.length + 1}주차`, range: `${md(s)}~${md(to)}`, from: s, to });
    s = addDays(to, 1);
  }

  // 캠페인별 일 단위 맵
  const names = new Map<string, string>();
  const byDay = new Map<string, Map<string, Metrics>>();
  for (const r of daily) {
    names.set(r.key, r.name);
    const dm = byDay.get(r.key) ?? new Map<string, Metrics>();
    dm.set(r.date, addMetrics(dm.get(r.date) ?? emptyMetrics(), r.m));
    byDay.set(r.key, dm);
  }
  const rangeSum = (key: string, from: string, to: string): Metrics => {
    const dm = byDay.get(key);
    if (!dm) return emptyMetrics();
    const out: Metrics[] = [];
    for (const [d, m] of dm) if (d >= from && d <= to) out.push(m);
    return sum(out);
  };

  // 주차별 표
  const weekly: SheetRow[] = [];
  for (const key of byDay.keys()) {
    const ms = weeks.map((w) => rangeSum(key, w.from, w.to));
    if (!ms.some(hasActivity)) continue;
    weekly.push({ key, name: names.get(key) ?? key, cells: ms.map(toCell) });
  }
  const total = (r: SheetRow) => r.cells.reduce((a, c) => a + c[0], 0);
  weekly.sort((a, b) => total(b) - total(a));

  // 월간 표 (최근 6개월)
  const months = Array.from({ length: 6 }, (_, i) => addMonths(thisFirst, i - 5));
  const monthLabels = months.map((f, i) => {
    const m = Number(f.slice(5, 7));
    return i === 0 || m === 1 ? `${f.slice(2, 4)}.${m}월` : `${m}월`;
  });
  const monthMap = new Map<string, Map<string, Metrics>>();
  for (const r of monthly) {
    names.set(r.key, names.get(r.key) ?? r.name);
    const mm = monthMap.get(r.key) ?? new Map<string, Metrics>();
    const ym = r.date.slice(0, 7);
    mm.set(ym, addMetrics(mm.get(ym) ?? emptyMetrics(), r.m));
    monthMap.set(r.key, mm);
  }
  const monthlyRows: SheetRow[] = [];
  for (const [key, mm] of monthMap) {
    const ms = months.map((f) => mm.get(f.slice(0, 7)) ?? emptyMetrics());
    if (!ms.some(hasActivity)) continue;
    monthlyRows.push({ key, name: names.get(key) ?? key, cells: ms.map(toCell) });
  }
  monthlyRows.sort((a, b) => total(b) - total(a));

  // 요약 카드 — 항상 "이번 달" 기준. 전월은 같은 일수(1일~오늘 일자)만 비교한다.
  const dayNo = Number(today.slice(8, 10));
  const pFirst = prevMonthFirst(today);
  const pLast = monthEnd(pFirst);
  const pTo = addDays(pFirst, dayNo - 1) < pLast ? addDays(pFirst, dayNo - 1) : pLast;
  const rows = [...byDay.keys()].map((key) => ({
    key,
    cur: rangeSum(key, thisFirst, today).spend,
    prev: rangeSum(key, pFirst, pTo).spend,
  }));
  const topRow = [...rows].sort((a, b) => b.cur - a.cur)[0];
  const deltas = rows.map((r) => ({ ...r, delta: r.cur - r.prev }));
  const upRow = [...deltas].sort((a, b) => b.delta - a.delta)[0];
  const downRow = [...deltas].sort((a, b) => a.delta - b.delta)[0];
  const card = (r: { key: string; cur: number; prev: number; delta?: number } | undefined, needSign: 1 | -1 | 0): SummaryCard => {
    if (!r) return null;
    const delta = r.delta ?? r.cur - r.prev;
    if (needSign === 1 && !(delta > 0)) return null;
    if (needSign === -1 && !(delta < 0)) return null;
    if (needSign === 0 && !(r.cur > 0)) return null;
    return { name: names.get(r.key) ?? r.key, cur: r.cur, delta, pct: r.prev > 0 ? (delta / r.prev) * 100 : null };
  };

  const pm = addMonths(first, -1).slice(0, 7);
  const nm = addMonths(first, 1).slice(0, 7);
  return {
    month,
    monthLabel: `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`,
    prevMonth: pm,
    nextMonth: nm <= thisMonth ? nm : null,
    weeks,
    weekly,
    monthLabels,
    monthly: monthlyRows,
    top: card(topRow, 0),
    up: card(upRow, 1),
    down: card(downRow, -1),
    compareNote: `전월 동기간(${md(pFirst)}~${md(pTo)}) 대비`,
  };
}
