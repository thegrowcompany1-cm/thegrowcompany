"use client";

// 검색·유입 탭 — 검색어(서치콘솔) · 자연검색 유입 · AI 검색 유입
// 데이터: 기간 리포트(report, GaDashboard 가 불러온 것) + 서치콘솔(/api/admin/gsc, 이 탭을 열 때만 호출)

import { memo, useMemo } from "react";
import {
  GSC_OPP_MIN_IMPRESSIONS,
  GSC_OPP_POS_MAX,
  GSC_OPP_POS_MIN,
  type GscReport,
  type LandingRow,
  type ReportPayload,
} from "@/lib/gaTypes";
import { VERDICT_LABEL, aiInsight, judgeLanding, landingInsight, searchInsight } from "@/lib/gaInsights";
import { BarNum, Empty, ErrBox, Insight, Skel, mmss, num, pct } from "./ga-shared";
import { useGaData } from "./useGaData";

function Badge({ row }: { row: LandingRow }) {
  const v = judgeLanding(row.avgEngagementSec, row.sessions);
  return <span className={`ga-badge ${v}`}>{VERDICT_LABEL[v]}</span>;
}

/** 랜딩 표의 한 행 — 선택이 바뀔 때 선택이 바뀐 두 행만 다시 그리도록 분리·메모한다 (행마다 막대·배지 포함 43행을 매번 다시 그리지 않는다) */
const LandingRowView = memo(function LandingRowView({ r, maxS, sumS, link, sel, onPickRow, onIntent }: { r: LandingRow; maxS: number; sumS: number; link: boolean; sel: boolean; onPickRow?: (path: string) => void; onIntent?: (path: string | null, delay: number) => void }) {
  return (
    <tr
      className={(link ? "is-link" : "") + (sel ? " is-selected" : "")}
      {...(link
        ? {
            tabIndex: 0,
            role: "button",
            "aria-pressed": sel,
            onClick: () => onPickRow?.(r.landing),
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPickRow?.(r.landing);
              }
            },
            // 고르기 직전의 신호(마우스 머무름·키보드 포커스·누르는 순간)에 그 랜딩의 상세만 미리 받는다
            onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && onIntent?.(r.landing, 140),
            onPointerLeave: () => onIntent?.(null, 0),
            onPointerDown: () => onIntent?.(r.landing, 0),
            onFocus: () => onIntent?.(r.landing, 0),
          }
        : {})}
    >
      <td title={r.landing}>{r.landing}</td>
      <td className="is-key"><BarNum value={r.sessions} max={maxS} sum={sumS} /></td>
      <td>{num(r.engagedSessions)}</td>
      <td>{pct(r.engagementRate)}</td>
      <td>{mmss(r.avgEngagementSec)}</td>
      <td>{num(r.keyEvents)}</td>
      <td><Badge row={r} /></td>
    </tr>
  );
});

function LandingTable({ rows, empty, selected, tracked, onPickRow, onIntent }: { rows: LandingRow[]; empty: string; selected?: string; tracked?: ReadonlySet<string>; onPickRow?: (path: string) => void; onIntent?: (path: string | null, delay: number) => void }) {
  if (!rows.length) return <Empty hint="기간을 넓히면 더 많은 데이터가 보입니다">{empty.replace(/[.]$/, "")}</Empty>;
  const maxS = Math.max(0, ...rows.map((r) => r.sessions));
  const sumS = rows.reduce((s, r) => s + r.sessions, 0);
  return (
    <div className="ga-table-wrap">
      <table className="ga-table">
        <thead>
          <tr>
            <th>처음 본 페이지</th><th>방문</th><th>관심 방문</th><th>관심 비율</th><th>평균 머문 시간</th><th>문의·결제</th><th>판정</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <LandingRowView key={r.landing} r={r} maxS={maxS} sumS={sumS} link={!!tracked?.has(r.landing)} sel={selected === r.landing} onPickRow={onPickRow} onIntent={onIntent} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 검색 평균 순위 — 3위 이내 강조, 10위 이내 보통, 그 밖은 흐리게 (표현만 다르고 값은 그대로) */
function RankPos({ v }: { v: number }) {
  return <span className={"ga-rank " + (v <= 3 ? "top" : v <= 10 ? "mid" : "low")}>{v.toFixed(1)}위</span>;
}

const BADGE_GUIDE = "판정: 한 번 방문에 평균 20초 이상 머물면 좋음 · 10~20초 보통 · 10초 미만 개선 필요 · 방문이 10건 미만이면 표본 적음";
const GA_TERMS = "방문 = 사이트에 들어온 횟수 · 관심 비율 = 10초 이상 머물렀거나 문의 등을 했거나 2쪽 이상 본 방문의 비율 · 문의·결제 = GA에 핵심 행동으로 등록된 횟수(상담 신청 포함)";
const GSC_TERMS = "노출 = 검색결과에 보인 횟수 · 클릭 = 눌러서 들어온 횟수 · 클릭률 = 클릭 ÷ 노출 · 평균 순위 = 숫자가 작을수록 위쪽";

// ── 검색·SEO ─────────────────────────────────────────────────────────────────
function SearchTabImpl({ report, from, to }: { report: ReportPayload; from: string; to: string }) {
  const gscRes = useGaData<GscReport>(`/api/admin/gsc?from=${from}&to=${to}`, { staleMs: 5 * 60_000, netMsg: "네트워크 오류로 서치콘솔 데이터를 불러오지 못했습니다." });
  const gsc = gscRes.data;
  const gscErr = gscRes.error;

  const maxOpp = Math.max(0, ...(gsc?.opportunities ?? []).map((r) => r.impressions));
  const maxQ = Math.max(0, ...(gsc?.queries ?? []).map((r) => r.clicks));
  const maxP = Math.max(0, ...(gsc?.pages ?? []).map((r) => r.clicks));
  const maxOrg = Math.max(0, ...report.organic.sources.map((s) => s.sessions));
  const sumOpp = (gsc?.opportunities ?? []).reduce((a, r) => a + r.impressions, 0);
  const sumQ = (gsc?.queries ?? []).reduce((a, r) => a + r.clicks, 0);
  const sumP = (gsc?.pages ?? []).reduce((a, r) => a + r.clicks, 0);
  const sumOrg = report.organic.sources.reduce((a, s) => a + s.sessions, 0);
  const oppKeys = useMemo(() => new Set((gsc?.opportunities ?? []).map((o) => o.key)), [gsc]);
  const MAIN_ENGINES = ["google", "naver", "daum", "bing"];

  return (
    <div>
      <section className="ga-card">
        <h2 className="ga-h">사람들이 검색한 말 (구글 서치콘솔) <span className="ga-sub">{gsc ? `· ${gsc.startDate} ~ ${gsc.endDate} (1시간 캐시)` : ""}</span></h2>
        {gsc?.delayed && <p className="ga-notice" role="note">서치콘솔은 약 2~3일 지연됩니다 — 선택한 기간의 끝 며칠은 숫자가 비어 있거나 작게 보일 수 있습니다.</p>}
        {gscErr ? (
          <ErrBox title="서치콘솔 데이터를 불러오지 못했습니다" err={gscErr} />
        ) : !gsc ? (
          <Skel h={120} />
        ) : (
          <>
            <Insight text={searchInsight(gsc.opportunities)} />
            <p className="ga-sub" style={{ margin: "0 0 10px" }}>{GSC_TERMS}</p>

            <h3 className="ga-kpi-l" style={{ margin: "6px 0 8px" }}>
              손볼 만한 검색어 <span className="ga-sub">노출 {GSC_OPP_MIN_IMPRESSIONS} 이상 · 순위 {GSC_OPP_POS_MIN}~{GSC_OPP_POS_MAX}위 — 조금만 올리면 방문이 늘어나는 검색어</span>
            </h3>
            {gsc.opportunities.length === 0 ? (
              <Empty hint="기간을 넓히면 더 많은 데이터가 보입니다">조건에 맞는 검색어가 아직 없습니다</Empty>
            ) : (
              <div className="ga-table-wrap" style={{ marginBottom: 18 }}>
                <table className="ga-table">
                  <thead><tr><th>검색어</th><th>노출</th><th>클릭</th><th>클릭률</th><th>평균 순위</th></tr></thead>
                  <tbody>
                    {gsc.opportunities.map((r) => (
                      <tr key={r.key} className="is-opp">
                        <td title={r.key}>{r.key}</td>
                        <td className="is-key"><BarNum value={r.impressions} max={maxOpp} sum={sumOpp} /></td>
                        <td>{num(r.clicks)}</td>
                        <td>{pct(r.ctr)}</td>
                        <td><RankPos v={r.position} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="ga-kpi-l" style={{ margin: "6px 0 8px" }}>검색어 Top 50</h3>
            <div className="ga-table-wrap">
              <table className="ga-table">
                <thead><tr><th>검색어</th><th>클릭</th><th>노출</th><th>클릭률</th><th>평균 순위</th></tr></thead>
                <tbody>
                  {gsc.queries.map((r) => (
                    <tr key={r.key} className={oppKeys.has(r.key) ? "is-opp" : undefined}>
                      <td title={r.key}>{r.key}</td>
                      <td className="is-key"><BarNum value={r.clicks} max={maxQ} sum={sumQ} /></td>
                      <td>{num(r.impressions)}</td>
                      <td>{pct(r.ctr)}</td>
                      <td><RankPos v={r.position} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {gsc && (
        <section className="ga-card">
          <h2 className="ga-h">페이지별 Top 30</h2>
          <div className="ga-table-wrap">
            <table className="ga-table">
              <thead><tr><th>페이지</th><th>클릭</th><th>노출</th><th>클릭률</th><th>평균 순위</th></tr></thead>
              <tbody>
                {gsc.pages.map((r) => (
                  <tr key={r.key}>
                    <td title={r.key}>{r.key.replace(/^https?:\/\/[^/]+/, "") || "/"}</td>
                    <td className="is-key"><BarNum value={r.clicks} max={maxP} sum={sumP} /></td>
                    <td>{num(r.impressions)}</td>
                    <td>{pct(r.ctr)}</td>
                    <td><RankPos v={r.position} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="ga-card">
        <h2 className="ga-h">검색결과에서 들어온 방문 (GA) <span className="ga-sub">· 구글·네이버 등 광고가 아닌 검색</span></h2>
        <p className="ga-sub" style={{ margin: "0 0 10px" }}>{GA_TERMS}</p>
        <h3 className="ga-kpi-l" style={{ margin: "0 0 8px" }}>검색엔진별</h3>
        {report.organic.sources.length === 0 ? (
          <Empty hint="기간을 넓히면 더 많은 데이터가 보입니다">이 기간의 자연검색 유입이 없습니다</Empty>
        ) : (
          <div className="ga-table-wrap" style={{ marginBottom: 18 }}>
            <table className="ga-table">
              <thead><tr><th>검색엔진</th><th>방문</th><th>관심 비율</th></tr></thead>
              <tbody>
                {[...report.organic.sources]
                  .sort((a, b) => Number(MAIN_ENGINES.includes(b.source)) - Number(MAIN_ENGINES.includes(a.source)) || b.sessions - a.sessions)
                  .map((s) => (
                    <tr key={s.source}>
                      <td>{s.source}</td>
                      <td className="is-key"><BarNum value={s.sessions} max={maxOrg} sum={sumOrg} /></td>
                      <td>{pct(s.engagementRate)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
        <h3 className="ga-kpi-l" style={{ margin: "0 0 8px" }}>검색으로 들어와 처음 본 페이지 Top 20</h3>
        <Insight text={landingInsight(report.organic.landings, "검색 유입 페이지")} />
        <LandingTable rows={report.organic.landings} empty="이 기간의 검색 유입 페이지 데이터가 없습니다." />
        <p className="ga-sub" style={{ marginTop: 10 }}>{BADGE_GUIDE}</p>
      </section>
    </div>
  );
}

// ── AI 유입(AEO) ─────────────────────────────────────────────────────────────
function AiTabImpl({ report }: { report: ReportPayload }) {
  const { sources, landings } = report.ai;
  const maxAi = Math.max(0, ...sources.map((s) => s.sessions));
  const sumAi = sources.reduce((a, s) => a + s.sessions, 0);
  return (
    <div>
      <section className="ga-card">
        <h2 className="ga-h">AI 검색에서 들어온 방문 <span className="ga-sub">· ChatGPT · Perplexity · Gemini · Copilot · Claude · 뤼튼</span></h2>
        <p className="ga-sub" style={{ margin: "0 0 10px" }}>{GA_TERMS}</p>
        <Insight text={aiInsight(sources)} />
        {sources.length === 0 ? (
          <Empty hint="기간을 넓히면 더 많은 데이터가 보입니다">이 기간에 AI 검색에서 들어온 방문이 없습니다</Empty>
        ) : (
          <div className="ga-table-wrap">
            <table className="ga-table">
              <thead><tr><th>유입처</th><th>방문</th><th>방문자</th><th>관심 비율</th><th>평균 방문 시간</th><th>문의·결제</th></tr></thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.source}>
                    <td>{s.source}</td>
                    <td className="is-key"><BarNum value={s.sessions} max={maxAi} sum={sumAi} /></td>
                    <td>{num(s.users)}</td>
                    <td>{pct(s.engagementRate)}</td>
                    <td>{mmss(s.avgSessionDuration)}</td>
                    <td>{num(s.keyEvents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="ga-card">
        <h2 className="ga-h">AI 검색으로 들어와 처음 본 페이지</h2>
        <Insight text={landingInsight(landings, "AI 유입 페이지")} />
        <LandingTable rows={landings} empty="이 기간의 AI 유입 페이지 데이터가 없습니다." />
        <p className="ga-sub" style={{ marginTop: 10 }}>{BADGE_GUIDE}</p>
      </section>
    </div>
  );
}

// 숨겨 둔 탭을 다시 열 때, 같은 데이터면 다시 그리지 않는다 (props 가 같으면 렌더 생략)
export const SearchTab = memo(SearchTabImpl);
export const AiTab = memo(AiTabImpl);
