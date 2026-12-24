// 메타 광고 대시보드 본문 — /admin 홈이 쓰는 서버 컴포넌트. 데이터(Overview)는 호출한 쪽이 만들어 넘긴다.

import Link from "next/link";
import { kstDateTime } from "../_lib/format";
import { primaryOf, cpaOf, buildTree, results, type MetaParams, type MetaIssue, type Overview } from "../_lib/metaReport";
import { int, money } from "../_lib/metaFormat";
import type { SummaryCard } from "../_lib/metaSheets";
import AdminTabs from "./AdminTabs";
import MetaRefreshButton from "./MetaRefreshButton";
import MetaSheets, { Band } from "./MetaSheets";
import MetaTable from "./MetaTable";

const NAVY = "#0B1220";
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

  // 어두운 배경 위(맨 위 계정 필터)와 밝은 띠 위(상세 표 기간)에서 같은 모양의 칩
  const chip = (on: boolean) =>
    "rounded-full border px-4 py-2 text-[13px] font-bold transition-colors " +
    (on ? "border-[#E8C9A0] bg-[#E8C9A0] text-[#0B1220]" : "border-white/15 text-gray-300 hover:border-white/40 hover:text-white");
  const chipLight = (on: boolean) =>
    "rounded-md border px-3 py-1.5 text-[13px] font-bold transition-colors " +
    (on ? "border-[#0B1220] bg-[#0B1220] text-white" : "border-[#0B1220]/30 text-[#0B1220] hover:bg-white/50");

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

  const { period, accounts, selected, currency, sheets } = ov;
  const prim = primaryOf(ov.cur);
  const cpa = cpaOf(ov.cur, prim);
  const nodes = buildTree(ov.tree, prim);
  const hasData = ov.included.length > 0 && ov.fetchedAt !== null;

  const q = (o: Partial<Record<keyof MetaParams, string | null>>) => {
    const u = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      range: period.key,
      account: selected === "all" ? undefined : selected,
      month: sheets.month === ov.today.slice(0, 7) ? undefined : sheets.month,
    };
    if (period.key === "custom") {
      merged.from = period.from;
      merged.to = period.to;
    }
    for (const [k, v] of Object.entries(o)) merged[k] = v === null ? undefined : v;
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    return `/admin?${u.toString()}`;
  };
  const exportHref = q({ month: null }).replace("/admin?", "/admin/meta-export?");
  const fetchedLabel = ov.fetchedAt ? `마지막 조회 ${kstDateTime(new Date(ov.fetchedAt))} · 1시간 캐시` : "아직 조회되지 않았습니다";

  const sumCard = (title: string, c: SummaryCard, tone: "plain" | "up" | "down", note?: string) => {
    const color = tone === "up" ? "#16A34A" : tone === "down" ? "#DC2626" : NAVY;
    const arrow = tone === "up" ? "▲" : "▼";
    return (
      <div className="rounded-xl bg-white p-4 text-[#0B1220]">
        <p className="text-[12px] font-bold text-gray-500">{title}</p>
        {c ? (
          <>
            <p className="mt-1.5 break-words text-[20px] font-black leading-snug sm:text-[22px]">{c.name}</p>
            <p className="mt-1 text-[13px] font-bold tabular-nums" style={{ color }}>
              {tone === "plain" ? (
                <span style={{ color: NAVY }}>{money(c.cur, currency)}</span>
              ) : (
                <>
                  {arrow} {money(Math.abs(c.delta), currency)} {c.pct === null ? "(신규)" : `(${c.pct > 0 ? "+" : ""}${c.pct.toFixed(1)}%)`}
                  <span className="ml-1 font-normal text-gray-500">이번 달 {money(c.cur, currency)}</span>
                </>
              )}
            </p>
          </>
        ) : (
          <p className="mt-1.5 text-[16px] font-bold text-gray-400">해당 없음</p>
        )}
        {note && <p className="mt-1 text-[11px] text-gray-400">{note}</p>}
      </div>
    );
  };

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

        {/* 계정 필터 한 줄 + 새로고침 */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {accounts.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="광고 계정">
              <Link href={q({ account: null })} className={chip(selected === "all")}>
                전체
              </Link>
              {accounts.map((a) => (
                <Link key={a.id} href={q({ account: a.id })} className={chip(selected === a.id)}>
                  {a.name}
                </Link>
              ))}
            </div>
          ) : (
            <span className="text-[13px] font-bold text-gray-300">{accounts[0]?.name ?? "광고 계정"}</span>
          )}
          <MetaRefreshButton params={params} fetchedLabel={fetchedLabel} />
        </div>

        {!hasData ? (
          <div className="rounded-xl bg-white py-12 text-center text-sm text-gray-500">불러온 데이터가 없습니다. 위 경고를 확인해 주세요.</div>
        ) : (
          <>
            {/* 1) 요약 카드 3개 */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="이번 달 요약">
              {sumCard("이번 달 최다 광고비 캠페인", sheets.top, "plain")}
              {sumCard("전월 대비 최대 증가", sheets.up, "up", sheets.compareNote)}
              {sumCard("전월 대비 최대 감소", sheets.down, "down", sheets.compareNote)}
            </section>

            {/* 2·3) 주차별 상세 + 월간 추이 */}
            <MetaSheets
              sheets={sheets}
              currency={currency}
              prim={prim}
              prevHref={sheets.prevMonth ? q({ month: sheets.prevMonth }) : null}
              nextHref={sheets.nextMonth ? q({ month: sheets.nextMonth === ov.today.slice(0, 7) ? null : sheets.nextMonth }) : null}
            />

            {/* 4) 캠페인 → 광고세트 → 광고 */}
            <section className="mt-6 mb-10 overflow-hidden rounded-xl bg-white text-[#0B1220]">
              <Band
                right={
                  <a href={exportHref} className="rounded-md px-3 py-1.5 text-[13px] font-bold text-white" style={{ backgroundColor: NAVY }}>
                    CSV 다운로드
                  </a>
                }
              >
                캠페인 · 광고세트 · 광고 상세
              </Band>
              <div className="border-b border-gray-100 px-3 py-3">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="기간">
                  {RANGES.map(([k, label]) => (
                    <Link key={k} href={q({ range: k, from: null, to: null })} className={chipLight(period.key === k)} aria-current={period.key === k ? "true" : undefined}>
                      {label}
                    </Link>
                  ))}
                </div>
                <form method="get" action="/admin" className="mt-2.5 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="range" value="custom" />
                  {selected !== "all" && <input type="hidden" name="account" value={selected} />}
                  {sheets.month !== ov.today.slice(0, 7) && <input type="hidden" name="month" value={sheets.month} />}
                  <label className="text-[12px] font-bold text-gray-500">
                    시작
                    <input type="date" name="from" required defaultValue={period.from} max={ov.today} className="mt-1 block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-[13px] text-[#0B1220]" />
                  </label>
                  <label className="text-[12px] font-bold text-gray-500">
                    끝
                    <input type="date" name="to" required defaultValue={period.to} max={ov.today} className="mt-1 block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-[13px] text-[#0B1220]" />
                  </label>
                  <button type="submit" className={chipLight(period.key === "custom")}>
                    직접 조회
                  </button>
                </form>
                <p className="mt-2 text-[12px] text-gray-500">
                  {period.from} ~ {period.to} · 비교 기준 {period.prevLabel} {period.prevFrom} ~ {period.prevTo}
                </p>
              </div>
              <MetaTable nodes={nodes} p={prim} currency={currency} avgCpa={cpa} total={ov.cur} />
              <p className="border-t border-gray-100 px-4 py-2.5 text-[11px] leading-relaxed text-gray-500">
                줄을 누르면 하위 단계가 펼쳐집니다. CPA 높은 순이고 결과가 없는 줄은 뒤에 모았습니다. 캠페인은 전체 평균 CPA, 광고세트·광고는 소속 줄의 CPA보다 1.5배 넘게 비싸면 붉게 표시합니다.
                CTR = 링크 클릭 ÷ 노출, CPC = 광고비 ÷ 링크 클릭. 결과 기준은 {prim === "lead" ? "리드" : "구매"}이며 이 기간 결과 합계는 {int(results(ov.cur, prim))}건입니다.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
