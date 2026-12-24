// 메타 광고 대시보드 본문 — /admin 홈이 쓰는 서버 컴포넌트. 데이터(Overview)는 호출한 쪽이 만들어 넘긴다.

import Link from "next/link";
import { kstDateTime } from "../_lib/format";
import { primaryOf, cpaOf, roasOf, changePct, buildTree, results, type MetaParams, type MetaIssue, type Overview } from "../_lib/metaReport";
import { changeText, int, money, roasText } from "../_lib/metaFormat";
import AdminTabs from "./AdminTabs";
import MetaRefreshButton from "./MetaRefreshButton";
import MetaTrendChart from "./MetaTrendChart";
import MetaTable from "./MetaTable";

const GREEN = "#22B573";
const RANGES = [
  ["thisweek", "이번 주"],
  ["lastweek", "지난주"],
  ["thismonth", "이번 달"],
  ["lastmonth", "지난달"],
] as const;

const ISSUE_TITLE: Record<MetaIssue["kind"], string> = {
  token: "메타 토큰이 만료되었거나 유효하지 않습니다",
  permission: "광고 계정에 접근할 권한이 없습니다",
  rate: "메타 호출 한도에 걸렸습니다",
  network: "메타 서버에 연결하지 못했습니다",
  other: "메타에서 데이터를 불러오지 못했습니다",
};
const ISSUE_HELP: Record<MetaIssue["kind"], string> = {
  token: "비즈니스 설정에서 시스템 사용자 토큰을 새로 발급해 Vercel 의 META_SYSTEM_TOKEN 을 교체해 주세요.",
  permission: "시스템 사용자에게 이 광고 계정을 자산으로 연결(권한 ads_read)했는지 확인해 주세요.",
  rate: "잠시 뒤 새로고침해 주세요. 계정이 많으면 한 번에 부르지 않도록 캐시가 1시간 유지됩니다.",
  network: "잠시 뒤 새로고침해 주세요.",
  other: "아래 메시지를 확인해 주세요.",
};

export default function MetaDashboard({ ov, params, email }: { ov: Overview; params: MetaParams; email: string }) {

  const card = "rounded-2xl border border-white/10 bg-[#141414] p-5";
  const chip = (on: boolean) =>
    "rounded-full border px-4 py-2 text-[13px] font-bold transition-colors " +
    (on ? "border-[#22B573] bg-[#22B573] text-white" : "border-white/15 text-gray-300 hover:border-white/40 hover:text-white");

  const head = (
    <header className="mb-6">
      <h1 className="text-2xl font-black sm:text-3xl">관리자 대시보드</h1>
      <p className="mt-1.5 text-sm text-gray-400">{email} · 모든 시각은 KST 기준입니다</p>
    </header>
  );

  if (!ov.configured) {
    return (
      <main className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-white sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-6xl">
          {head}
          <AdminTabs active="marketing" />
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm leading-relaxed text-amber-200">
            <b className="font-bold">메타 광고 연동 설정이 아직 없습니다.</b>
            <p className="mt-2">Vercel 환경변수에 아래 값을 넣고 다시 배포해 주세요.</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {ov.missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] text-amber-300">
              META_SYSTEM_TOKEN: 비즈니스 설정 → 시스템 사용자 토큰(ads_read) / META_AD_ACCOUNT_IDS: 광고 계정 번호, 여러 개면 쉼표로 구분
            </p>
          </div>
        </div>
      </main>
    );
  }

  const { period, mode, accounts, selected, currency } = ov;
  const prim = primaryOf(ov.cur);
  const cpa = cpaOf(ov.cur, prim);
  const cpaPrev = cpaOf(ov.prev, prim);
  const otherPrim = prim === "lead" ? "purchase" : "lead";
  const otherCpa = cpaOf(ov.cur, otherPrim);
  const nodes = buildTree(ov.tree, prim);
  const hasData = ov.included.length > 0 && ov.fetchedAt !== null;

  const q = (o: Partial<Record<keyof MetaParams, string | null>>) => {
    const u = new URLSearchParams();
    const merged: Record<string, string | undefined> = { range: period.key, account: selected === "all" ? undefined : selected, trend: mode };
    if (period.key === "custom") {
      merged.from = period.from;
      merged.to = period.to;
    }
    for (const [k, v] of Object.entries(o)) merged[k] = v === null ? undefined : v;
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    return `/admin?${u.toString()}`;
  };
  const exportHref = q({}).replace("/admin?", "/admin/meta-export?");

  const cards: { label: string; value: string; sub?: string; desc: string; change: number | null; inverse?: boolean }[] = [
    { label: "광고비", value: money(ov.cur.spend, currency), desc: "메타에 쓴 광고비 합계", change: changePct(ov.cur.spend, ov.prev.spend) },
    { label: "노출", value: int(ov.cur.impressions), desc: "광고가 화면에 보인 횟수", change: changePct(ov.cur.impressions, ov.prev.impressions) },
    { label: "링크 클릭", value: int(ov.cur.linkClicks), desc: "광고를 눌러 사이트로 이동한 횟수", change: changePct(ov.cur.linkClicks, ov.prev.linkClicks) },
    { label: "메타 리드", value: int(ov.cur.leads), desc: "메타가 센 상담 신청(리드) 수. 우리 신청 건수와 다를 수 있음", change: changePct(ov.cur.leads, ov.prev.leads) },
    { label: "메타 구매", value: int(ov.cur.purchases), desc: "메타가 센 구매 수. 구매 이벤트를 쓰지 않으면 0", change: changePct(ov.cur.purchases, ov.prev.purchases) },
    { label: "구매금액", value: money(ov.cur.purchaseValue, currency), desc: "메타가 센 구매 금액 합계", change: changePct(ov.cur.purchaseValue, ov.prev.purchaseValue) },
    {
      label: prim === "lead" ? "CPA (리드당)" : "CPA (구매당)",
      value: money(cpa, currency),
      sub: otherCpa !== null ? `${otherPrim === "lead" ? "리드당" : "구매당"} ${money(otherCpa, currency)}` : undefined,
      desc: `결과 1건당 광고비 = 광고비 ÷ ${prim === "lead" ? "리드" : "구매"}. 낮을수록 좋음`,
      change: changePct(cpa, cpaPrev),
      inverse: true,
    },
    { label: "ROAS", value: roasText(roasOf(ov.cur)), desc: "광고비 대비 구매금액 = 구매금액 ÷ 광고비. 높을수록 좋음", change: changePct(roasOf(ov.cur), roasOf(ov.prev)) },
  ];

  const fetchedLabel = ov.fetchedAt ? `마지막 조회 ${kstDateTime(new Date(ov.fetchedAt))} · 1시간 캐시` : "아직 조회되지 않았습니다";

  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        {head}
        <AdminTabs active="marketing" />

        {/* 경고 */}
        {ov.issues.map((i) => (
          <div key={i.kind + i.message} className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm leading-relaxed text-red-200">
            <b className="font-bold">{ISSUE_TITLE[i.kind]}</b>
            <p className="mt-1">{ISSUE_HELP[i.kind]}</p>
            <p className="mt-1 break-all text-[12px] text-red-300">{i.message}</p>
          </div>
        ))}
        {ov.warnings.map((w) => (
          <div key={w} className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-relaxed text-amber-200">
            {w}
          </div>
        ))}

        {/* 기간·계정 */}
        <section className={`${card} mb-6`}>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="기간">
            {RANGES.map(([k, label]) => (
              <Link key={k} href={q({ range: k, from: null, to: null })} className={chip(period.key === k)} aria-current={period.key === k ? "true" : undefined}>
                {label}
              </Link>
            ))}
          </div>
          <form method="get" action="/admin" className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="range" value="custom" />
            {selected !== "all" && <input type="hidden" name="account" value={selected} />}
            <input type="hidden" name="trend" value={mode} />
            <label className="text-[12px] font-bold text-gray-400">
              시작
              <input type="date" name="from" required defaultValue={period.from} max={ov.today} className="mt-1 block rounded-lg border border-white/15 bg-black px-3 py-2 text-[14px] text-white" />
            </label>
            <label className="text-[12px] font-bold text-gray-400">
              끝
              <input type="date" name="to" required defaultValue={period.to} max={ov.today} className="mt-1 block rounded-lg border border-white/15 bg-black px-3 py-2 text-[14px] text-white" />
            </label>
            <button type="submit" className={chip(period.key === "custom")}>
              직접 조회
            </button>
          </form>
          {accounts.length > 1 && (
            <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="광고 계정">
              <Link href={q({ account: null })} className={chip(selected === "all")}>
                전체 계정
              </Link>
              {accounts.map((a) => (
                <Link key={a.id} href={q({ account: a.id })} className={chip(selected === a.id)}>
                  {a.name}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] text-gray-500">
              {period.from} ~ {period.to} · 비교: {period.prevLabel} {period.prevFrom} ~ {period.prevTo}
            </p>
            <MetaRefreshButton params={params} fetchedLabel={fetchedLabel} />
          </div>
        </section>

        {!hasData ? (
          <div className={`${card} py-12 text-center text-sm text-gray-400`}>불러온 데이터가 없습니다. 위 경고를 확인해 주세요.</div>
        ) : (
          <>
            {/* 핵심 숫자 */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {cards.map((c) => {
                const good = c.change === null || Math.abs(c.change) < 0.05 ? null : c.inverse ? c.change < 0 : c.change > 0;
                const color = good === null || c.label === "광고비" ? "text-gray-400" : good ? "text-[#22B573]" : "text-red-300";
                return (
                  <div key={c.label} className={card}>
                    <p className="text-[12px] font-bold text-gray-400">{c.label}</p>
                    <p className="mt-2 break-words text-[22px] font-black sm:text-[26px]" style={{ color: GREEN }}>
                      {c.value}
                    </p>
                    {c.sub && <p className="mt-0.5 text-[12px] text-gray-300">{c.sub}</p>}
                    <p className={`mt-1.5 text-[12px] font-bold ${color}`}>
                      {changeText(c.change)} <span className="font-normal text-gray-500">{period.prevLabel} 대비</span>
                    </p>
                    <p className="mt-2 text-[11px] leading-snug text-gray-500">{c.desc}</p>
                  </div>
                );
              })}
            </section>

            {/* 추이 */}
            <section className={`${card} mt-6`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black">{mode === "week" ? "주별" : "월별"} 광고비와 결과</h2>
                <div className="flex gap-2" role="group" aria-label="추이 단위">
                  <Link href={q({ trend: "week" })} className={chip(mode === "week")}>
                    주별
                  </Link>
                  <Link href={q({ trend: "month" })} className={chip(mode === "month")}>
                    월별
                  </Link>
                </div>
              </div>
              <p className="mb-3 text-[12px] text-gray-500">최근 12{mode === "week" ? "주(월요일 시작)" : "개월"}. 선택한 기간과 상관없이 같은 범위를 보여 줍니다.</p>
              <MetaTrendChart data={ov.trend} currency={currency} />
            </section>

            {/* 캠페인 표 */}
            <section className={`${card} mt-6 mb-10`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black">캠페인 · 광고세트 · 광고</h2>
                <a href={exportHref} className="rounded-full px-4 py-2 text-[13px] font-bold text-white" style={{ backgroundColor: GREEN }}>
                  CSV 다운로드
                </a>
              </div>
              <p className="mb-3 text-[12px] leading-relaxed text-gray-500">
                줄을 누르면 하위 단계가 펼쳐집니다. CPA 높은 순이고, 결과가 없는 줄은 뒤에 모았습니다. 캠페인은 전체 평균 CPA, 광고세트·광고는 소속 줄의 CPA보다 1.5배 넘게 비싸면 붉게 표시합니다.
                CTR = 링크 클릭 ÷ 노출, CPC = 광고비 ÷ 링크 클릭. 결과 기준은 {prim === "lead" ? "리드" : "구매"}입니다.
              </p>
              <MetaTable nodes={nodes} p={prim} currency={currency} avgCpa={cpa} />
              <p className="mt-3 text-[11px] text-gray-600">이 기간 결과 합계: {int(results(ov.cur, prim))}건</p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
