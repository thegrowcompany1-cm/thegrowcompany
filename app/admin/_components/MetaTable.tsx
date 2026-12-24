// 캠페인 → 광고세트 → 광고 표 (서버 컴포넌트, 펼치기는 <details> — JS 없이 동작)
//  · CPA 높은 순. 결과(리드·구매)가 0인 행은 뒤쪽에 광고비 큰 순.
//  · 캠페인 행은 전체 평균 CPA, 광고세트·광고 행은 소속 상위 행의 CPA 와 비교해 1.5배를 넘으면 강조한다.
//  · 데스크톱은 열이 있는 표처럼, 모바일은 이름 + 핵심 3개(광고비·결과·CPA)만 보이고 펼치면 나머지가 나온다.

import { cpaOf, cpcOf, ctrOf, results, roasOf, type Node, type Primary } from "../_lib/metaReport";
import { int, money, pct1, roasText } from "../_lib/metaFormat";

const COLS = "md:grid md:grid-cols-[minmax(0,2.6fr)_repeat(8,minmax(0,1fr))] md:items-center md:gap-2";
const LEVEL_LABEL = { campaign: "캠페인", adset: "광고세트", ad: "광고" } as const;
const THRESHOLD = 1.5;

function Row({ n, p, currency, baseCpa, depth }: { n: Node; p: Primary; currency: string; baseCpa: number | null; depth: number }) {
  const cpa = cpaOf(n.m, p);
  const worse = cpa !== null && baseCpa !== null && cpa > baseCpa * THRESHOLD;
  const noResult = cpa === null && n.m.spend > 0;
  const ratio = worse && baseCpa ? cpa / baseCpa : null;
  const hasKids = n.children.length > 0;
  const nameCell = (
    <div className="min-w-0" style={{ paddingLeft: depth * 14 }}>
      <div className="flex flex-wrap items-center gap-1.5">
        {hasKids && <span aria-hidden="true" className="text-[10px] text-gray-500 transition-transform group-open:rotate-90">▶</span>}
        <span className="text-[10px] font-bold text-gray-500">{LEVEL_LABEL[n.level]}</span>
        <span className="break-all font-bold text-gray-100">{n.name}</span>
        {worse && <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[11px] font-bold text-red-300">기준보다 {ratio?.toFixed(1)}배 비쌈</span>}
        {noResult && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">전환 없음</span>}
      </div>
      <div className="mt-1 text-[12px] text-gray-400 md:hidden">
        광고비 {money(n.m.spend, currency)} · {p === "lead" ? "리드" : "구매"} {int(results(n.m, p))} · CPA {money(cpa, currency)}
      </div>
    </div>
  );
  const metrics = (
    <>
      <div className="hidden text-right tabular-nums md:block">{money(n.m.spend, currency)}</div>
      <div className="hidden text-right tabular-nums md:block">{int(n.m.impressions)}</div>
      <div className="hidden text-right tabular-nums md:block">{pct1(ctrOf(n.m))}</div>
      <div className="hidden text-right tabular-nums md:block">{money(cpcOf(n.m), currency)}</div>
      <div className="hidden text-right tabular-nums md:block">{int(n.m.leads)}</div>
      <div className="hidden text-right tabular-nums md:block">{int(n.m.purchases)}</div>
      <div className={"hidden text-right font-bold tabular-nums md:block " + (worse ? "text-red-300" : "")}>{money(cpa, currency)}</div>
      <div className="hidden text-right tabular-nums md:block">{roasText(roasOf(n.m))}</div>
    </>
  );
  const rowCls = `${COLS} border-b border-white/5 px-3 py-2.5 text-[13px] ${worse ? "bg-red-500/[0.07]" : ""}`;

  if (!hasKids) {
    return (
      <div className={rowCls}>
        {nameCell}
        {metrics}
        <MobileDetail n={n} currency={currency} p={p} />
      </div>
    );
  }
  return (
    <details className="group">
      <summary className={`${rowCls} cursor-pointer list-none hover:bg-white/[0.03] [&::-webkit-details-marker]:hidden`}>
        {nameCell}
        {metrics}
        <MobileDetail n={n} currency={currency} p={p} />
      </summary>
      {n.children.map((c) => (
        <Row key={c.key} n={c} p={p} currency={currency} baseCpa={cpa} depth={depth + 1} />
      ))}
    </details>
  );
}

function MobileDetail({ n, currency, p }: { n: Node; currency: string; p: Primary }) {
  return (
    <dl className="mt-1.5 grid grid-cols-3 gap-x-3 gap-y-1 text-[11px] text-gray-500 md:hidden">
      <div><dt>노출</dt><dd className="text-gray-300">{int(n.m.impressions)}</dd></div>
      <div><dt>CTR</dt><dd className="text-gray-300">{pct1(ctrOf(n.m))}</dd></div>
      <div><dt>CPC</dt><dd className="text-gray-300">{money(cpcOf(n.m), currency)}</dd></div>
      <div><dt>{p === "lead" ? "구매" : "리드"}</dt><dd className="text-gray-300">{int(p === "lead" ? n.m.purchases : n.m.leads)}</dd></div>
      <div><dt>ROAS</dt><dd className="text-gray-300">{roasText(roasOf(n.m))}</dd></div>
    </dl>
  );
}

export default function MetaTable({ nodes, p, currency, avgCpa }: { nodes: Node[]; p: Primary; currency: string; avgCpa: number | null }) {
  if (nodes.length === 0) {
    return <p className="py-10 text-center text-[13px] text-gray-500">이 기간에 집행된 광고가 없습니다.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <div className="md:min-w-[980px]">
        <div className={`${COLS} hidden border-b border-white/10 px-3 py-2.5 text-[12px] font-bold text-gray-400`}>
          <div>이름</div>
          <div className="text-right">광고비</div>
          <div className="text-right">노출</div>
          <div className="text-right">CTR</div>
          <div className="text-right">CPC</div>
          <div className="text-right">리드</div>
          <div className="text-right">구매</div>
          <div className="text-right">CPA</div>
          <div className="text-right">ROAS</div>
        </div>
        {nodes.map((n) => (
          <Row key={n.key} n={n} p={p} currency={currency} baseCpa={avgCpa} depth={0} />
        ))}
      </div>
    </div>
  );
}
