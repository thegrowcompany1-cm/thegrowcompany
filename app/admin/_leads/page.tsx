// ─────────────────────────────────────────────────────────────────────────────
// [숨김] 관리자 — 유입·상담 (예전 /admin/leads)
//  · 폴더 이름이 _ 로 시작하는 private folder 라 라우팅되지 않는다 → /admin/leads 는 404.
//    상담 신청의 DB 저장을 끄면서 숨겼다(코드는 보관). 되살리려면 폴더 이름의 _ 를 빼고 AdminTabs 에 탭을 다시 넣는다.
//
//  · 서버 컴포넌트. 접근 제어는 requireAdmin() 한 줄(ADMIN_EMAILS) — 권한이 없으면 404.
//  · 1차는 보기 전용: 채널별 방문·문의·전환율 / 캠페인별 문의 / 고객별 최초·마지막 유입 + CSV.
//    계약 상태·금액 칸은 표시만 하고 입력은 2차.
//  · 방문은 attribution_sessions(세션 시작 채널), 문의는 leads(마지막 유효 유입 채널). 자체 수집 기준이라 GA4 와 다를 수 있다.
//  · 기간 필터: ?range=today|7d|30d|custom&from=YYYY-MM-DD&to=YYYY-MM-DD (KST, 기본 7일)
// ─────────────────────────────────────────────────────────────────────────────

import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "../_lib/guard";
import { kstDateTime, maskPhone, formatPhone, num, won } from "../_lib/format";
import {
  resolvePeriod,
  loadSessions,
  loadLeads,
  byChannel,
  byCampaign,
  channelLabel,
  STATUS_LABEL,
} from "../_lib/leads";
import AdminTabs from "../_components/AdminTabs";
import PhoneCell from "../PhoneCell";

export const metadata: Metadata = {
  title: { absolute: "유입·상담 | 관리자 | 더그로우컴퍼니" },
  robots: { index: false, follow: false },
};

const GREEN = "#22B573";
/** 화면에 그리는 고객 목록 최대 건수 — 전체는 CSV */
const LIST_LIMIT = 200;

const pct = (r: number | null) => (r === null ? "-" : r.toFixed(1) + "%");
const touchText = (ch: string | null, campaign: string | null) =>
  channelLabel(ch) + (campaign ? ` · ${campaign}` : "");

export default async function LeadsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const ctx = await requireAdmin();
  const sp = await searchParams;
  const period = resolvePeriod(sp.range, sp.from, sp.to);

  const [s, l] = await Promise.all([loadSessions(ctx, period), loadLeads(ctx, period)]);
  const issues = [s.error, l.error].filter(Boolean) as string[];

  const channels = byChannel(s.rows, l.rows);
  const campaigns = byCampaign(s.rows, l.rows);
  const totalSessions = s.rows.length;
  const totalVisitors = new Set(s.rows.map((r) => r.visitor_id)).size;
  const totalLeads = l.rows.length;
  const totalRate = totalSessions > 0 ? (totalLeads / totalSessions) * 100 : null;
  const maxLeads = Math.max(1, ...channels.map((c) => c.leads));

  const card = "rounded-2xl border border-white/10 bg-[#141414] p-5";
  const chip = (on: boolean) =>
    "rounded-full border px-4 py-2 text-[13px] font-bold transition-colors " +
    (on ? "border-[#22B573] bg-[#22B573] text-white" : "border-white/15 text-gray-300 hover:border-white/40 hover:text-white");
  const th = "px-3 py-2.5 font-bold";
  const exportHref =
    period.key === "custom"
      ? `/admin/leads/export?range=custom&from=${period.fromKey}&to=${period.toKey}`
      : `/admin/leads/export?range=${period.key}`;
  const shown = l.rows.slice(0, LIST_LIMIT);

  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-6">
          <h1 className="text-2xl font-black sm:text-3xl">관리자 대시보드</h1>
          <p className="mt-1.5 text-sm text-gray-400">{ctx.email} · 모든 시각은 KST 기준입니다</p>
        </header>
        <AdminTabs active="notify" />

        {!ctx.usingServiceRole && (
          <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-relaxed text-amber-200">
            <b className="font-bold">SUPABASE_SERVICE_ROLE_KEY 가 설정되지 않았습니다.</b>
            <br />
            상담 신청·유입 테이블은 service role 로만 읽을 수 있어 지금은 비어 있습니다.
          </div>
        )}
        {issues.length > 0 && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm leading-relaxed text-red-200">
            <b className="font-bold">조회에 실패했습니다.</b>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {issues.map((m) => (
                <li key={m} className="break-all">
                  {m}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[12px] text-red-300">
              테이블이 아직 없다면 supabase/migrations/20261225_lead_attribution.sql 을 먼저 적용해주세요.
            </p>
          </div>
        )}
        {(s.truncated || l.truncated) && (
          <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            데이터가 너무 많아 일부만 집계했습니다. 기간을 줄여서 보세요.
          </div>
        )}

        {/* 기간 */}
        <section className={`${card} mb-6`}>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="기간 필터">
            <Link href="/admin/leads?range=today" className={chip(period.key === "today")}>
              오늘
            </Link>
            <Link href="/admin/leads?range=7d" className={chip(period.key === "7d")}>
              7일
            </Link>
            <Link href="/admin/leads?range=30d" className={chip(period.key === "30d")}>
              30일
            </Link>
          </div>
          <form method="get" action="/admin/leads" className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="range" value="custom" />
            <label className="text-[12px] font-bold text-gray-400">
              시작
              <input
                type="date"
                name="from"
                required
                defaultValue={period.fromKey}
                className="mt-1 block rounded-lg border border-white/15 bg-black px-3 py-2 text-[14px] text-white"
              />
            </label>
            <label className="text-[12px] font-bold text-gray-400">
              끝
              <input
                type="date"
                name="to"
                required
                defaultValue={period.toKey}
                className="mt-1 block rounded-lg border border-white/15 bg-black px-3 py-2 text-[14px] text-white"
              />
            </label>
            <button
              type="submit"
              className={chip(period.key === "custom")}
            >
              직접 조회
            </button>
          </form>
          <p className="mt-3 text-[12px] text-gray-500">
            {period.fromKey} ~ {period.toKey} (KST)
          </p>
        </section>

        {/* 요약 */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["방문(세션)", num(totalSessions)],
            ["방문자", num(totalVisitors)],
            ["상담 신청", num(totalLeads)],
            ["전환율", pct(totalRate)],
          ].map(([label, value]) => (
            <div key={label} className={card}>
              <p className="text-[12px] font-bold text-gray-400">{label}</p>
              <p className="mt-2 text-3xl font-black" style={{ color: GREEN }}>
                {value}
              </p>
            </div>
          ))}
        </section>

        {/* 채널별 */}
        <section className={`${card} mt-6`}>
          <h2 className="text-lg font-black">채널별 방문·문의·전환율</h2>
          <p className="mt-1 mb-4 text-[12px] leading-relaxed text-gray-500">
            방문은 세션이 시작된 채널, 문의는 신청 시점의 마지막 유효 유입 채널 기준입니다. 자체 수집 기준이라 GA4 수치와 다를 수 있습니다.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/10 text-[12px] text-gray-400">
                  <th className={th}>채널</th>
                  <th className={`${th} text-right`}>방문</th>
                  <th className={`${th} hidden text-right sm:table-cell`}>방문자</th>
                  <th className={`${th} text-right`}>문의</th>
                  <th className={`${th} text-right`}>전환율</th>
                </tr>
              </thead>
              <tbody>
                {channels.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-10 text-center text-gray-500">
                      이 기간에 쌓인 데이터가 없습니다.
                    </td>
                  </tr>
                ) : (
                  channels.map((c) => (
                    <tr key={c.channel} className="border-b border-white/5">
                      <td className="px-3 py-2.5">
                        <div className="font-bold">{channelLabel(c.channel)}</div>
                        <div className="mt-1 h-1 w-full max-w-[160px] rounded bg-white/10">
                          <div className="h-1 rounded" style={{ width: `${(c.leads / maxLeads) * 100}%`, backgroundColor: GREEN }} />
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{num(c.sessions)}</td>
                      <td className="hidden px-3 py-2.5 text-right tabular-nums text-gray-300 sm:table-cell">{num(c.visitors)}</td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums">{num(c.leads)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{pct(c.rate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 캠페인별 */}
        <section className={`${card} mt-6`}>
          <h2 className="text-lg font-black">캠페인별 문의</h2>
          <p className="mt-1 mb-4 text-[12px] leading-relaxed text-gray-500">
            utm_campaign 기준입니다. 광고 채널인데 캠페인이 비어 있으면 &quot;(캠페인 없음)&quot;으로 보입니다. UTM 누락 점검용입니다.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/10 text-[12px] text-gray-400">
                  <th className={th}>캠페인</th>
                  <th className={th}>채널</th>
                  <th className={`${th} text-right`}>방문</th>
                  <th className={`${th} text-right`}>문의</th>
                  <th className={`${th} text-right`}>전환율</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-10 text-center text-gray-500">
                      캠페인(UTM)이 있는 유입이 아직 없습니다.
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => (
                    <tr key={c.channel + c.campaign} className="border-b border-white/5 align-top">
                      <td className="break-all px-3 py-2.5 font-bold">{c.campaign}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-gray-300">{channelLabel(c.channel)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{num(c.sessions)}</td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums">{num(c.leads)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{pct(c.rate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 고객별 */}
        <section className={`${card} mt-6 mb-10`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">고객별 최초·마지막 유입</h2>
            <a href={exportHref} className="rounded-full px-4 py-2 text-[13px] font-bold text-white" style={{ backgroundColor: GREEN }}>
              CSV 다운로드
            </a>
          </div>
          {l.rows.length > LIST_LIMIT && (
            <p className="mb-3 rounded-lg bg-white/5 px-3 py-2 text-[12px] text-gray-400">
              최근 {num(LIST_LIMIT)}건만 표시합니다. 전체 명단은 CSV 다운로드를 이용해주세요.
            </p>
          )}

          {/* 모바일: 카드 */}
          <ul className="space-y-3 md:hidden">
            {shown.length === 0 ? (
              <li className="py-10 text-center text-[13px] text-gray-500">이 기간에 접수된 신청이 없습니다.</li>
            ) : (
              shown.map((r) => (
                <li key={r.id} className="rounded-xl border border-white/10 bg-black/30 p-4 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{r.name}</span>
                    <span className="text-[12px] text-gray-400">{kstDateTime(r.created_at)}</span>
                  </div>
                  <div className="mt-1">
                    <PhoneCell masked={maskPhone(r.phone)} full={formatPhone(r.phone)} />
                  </div>
                  <dl className="mt-2 space-y-1.5 text-gray-300">
                    <div>
                      <dt className="text-[11px] text-gray-500">최초 유입</dt>
                      <dd className="break-all">{touchText(r.first_channel, r.first_campaign)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-gray-500">마지막 유입</dt>
                      <dd className="break-all">{touchText(r.last_channel, r.last_campaign)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-gray-500">신청 페이지</dt>
                      <dd className="break-all">
                        {r.form_source} · {r.page_path || "-"}
                      </dd>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <dt className="text-[11px] text-gray-500">상태</dt>
                        <dd>{STATUS_LABEL[r.status] ?? r.status}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-gray-500">계약금액</dt>
                        <dd>{r.contract_amount != null ? won(r.contract_amount) : "-"}</dd>
                      </div>
                    </div>
                  </dl>
                </li>
              ))
            )}
          </ul>

          {/* PC·태블릿: 표 */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/10 text-[12px] text-gray-400">
                  <th className={th}>접수일</th>
                  <th className={th}>성함</th>
                  <th className={th}>연락처</th>
                  <th className={th}>신청 페이지</th>
                  <th className={th}>최초 유입</th>
                  <th className={th}>마지막 유입</th>
                  <th className={th}>상태</th>
                  <th className={`${th} text-right`}>계약금액</th>
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-10 text-center text-gray-500">
                      이 기간에 접수된 신청이 없습니다.
                    </td>
                  </tr>
                ) : (
                  shown.map((r) => (
                    <tr key={r.id} className="border-b border-white/5 align-top hover:bg-white/[0.03]">
                      <td className="whitespace-nowrap px-3 py-2.5 text-gray-300">{kstDateTime(r.created_at)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-bold">{r.name}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <PhoneCell masked={maskPhone(r.phone)} full={formatPhone(r.phone)} />
                      </td>
                      <td className="px-3 py-2.5 text-gray-300">
                        <div>{r.form_source}</div>
                        <div className="break-all text-[12px] text-gray-500">{r.page_path || "-"}</div>
                      </td>
                      <td className="break-all px-3 py-2.5 text-gray-300">{touchText(r.first_channel, r.first_campaign)}</td>
                      <td className="break-all px-3 py-2.5 text-gray-300">{touchText(r.last_channel, r.last_campaign)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{STATUS_LABEL[r.status] ?? r.status}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                        {r.contract_amount != null ? won(r.contract_amount) : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12px] text-gray-500">계약 상태·금액 입력은 다음 단계에서 추가됩니다.</p>
        </section>
      </div>
    </main>
  );
}
