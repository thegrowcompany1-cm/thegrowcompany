"use client";

// 주차별 상세 + 월간 추이 표 — 구글시트 문의 대시보드 스타일.
// 지표 토글(광고비/리드/CPA/클릭/노출)은 두 표가 같은 상태를 쓴다. 데이터는 서버가 만들어 넘긴다(여기서 API 호출 없음).

import { useState } from "react";
import Link from "next/link";
import type { Cell, SheetRow, Sheets } from "../_lib/metaSheets";
import { int, money } from "../_lib/metaFormat";

const NAVY = "#0B1220";
const BEIGE = "#E8C9A0";
const SUM_BG = "#FBF1E1";
const STRIPE = "#F5F6F8";
const PALETTE = ["#2563EB", "#E11D48", "#059669", "#D97706", "#7C3AED", "#0891B2", "#DB2777", "#65A30D", "#EA580C", "#4F46E5"];

type Metric = "spend" | "leads" | "cpa" | "clicks" | "impr";
const METRICS: { key: Metric; label: string }[] = [
  { key: "spend", label: "광고비" },
  { key: "leads", label: "리드" },
  { key: "cpa", label: "CPA" },
  { key: "clicks", label: "클릭" },
  { key: "impr", label: "노출" },
];
// Cell = [광고비, 노출, 링크클릭, 리드, 구매]
const ZERO: Cell = [0, 0, 0, 0, 0];
const addCells = (a: Cell, b: Cell): Cell => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3], a[4] + b[4]];
const sumCells = (list: Cell[]): Cell => list.reduce(addCells, ZERO);

type Prim = "lead" | "purchase";
function value(c: Cell, k: Metric, prim: Prim): number | null {
  switch (k) {
    case "spend":
      return c[0];
    case "impr":
      return c[1];
    case "clicks":
      return c[2];
    case "leads":
      return c[3];
    case "cpa": {
      const r = prim === "lead" ? c[3] : c[4];
      return r > 0 ? c[0] / r : null;
    }
  }
}

function Num({ v, k, currency, className = "" }: { v: number | null; k: Metric; currency: string; className?: string }) {
  const empty = v === null || v === 0;
  const text = v === null ? "-" : k === "spend" || k === "cpa" ? money(v, currency) : int(v);
  return <span className={`${empty ? "text-gray-300" : ""} ${className}`}>{text}</span>;
}

function Spark({ values, color }: { values: (number | null)[]; color: string }) {
  const W = 84;
  const H = 24;
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
  if (pts.length < 2) return <span className="text-gray-300">-</span>;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const x = (i: number) => 3 + (i / (values.length - 1)) * (W - 6);
  const y = (v: number) => (max === min ? H / 2 : H - 3 - ((v - min) / (max - min)) * (H - 6));
  const last = pts[pts.length - 1];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="추이" className="block">
      <polyline fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" points={pts.map((p) => `${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")} />
      <circle cx={x(last.i)} cy={y(last.v)} r="2.4" fill={color} />
    </svg>
  );
}

const th = "whitespace-nowrap px-3 py-2.5 text-right text-[12px] font-bold text-white";
const nameCol = "sticky left-0 z-10 w-[150px] min-w-[150px] max-w-[190px] px-3 py-2 text-left text-[13px] font-bold break-words sm:w-[190px]";

function Sheet({
  heads,
  subs,
  rows,
  metric,
  prim,
  currency,
  spark,
  empty,
}: {
  heads: string[];
  subs?: string[];
  rows: SheetRow[];
  metric: Metric;
  prim: Prim;
  currency: string;
  spark?: boolean;
  empty: string;
}) {
  if (rows.length === 0) return <p className="px-4 py-10 text-center text-[13px] text-gray-500">{empty}</p>;
  const colTotals = heads.map((_, i) => sumCells(rows.map((r) => r.cells[i] ?? ZERO)));
  const grand = sumCells(colTotals);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px] tabular-nums">
        <thead>
          <tr style={{ backgroundColor: NAVY }}>
            <th className={`${nameCol} text-white`} style={{ backgroundColor: NAVY }}>
              캠페인
            </th>
            {heads.map((h, i) => (
              <th key={h + i} className={th}>
                {h}
                {subs?.[i] && <span className="block text-[10px] font-normal text-gray-300">{subs[i]}</span>}
              </th>
            ))}
            <th className={th} style={{ color: NAVY, backgroundColor: BEIGE }}>
              {spark ? "6개월 합계" : "월 합계"}
            </th>
            {spark && <th className={`${th} text-center`}>추이</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => {
            const bg = ri % 2 ? STRIPE : "#FFFFFF";
            const color = PALETTE[ri % PALETTE.length];
            const vals = heads.map((_, i) => value(r.cells[i] ?? ZERO, metric, prim));
            return (
              <tr key={r.key} style={{ backgroundColor: bg }} className="border-b border-gray-100">
                <td className={nameCol} style={{ backgroundColor: bg, color: spark ? color : NAVY }}>
                  {r.name}
                </td>
                {vals.map((v, i) => (
                  <td key={i} className="whitespace-nowrap px-3 py-2 text-right">
                    <Num v={v} k={metric} currency={currency} />
                  </td>
                ))}
                <td className="whitespace-nowrap px-3 py-2 text-right font-bold" style={{ backgroundColor: SUM_BG, color: NAVY }}>
                  <Num v={value(sumCells(r.cells), metric, prim)} k={metric} currency={currency} />
                </td>
                {spark && (
                  <td className="px-3 py-1.5">
                    <div className="flex justify-center">
                      <Spark values={vals} color={color} />
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr style={{ backgroundColor: NAVY }} className="text-white">
            <td className={nameCol} style={{ backgroundColor: NAVY }}>
              전체 합계
            </td>
            {colTotals.map((c, i) => (
              <td key={i} className="whitespace-nowrap px-3 py-2.5 text-right font-bold">
                <Num v={value(c, metric, prim)} k={metric} currency={currency} className="[&.text-gray-300]:text-gray-400" />
              </td>
            ))}
            <td className="whitespace-nowrap px-3 py-2.5 text-right font-black" style={{ backgroundColor: BEIGE, color: NAVY }}>
              <Num v={value(grand, metric, prim)} k={metric} currency={currency} />
            </td>
            {spark && <td />}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Toggle({ metric, onChange }: { metric: Metric; onChange: (m: Metric) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-100 bg-white px-3 py-2.5" role="group" aria-label="표시할 지표">
      <span className="mr-1 text-[12px] font-bold text-gray-500">지표</span>
      {METRICS.map((m) => {
        const on = metric === m.key;
        return (
          <button
            key={m.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(m.key)}
            className="rounded-md border px-3 py-1.5 text-[13px] font-bold transition-colors"
            style={on ? { backgroundColor: NAVY, borderColor: NAVY, color: "#fff" } : { borderColor: "#D1D5DB", color: "#374151", backgroundColor: "#fff" }}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}

export function Band({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3" style={{ backgroundColor: BEIGE, color: NAVY }}>
      <h2 className="text-[16px] font-black">{children}</h2>
      {right}
    </div>
  );
}

export default function MetaSheets({
  sheets,
  currency,
  prim,
  prevHref,
  nextHref,
}: {
  sheets: Sheets;
  currency: string;
  prim: Prim;
  prevHref: string | null;
  nextHref: string | null;
}) {
  const [metric, setMetric] = useState<Metric>("spend");
  const arrow = "rounded-md border border-[#0B1220]/30 px-2.5 py-1 text-[13px] font-bold";
  const note = (
    <p className="border-t border-gray-100 bg-white px-4 py-2 text-[11px] leading-relaxed text-gray-500">
      {metric === "cpa" ? `CPA = 광고비 ÷ ${prim === "lead" ? "리드" : "구매"}. 결과가 없으면 - 로 표시합니다. ` : ""}
      {metric === "leads" ? "리드는 메타가 센 상담 신청 수라 우리 신청 건수와 다를 수 있습니다. " : ""}
      광고 계정 시간대 기준 · 주 시작은 월요일 · 0은 연한 회색
    </p>
  );
  return (
    <>
      <section className="mt-6 overflow-hidden rounded-xl bg-white text-[#0B1220]">
        <Band
          right={
            <div className="flex items-center gap-1.5">
              {prevHref ? (
                <Link href={prevHref} className={arrow} aria-label="이전 달" scroll={false}>
                  ◀
                </Link>
              ) : (
                <span className={`${arrow} opacity-30`}>◀</span>
              )}
              {nextHref ? (
                <Link href={nextHref} className={arrow} aria-label="다음 달" scroll={false}>
                  ▶
                </Link>
              ) : (
                <span className={`${arrow} opacity-30`}>▶</span>
              )}
            </div>
          }
        >
          {sheets.monthLabel} · 주차별 상세
        </Band>
        <Toggle metric={metric} onChange={setMetric} />
        <Sheet
          heads={sheets.weeks.map((w) => w.label)}
          subs={sheets.weeks.map((w) => w.range)}
          rows={sheets.weekly}
          metric={metric}
          prim={prim}
          currency={currency}
          empty="이 달에 집행된 광고가 없습니다."
        />
        {note}
      </section>

      <section className="mt-6 overflow-hidden rounded-xl bg-white text-[#0B1220]">
        <Band>월간 광고 추이 · 최근 6개월</Band>
        <Toggle metric={metric} onChange={setMetric} />
        <Sheet heads={sheets.monthLabels} rows={sheets.monthly} metric={metric} prim={prim} currency={currency} spark empty="최근 6개월 동안 집행된 광고가 없습니다." />
        {note}
      </section>
    </>
  );
}
