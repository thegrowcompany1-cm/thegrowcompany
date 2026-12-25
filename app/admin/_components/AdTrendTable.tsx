"use client";

// 월별 추이 표 — 광고비 / DB 수 / CPA 전환. 숫자는 서버가 계산해 넘기고 여기서는 보여 주기만 한다.

import { useState } from "react";

type Metric = "cpa" | "spend" | "db";
export type TrendRow = { key: string; label: string; color: string; spend: number[]; db: (number | null)[]; muted?: boolean };

const won = (n: number) => Math.round(n).toLocaleString("ko-KR");

export default function AdTrendTable({ months, rows, other, dbReady, partial }: { months: string[]; rows: TrendRow[]; other: number[] | null; dbReady: boolean; partial: boolean }) {
  const [metric, setMetric] = useState<Metric>("spend");
  const n = months.length;

  // 전체 광고비 = 사업 합 + 미분류. DB 와 CPA 는 사업 합만으로 계산한다(미분류에는 짝이 되는 DB 가 없다).
  const totalSpend = months.map((_, i) => rows.reduce((a, r) => a + r.spend[i], 0) + (metric === "cpa" ? 0 : (other?.[i] ?? 0)));
  const totalDb: (number | null)[] = months.map((_, i) => (dbReady ? rows.reduce((a, r) => a + (r.db[i] ?? 0), 0) : null));

  const cell = (spend: number, db: number | null): string => {
    if (metric === "spend") return spend > 0 ? won(spend) : "-";
    if (metric === "db") return db === null ? "-" : String(db);
    return db !== null && db > 0 ? won(spend / db) : "-";
  };
  const seg = (m: Metric, label: string) => (
    <button
      type="button"
      aria-pressed={metric === m}
      onClick={() => setMetric(m)}
      className={"rounded-lg px-3.5 py-2 text-[13px] " + (metric === m ? "bg-white font-bold text-[#15181E] shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-[#4A505C]")}
    >
      {label}
    </button>
  );
  const th = "whitespace-nowrap border-b border-[#EEF0F3] px-4 py-3.5 text-[12px] font-medium text-[#5B6270] bg-[#FAFAFB]";
  const td = "whitespace-nowrap border-b border-[#EEF0F3] px-4 py-3.5 text-right text-[14px] tabular-nums";
  const note =
    metric === "cpa"
      ? "단위: 원 · CPA = 그달 광고비 ÷ 그달 DB 수 · DB가 0건이면 - · 전체는 미분류 광고비 제외"
      : metric === "spend"
        ? "단위: 원 · 달러 계정은 날짜별 환율로 원화 환산 · 미분류 광고비 포함"
        : "단위: 건 · 구글 시트 기준";

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-[22px] py-5">
        <h2 className="text-[17px] font-bold">월별 추이 · 최근 6개월</h2>
        <div className="flex rounded-[10px] bg-[#F4F5F7] p-[3px]" role="group" aria-label="표시할 지표">
          {seg("spend", "광고비")}
          {seg("db", "DB 수")}
          {seg("cpa", "CPA")}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] table-fixed border-separate border-spacing-0 text-[14px]">
          <thead>
            <tr>
              <th scope="col" className={`${th} sticky left-0 z-10 w-[150px] text-left`}>
                사업
              </th>
              {months.map((m, i) => (
                <th key={m} scope="col" className={th + " text-right" + (i === n - 1 ? " !font-bold !text-[#15181E]" : "")}>
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap border-b border-[#EEF0F3] bg-white px-4 py-3.5 text-left font-medium">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
                    {r.label}
                  </div>
                </th>
                {months.map((m, i) => {
                  const v = cell(r.spend[i], r.db[i]);
                  return (
                    <td key={m} className={td + (i === n - 1 ? " font-bold" : "") + (v === "-" ? " text-[#B8BDC6]" : "")}>
                      {v}
                    </td>
                  );
                })}
              </tr>
            ))}
            {other && other.some((v) => v > 0) && metric !== "db" && (
              <tr>
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap border-b border-[#EEF0F3] bg-white px-4 py-3.5 text-left font-medium text-[#5B6270]">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-[#B8BDC6]" />
                    미분류
                  </div>
                </th>
                {months.map((m, i) => {
                  const v = metric === "spend" && other[i] > 0 ? won(other[i]) : "-";
                  return (
                    <td key={m} className={td + " text-[#5B6270]" + (v === "-" ? " !text-[#B8BDC6]" : "") + (i === n - 1 ? " font-bold" : "")}>
                      {v}
                    </td>
                  );
                })}
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-[#FAFAFB] px-4 py-3.5 text-left font-bold">
                전체{partial && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">일부 계정 제외</span>}
              </th>
              {months.map((m, i) => {
                const v = cell(totalSpend[i], totalDb[i]);
                return (
                  <td key={m} className={"whitespace-nowrap bg-[#FAFAFB] px-4 py-3.5 text-right text-[14px] font-bold tabular-nums" + (i === n - 1 ? " text-[#00791A]" : "") + (v === "-" ? " !text-[#B8BDC6]" : "")}>
                    {v}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-[#EEF0F3] px-[22px] py-3.5 text-[12px] text-[#5B6270]">
        {note}
        {!dbReady && metric !== "spend" && " · DB 수를 불러오지 못해 -로 표시합니다."}
      </p>
    </section>
  );
}
