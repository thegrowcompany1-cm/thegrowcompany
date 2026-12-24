// 캠페인 → 광고세트 → 광고 표 (서버 컴포넌트, 펼치기는 <details> — JS 없이 동작)
//  · 구글시트 스타일: 남색 헤더, 줄무늬, 0 은 연한 회색, 마지막 "전체 합계" 는 남색.
//  · CPA 높은 순. 결과(리드·구매)가 0인 행은 뒤쪽에 광고비 큰 순.
//  · 캠페인 행은 전체 평균 CPA, 광고세트·광고 행은 소속 상위 행의 CPA 와 비교해 1.5배를 넘으면 강조한다.
//  · 모바일은 가로 스크롤, 첫 열(이름)은 왼쪽에 고정.

import { cpaOf, cpcOf, ctrOf, roasOf, type Node, type Primary } from "../_lib/metaReport";
import type { Metrics } from "../_lib/metaApi";
import { int, money, pct1, roasText } from "../_lib/metaFormat";

const NAVY = "#0B1220";
// grid 는 고정 열(sticky)이 자기 칸 밖으로 못 따라오므로 flex 를 쓴다
const COLS = "flex items-center gap-2";
const NAME = "sticky left-0 z-10 w-[170px] shrink-0 bg-inherit sm:w-[240px]";
const NUM = "min-w-[88px] flex-1";
const WIDTH = "min-w-[860px] sm:min-w-[1000px]";
const LEVEL_LABEL = { campaign: "캠페인", adset: "광고세트", ad: "광고" } as const;
const THRESHOLD = 1.5;
const DEPTH_BG = ["", "#F1F4F9", "#E9EEF6"];

function G({ v, text, className = "" }: { v: number | null; text: string; className?: string }) {
  return <div className={`${NUM} whitespace-nowrap text-right tabular-nums ${v === null || v === 0 ? "text-gray-300" : ""} ${className}`}>{text}</div>;
}

function Row({ n, p, currency, baseCpa, depth, idx }: { n: Node; p: Primary; currency: string; baseCpa: number | null; depth: number; idx: number }) {
  const cpa = cpaOf(n.m, p);
  const worse = cpa !== null && baseCpa !== null && cpa > baseCpa * THRESHOLD;
  const noResult = cpa === null && n.m.spend > 0;
  const ratio = worse && baseCpa ? cpa / baseCpa : null;
  const hasKids = n.children.length > 0;
  const bg = worse ? "#FEF2F2" : depth === 0 ? (idx % 2 ? "#F5F6F8" : "#FFFFFF") : DEPTH_BG[Math.min(depth, 2)];
  const rowCls = `${COLS} ${WIDTH} border-b border-gray-100 px-3 py-2.5 text-[13px] text-[#0B1220]`;
  const inner = (
    <>
      <div className={`${NAME} min-w-0 self-stretch py-0.5`} style={{ paddingLeft: depth * 14 }}>
        <div className="flex flex-wrap items-center gap-1.5">
          {hasKids && (
            <span aria-hidden="true" className="text-[10px] text-gray-400 transition-transform group-open:rotate-90">
              ▶
            </span>
          )}
          <span className="text-[10px] font-bold text-gray-400">{LEVEL_LABEL[n.level]}</span>
          <span className="break-words font-bold">{n.name}</span>
          {worse && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">기준보다 {ratio?.toFixed(1)}배 비쌈</span>}
          {noResult && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">전환 없음</span>}
        </div>
      </div>
      <G v={n.m.spend} text={money(n.m.spend, currency)} />
      <G v={n.m.impressions} text={int(n.m.impressions)} />
      <G v={ctrOf(n.m)} text={pct1(ctrOf(n.m))} />
      <G v={cpcOf(n.m)} text={money(cpcOf(n.m), currency)} />
      <G v={n.m.leads} text={int(n.m.leads)} />
      <G v={n.m.purchases} text={int(n.m.purchases)} />
      <G v={cpa} text={money(cpa, currency)} className={worse ? "font-bold text-red-700" : "font-bold"} />
      <G v={roasOf(n.m)} text={roasText(roasOf(n.m))} />
    </>
  );

  if (!hasKids) {
    return (
      <div className={rowCls} style={{ backgroundColor: bg }}>
        {inner}
      </div>
    );
  }
  return (
    <details className="group">
      <summary className={`${rowCls} cursor-pointer list-none hover:brightness-95 [&::-webkit-details-marker]:hidden`} style={{ backgroundColor: bg }}>
        {inner}
      </summary>
      {n.children.map((c, i) => (
        <Row key={c.key} n={c} p={p} currency={currency} baseCpa={cpa} depth={depth + 1} idx={i} />
      ))}
    </details>
  );
}

export default function MetaTable({ nodes, p, currency, avgCpa, total }: { nodes: Node[]; p: Primary; currency: string; avgCpa: number | null; total: Metrics }) {
  if (nodes.length === 0) {
    return <p className="px-4 py-10 text-center text-[13px] text-gray-500">이 기간에 집행된 광고가 없습니다.</p>;
  }
  const head = ["광고비", "노출", "CTR", "CPC", "리드", "구매", "CPA", "ROAS"];
  const tCpa = cpaOf(total, p);
  return (
    <div className="overflow-x-auto">
      <div className={`${COLS} ${WIDTH} px-3 py-2.5 text-[12px] font-bold text-white`} style={{ backgroundColor: NAVY }}>
        <div className={NAME}>이름</div>
        {head.map((h) => (
          <div key={h} className={`${NUM} text-right`}>
            {h}
          </div>
        ))}
      </div>
      {nodes.map((n, i) => (
        <Row key={n.key} n={n} p={p} currency={currency} baseCpa={avgCpa} depth={0} idx={i} />
      ))}
      <div className={`${COLS} ${WIDTH} px-3 py-2.5 text-[13px] font-bold text-white`} style={{ backgroundColor: NAVY }}>
        <div className={NAME}>전체 합계</div>
        <div className={`${NUM} text-right tabular-nums`}>{money(total.spend, currency)}</div>
        <div className={`${NUM} text-right tabular-nums`}>{int(total.impressions)}</div>
        <div className={`${NUM} text-right tabular-nums`}>{pct1(ctrOf(total))}</div>
        <div className={`${NUM} text-right tabular-nums`}>{money(cpcOf(total), currency)}</div>
        <div className={`${NUM} text-right tabular-nums`}>{int(total.leads)}</div>
        <div className={`${NUM} text-right tabular-nums`}>{int(total.purchases)}</div>
        <div className={`${NUM} text-right tabular-nums`}>{money(tCpa, currency)}</div>
        <div className={`${NUM} text-right tabular-nums`}>{roasText(roasOf(total))}</div>
      </div>
    </div>
  );
}
