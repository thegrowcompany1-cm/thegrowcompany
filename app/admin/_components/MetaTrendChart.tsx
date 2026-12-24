// 추이 차트 — 광고비 막대(왼쪽 축) + 리드·구매 선(오른쪽 축). 서버에서 SVG 로 그려 JS 가 필요 없다.
// 화면 폭에 맞춰 줄어드는 viewBox 방식. 숫자는 아래 "숫자로 보기"에도 표로 있다.

import type { Metrics } from "../_lib/metaApi";
import { int, money, moneyShort } from "../_lib/metaFormat";

const H = 260;
const GREEN = "#22B573";
const BLUE = "#4DA3FF";
const AMBER = "#F5B942";

type Data = { label: string; m: Metrics }[];

/** 같은 그림을 폭 두 가지로 그린다 — 글자 크기가 화면 폭에 따라 줄어들지 않게(모바일 360, PC 720) */
function Svg({ data, currency, W, thin }: { data: Data; currency: string; W: number; thin: boolean }) {
  const PAD = thin ? { l: 42, r: 26, t: 14, b: 28 } : { l: 52, r: 40, t: 14, b: 32 };
  const maxSpend = Math.max(1, ...data.map((d) => d.m.spend));
  const maxCnt = Math.max(1, ...data.flatMap((d) => [d.m.leads, d.m.purchases]));
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const slot = plotW / data.length;
  const barW = Math.min(36, slot * 0.6);
  const x = (i: number) => PAD.l + slot * i + slot / 2;
  const yS = (v: number) => PAD.t + plotH - (v / maxSpend) * plotH;
  const yC = (v: number) => PAD.t + plotH - (v / maxCnt) * plotH;
  const line = (pick: (m: Metrics) => number) => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yC(pick(d.m)).toFixed(1)}`).join(" ");
  const hasLeads = data.some((d) => d.m.leads > 0);
  const hasPurch = data.some((d) => d.m.purchases > 0);
  const ticks = [0, 0.5, 1];

  return (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="기간별 광고비와 리드·구매 추이">
        {ticks.map((t) => {
          const y = PAD.t + plotH - t * plotH;
          return (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} stroke="#ffffff" strokeOpacity={0.08} />
              <text x={PAD.l - 6} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af">{moneyShort(maxSpend * t, currency)}</text>
              <text x={W - PAD.r + 6} y={y + 4} fontSize={11} fill="#9ca3af">{Math.round(maxCnt * t)}</text>
            </g>
          );
        })}
        {data.map((d, i) => (
          <g key={d.label + i}>
            <rect x={x(i) - barW / 2} y={yS(d.m.spend)} width={barW} height={Math.max(0, PAD.t + plotH - yS(d.m.spend))} rx={3} fill={GREEN} fillOpacity={0.55} />
            {(!thin || (data.length - 1 - i) % 2 === 0) && (
              <text x={x(i)} y={H - 10} textAnchor="middle" fontSize={11} fill="#9ca3af">{d.label}</text>
            )}
          </g>
        ))}
        {hasLeads && <path d={line((m) => m.leads)} fill="none" stroke={BLUE} strokeWidth={2} />}
        {hasPurch && <path d={line((m) => m.purchases)} fill="none" stroke={AMBER} strokeWidth={2} />}
        {hasLeads && data.map((d, i) => <circle key={"l" + i} cx={x(i)} cy={yC(d.m.leads)} r={3} fill={BLUE} />)}
        {hasPurch && data.map((d, i) => <circle key={"p" + i} cx={x(i)} cy={yC(d.m.purchases)} r={3} fill={AMBER} />)}
      </svg>
  );
}

export default function MetaTrendChart({ data, currency }: { data: Data; currency: string }) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-gray-400">
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: GREEN, opacity: 0.55 }} />광고비(왼쪽 축)</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-0.5 w-4" style={{ background: BLUE }} />메타 리드(오른쪽 축)</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-0.5 w-4" style={{ background: AMBER }} />메타 구매(오른쪽 축)</span>
      </div>
      <div className="md:hidden">
        <Svg data={data} currency={currency} W={360} thin />
      </div>
      <div className="hidden md:block">
        <Svg data={data} currency={currency} W={720} thin={false} />
      </div>
      <details className="mt-2 text-[12px] text-gray-400">
        <summary className="cursor-pointer select-none py-1 font-bold text-gray-300">숫자로 보기</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 text-gray-500">
                <th className="px-1.5 py-1.5 font-bold">구간</th>
                <th className="px-1.5 py-1.5 text-right font-bold">광고비</th>
                <th className="px-1.5 py-1.5 text-right font-bold">리드</th>
                <th className="px-1.5 py-1.5 text-right font-bold">구매</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.label + i} className="border-b border-white/5">
                  <td className="px-1.5 py-1.5">{d.label}</td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">{money(d.m.spend, currency)}</td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">{int(d.m.leads)}</td>
                  <td className="px-1.5 py-1.5 text-right tabular-nums">{int(d.m.purchases)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
