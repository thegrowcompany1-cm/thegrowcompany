// /admin 첫 화면 — 사업별 광고비 · DB · CPA (월 단위). 시안: docs/design/ad-dashboard.html
// 서버 컴포넌트. 데이터는 호출한 쪽이 loadAdDashboard() 로 만들어 넘긴다.

import Link from "next/link";
import { kstDateTime } from "../_lib/format";
import { cpa, type AdData, type AdIssue, type AdParams } from "../_lib/adDashboard";
import AdminTabs from "./AdminTabs";
import MetaRefreshButton from "./MetaRefreshButton";
import AdTrendTable from "./AdTrendTable";

const ISSUE_TITLE: Record<AdIssue["kind"], string> = {
  token: "메타 토큰이 만료되었거나 유효하지 않습니다",
  permission: "광고 계정에 접근할 권한이 없습니다",
  rate: "메타 호출 한도에 걸렸습니다",
  network: "메타 서버에 연결하지 못했습니다",
  other: "메타에서 데이터를 불러오지 못했습니다",
  fx: "환율을 불러오지 못했습니다",
};
const ISSUE_HELP: Record<AdIssue["kind"], string> = {
  token: "비즈니스 설정에서 시스템 사용자 토큰을 새로 발급해 Vercel 의 META_SYSTEM_TOKEN 을 교체해 주세요.",
  permission: "시스템 사용자에게 이 광고 계정을 자산으로 연결(권한 ads_read)했는지 확인해 주세요.",
  rate: "잠시 뒤 새로고침해 주세요. 캐시가 1시간 유지됩니다.",
  network: "잠시 뒤 새로고침해 주세요.",
  other: "아래 메시지를 확인해 주세요.",
  fx: "달러 계정은 환율 없이 원화로 바꿀 수 없어 합계에서 뺐습니다. 잠시 뒤 새로고침해 주세요.",
};

const won = (n: number) => Math.round(n).toLocaleString("ko-KR");
const usd = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Unit({ children }: { children: React.ReactNode }) {
  return <span className="ml-0.5 text-[14px]">{children}</span>;
}

export default function AdDashboard({ data, params, email }: { data: AdData; params: AdParams; email: string }) {
  const head = (
    <header className="mb-6">
      <h1 className="text-2xl font-black sm:text-3xl">관리자 대시보드</h1>
      <p className="mt-1.5 text-sm text-gray-400">{email} · 모든 시각은 KST 기준입니다</p>
    </header>
  );

  if (!data.configured) {
    return (
      <main className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-white sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-6xl">
          {head}
          <AdminTabs active="marketing" />
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm leading-relaxed text-amber-200">
            <b className="font-bold">메타 광고 연동 설정이 아직 없습니다.</b>
            <p className="mt-2">Vercel 환경변수에 아래 값을 넣고 다시 배포해 주세요.</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {data.missing.map((m) => (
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

  const d = data;
  const sel = 5; // 선택한 달은 항상 마지막 칸
  const dbReady = d.sheet.ok;
  const partial = d.excluded.length > 0;
  const spendSel = d.businesses.map((b) => b.spend[sel]);
  const totalSpend = spendSel.reduce((a, v) => a + v, 0) + d.otherSpend[sel];
  const totalUsd = d.businesses.reduce((a, b) => a + b.usd[sel], 0) + d.otherUsd[sel];
  const totalDb = dbReady ? d.businesses.reduce((a, b) => a + (b.db[sel] ?? 0), 0) : null;
  const unmapped = d.otherSpend[sel];
  // CPA 는 사업 4개 광고비만으로 계산한다. 미분류 광고비에는 짝이 되는 DB 가 없다.
  const totalCpa = cpa(totalSpend - unmapped, totalDb);
  const href = (m: string) => (m === d.today.slice(0, 7) ? "/admin" : `/admin?month=${m}`);
  const fetchedLabel = d.fetchedAt ? `마지막 조회 ${kstDateTime(new Date(d.fetchedAt))} · 1시간 캐시` : "아직 조회되지 않았습니다";
  const dash = <span className="text-[#B8BDC6]">-</span>;

  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        {head}
        <AdminTabs active="marketing" />

        {d.issues.map((i) => (
          <div key={(i.accountId ?? "") + i.kind + i.message} className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm leading-relaxed text-red-200">
            <b className="font-bold">
              {ISSUE_TITLE[i.kind]}
              {i.accountId && <span className="ml-1 font-normal text-red-300">· 계정 ID {i.accountId} 는 건너뛰었습니다</span>}
            </b>
            <p className="mt-1">{ISSUE_HELP[i.kind]}</p>
            <p className="mt-1 break-all text-[12px] text-red-300">{i.message}</p>
          </div>
        ))}
        {d.warnings.map((w) => (
          <div key={w} className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-relaxed text-amber-200">
            {w}
          </div>
        ))}

        <div className="mb-4 flex justify-end">
          <MetaRefreshButton params={params} fetchedLabel={fetchedLabel} />
        </div>

        {/* 시안 영역 — 밝은 바탕 */}
        <div className="flex flex-col gap-[22px] rounded-2xl bg-[#F4F5F7] p-4 text-[#15181E] sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[13px] text-[#5B6270]">광고비는 메타, DB 수는 구글 시트 기준 · 원화 환산</p>
              <h2 className="mt-1 text-[24px] font-black tracking-[-0.5px] sm:text-[28px]">{d.monthLabel} 광고비 · DB · CPA</h2>
            </div>
            <div className="flex items-center gap-2">
              <Link href={href(d.prevMonth)} aria-label="이전 달" className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E6E8EC] bg-white text-[16px]">
                ‹
              </Link>
              <span className="px-1.5 text-[15px] font-bold">{Number(d.month.slice(5, 7))}월</span>
              {d.nextMonth ? (
                <Link href={href(d.nextMonth)} aria-label="다음 달" className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E6E8EC] bg-white text-[16px]">
                  ›
                </Link>
              ) : (
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E6E8EC] bg-white text-[16px] text-[#B8BDC6]">
                  ›
                </span>
              )}
            </div>
          </div>

          {!d.sheet.ok && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-900">
              <b className="font-bold">DB 수를 불러오지 못해 DB와 CPA는 -로 표시합니다.</b>
              <p className="mt-1">{d.sheet.message}</p>
              {d.sheet.reason === "not-configured" && <p className="mt-1 text-amber-800">docs/apps-script/db-stats.gs 웹앱을 배포한 뒤 두 환경변수를 넣고 다시 배포해 주세요.</p>}
            </div>
          )}
          {d.sheet.ok && d.sheet.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-900">
              <b className="font-bold">시트 집계에서 확인할 것이 있습니다</b>
              <ul className="mt-1 list-disc pl-5">
                {d.sheet.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 전체 */}
          <section className="flex flex-wrap items-center gap-x-14 gap-y-6 rounded-2xl bg-[#15181E] px-[26px] py-[22px] text-white">
            <div>
              <p className="text-[13px] text-[#B8BDC6]">
                전체 광고비
                {partial && <span className="ml-2 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">일부 계정 제외</span>}
              </p>
              <p className="mt-1.5 text-[30px] font-black">
                {won(totalSpend)}
                <Unit>원</Unit>
              </p>
              {unmapped > 0 && <p className="mt-1 text-[12px] text-[#B8BDC6]">미분류 {won(unmapped)}원 포함</p>}
            </div>
            <div>
              <p className="text-[13px] text-[#B8BDC6]">전체 DB</p>
              <p className="mt-1.5 text-[30px] font-black">
                {totalDb === null ? "-" : totalDb}
                {totalDb !== null && <Unit>건</Unit>}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-[#B8BDC6]">전체 CPA (DB 1건당 광고비)</p>
              <p className="mt-1.5 text-[30px] font-black">
                {totalCpa === null ? "-" : won(totalCpa)}
                {totalCpa !== null && <Unit>원</Unit>}
              </p>
            </div>
            <p className="text-[12px] leading-relaxed text-[#B8BDC6] sm:ml-auto sm:text-right">
              {totalUsd > 0 && <>{usd(totalUsd)}(달러 계정) · </>}
              {d.fx ? (
                <>
                  환율 {won(d.fx.rate)}원 적용
                  <br />
                  기준일 {d.fx.asOf} · 날짜별 환율
                </>
              ) : (
                "달러 계정 없음"
              )}
            </p>
          </section>

          {/* 사업별 카드 */}
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}>
            {d.businesses.map((b) => {
              const db = b.db[sel];
              const c = cpa(b.spend[sel], db);
              return (
                <div key={b.key} className="flex flex-col gap-4 rounded-2xl border border-[#E6E8EC] bg-white px-[22px] py-5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                    <h3 className="text-[17px] font-bold">{b.label}</h3>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#5B6270]">광고비</p>
                    <p className="mt-1 text-[28px] font-black">
                      {won(b.spend[sel])}
                      <span className="ml-0.5 text-[14px]">원</span>
                    </p>
                    {b.usd[sel] > 0 && <p className="mt-0.5 text-[12px] text-[#5B6270]">{usd(b.usd[sel])}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-3 border-t border-[#EEF0F3] pt-3.5">
                    <div>
                      <p className="text-[12px] text-[#5B6270]">DB 수</p>
                      <p className="mt-1 text-[18px] font-bold">{db === null ? dash : `${db}건`}</p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#5B6270]">CPA</p>
                      <p className="mt-1 text-[18px] font-bold">{c === null ? dash : `${won(c)}원`}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="-mt-2 text-[12px] text-[#5B6270]">
            진단 등 새 사업은 lib/adBusinessMap.ts 에 이름 규칙만 추가하면 카드가 하나 더 생깁니다. 사업에 묶이지 않은 캠페인은 표 아래 "미분류"로 따로 보여 줍니다.
          </p>

          <AdTrendTable
            months={d.months.map((m) => m.label)}
            rows={d.businesses.map((b) => ({ key: b.key, label: b.label, color: b.color, spend: b.spend, db: b.db }))}
            other={d.otherSpend}
            dbReady={dbReady}
            partial={partial}
          />

          {d.unclassified.length > 0 && (
            <section className="rounded-2xl border border-[#E6E8EC] bg-white px-[22px] py-5">
              <h3 className="text-[15px] font-bold">미분류 캠페인 · {d.monthLabel}</h3>
              <p className="mt-1 text-[12px] text-[#5B6270]">캠페인 이름에 사업 낱말이 없거나 두 사업 낱말이 함께 있어 사업에 묶지 못했습니다. 전체 광고비에는 포함됩니다.</p>
              <ul className="mt-3 divide-y divide-[#EEF0F3] text-[14px]">
                {d.unclassified.map((u) => (
                  <li key={u.accountId + u.name} className="flex items-start justify-between gap-4 py-2.5">
                    <span className="min-w-0 break-words">
                      {u.name}
                      <span className="ml-2 text-[11px] text-[#8A909B]">계정 {u.accountId}</span>
                    </span>
                    <span className="shrink-0 font-bold tabular-nums">{won(u.spend)}원</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
