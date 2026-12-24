"use client";

// ─────────────────────────────────────────────────────────────────────────────
// 섹션 도달·이탈 탭 — 페이지별로 어디까지 읽었는지(섹션 도달) / 어디서 떠났는지(이탈 지점 Top)
//  · 자체 방문 추적(/api/admin/track) 데이터를 기간(from~to) 기준으로 집계한다 (실시간 탭에서 옮김).
//  · 이탈 지점은 60초마다 갱신한다. 탭을 떠나면(언마운트) interval·요청을 정리한다.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useState } from "react";
import { funnelDrop } from "@/lib/gaInsights";
import { SECTION_TRACK_FIX_DATE, TRACK_SECTION_LABEL } from "@/lib/trackSections";
import { BarNum, Empty, ErrBox, Insight, Skel, num, pct, useTabActive } from "./ga-shared";
import { useGaData } from "./useGaData";

type FunnelRes = {
  ok: true;
  days: number;
  paths: { path: string; sessions: number }[];
  path?: string;
  totalSessions?: number;
  rows?: { section: string; sessions: number; direct: number; rate: number }[];
};
type ExitsRes = { ok: true; sessions: number; exited: number; top: { path: string; section: string; count: number }[] };

const FUNNEL_MIN = 30;

/**
 * 퍼널 API 주소 — 목록(path 없음)과 상세(path 있음)가 이 함수 하나로 만들어진다.
 * 서버는 path 가 없으면 경로 목록만, 있어야 섹션 도달 상세(rows)를 주므로 상세 요청에는 path 가 반드시 들어가야 하고,
 * 랜딩 표의 미리 받기·탭 안의 상세 요청이 같은 주소(=같은 캐시 키)를 쓰도록 한 곳에서 만든다.
 */
export const funnelUrl = (from: string, to: string, path?: string) =>
  `/api/admin/track?view=funnel&from=${from}&to=${to}${path ? `&path=${encodeURIComponent(path)}` : ""}`;
const secLabel = (s: string | null) => (s ? (TRACK_SECTION_LABEL[s] ? `${TRACK_SECTION_LABEL[s]}(${s})` : s) : "-");

export default function LandingFunnel({ from, to, pick: extPick, onPick }: { from: string; to: string; pick?: string; onPick?: (path: string) => void }) {
  const periodLabel = from === to ? from : `${from} ~ ${to}`;

  // ── 섹션 도달 퍼널 / 이탈 지점 ──
  // 서버는 path 없이 요청하면 경로 목록만 돌려주고, path 를 줘야 섹션 도달 상세(rows)를 준다.
  // 그래서 ① 목록 요청 → ② 선택한 랜딩(고르지 않았으면 목록의 첫 랜딩)의 상세 요청, 두 요청이 모두 필요하다.
  // 요청은 URL 별로 합쳐지고 캐시되어 같은 경로의 상세는 한 번만 나가며, 응답도 URL 별로 따로 보관되므로
  // 랜딩을 빠르게 바꿔도 늦게 온 이전 응답이 현재 선택을 덮어쓰지 않는다.
  // 랜딩 선택: 위쪽 랜딩 표에서 행을 눌러도(extPick) 바뀌고, 이 카드의 드롭다운으로도 바뀐다
  const [pickLocal, setPickLocal] = useState<string>("");
  const pick = extPick !== undefined ? extPick : pickLocal;
  const setPick = (p: string) => {
    setPickLocal(p);
    onPick?.(p);
  };
  // 선택한 구간(섹션) — 랜딩이 바뀌면 자동으로 해제된다
  const [selSt, setSelSt] = useState<{ path: string; sec: string } | null>(null);
  const active = useTabActive();
  const listRes = useGaData<FunnelRes>(funnelUrl(from, to), { staleMs: 60_000, keepPrevious: true, netMsg: "섹션 도달 데이터를 불러오지 못했습니다." });
  const paths = listRes.data?.paths;
  const funnelPath = pick || paths?.[0]?.path || "";
  const detailRes = useGaData<FunnelRes>(funnelPath ? funnelUrl(from, to, funnelPath) : null, {
    staleMs: 60_000,
    keepPrevious: true,
    netMsg: "섹션 도달 데이터를 불러오지 못했습니다.",
  });
  const funnel = detailRes.data;
  const funnelErr = detailRes.error ?? listRes.error;
  // 선택한 랜딩·기간의 상세를 기다리는 중 (이전 데이터가 보이더라도 "로딩 중"으로 본다)
  const settling = !!funnelPath && (detailRes.loading || detailRes.placeholder);
  const pathList = paths ?? funnel?.paths ?? [];
  const selSec = selSt && selSt.path === funnelPath ? selSt.sec : null;
  const toggleSec = (sec: string) => setSelSt(selSec === sec ? null : { path: funnelPath, sec });

  // 이탈 지점은 60초마다 갱신 (이 탭이 보일 때만)
  const exitsRes = useGaData<ExitsRes>(`/api/admin/track?view=exits&from=${from}&to=${to}`, { staleMs: 30_000, pollMs: 60_000, active, netMsg: "이탈 지점을 불러오지 못했습니다." });
  const exits = exitsRes.data;
  const exitsErr = exitsRes.error;

  const maxExit = Math.max(0, ...(exits?.top ?? []).map((r) => r.count));
  const sumExit = (exits?.top ?? []).reduce((a, r) => a + r.count, 0);
  const selIdx = selSec ? (funnel?.rows ?? []).findIndex((r) => r.section === selSec) : -1;
  const selRow = selIdx >= 0 ? funnel?.rows?.[selIdx] : undefined;
  const selPrev = selIdx > 0 ? funnel?.rows?.[selIdx - 1] : undefined;
  const exitHere = selSec ? exits?.top.find((r) => r.path === funnelPath && r.section === selSec) : undefined;
  const drop = useMemo(() => (funnel?.rows ? funnelDrop(funnel.rows) : null), [funnel]);
  const notReady = [funnelErr, exitsErr].find((e) => e?.code === "TRACK_NOT_READY") ?? null;

  const funnelInsight = drop
    ? `${secLabel(drop.from)} → ${secLabel(drop.to)} 구간에서 ${(drop.drop * 100).toFixed(0)}%p 이탈 — 가장 많이 떠나는 지점입니다`
    : funnel?.rows && funnel.rows.length
      ? "섹션 사이에 뚜렷하게 떠나는 구간이 없습니다"
      : null;

  return (
    <div>
      {notReady && (
        <div style={{ marginTop: 14 }}>
          <ErrBox title="자체 방문 추적 준비 중" err={notReady} />
        </div>
      )}
      {!notReady && (
        <>
          {/* ── 섹션 도달 퍼널 ───────────────────────────────────────── */}
          <section className="ga-card" aria-label="섹션 도달">
            <div className="ga-row">
              <h2 className="ga-h" style={{ margin: 0 }}>페이지 안에서 어디까지 읽었나 <span className="ga-sub">· {periodLabel}</span></h2>
              <span className="ga-fsel">
                <select className="ga-select" aria-label="페이지 선택" value={funnelPath} onChange={(e) => setPick(e.target.value)}>
                  {pathList.map((p) => (
                    <option key={p.path} value={p.path}>{p.path}</option>
                  ))}
                </select>
                {pathList.find((p) => p.path === funnelPath) && (
                  <span className="ga-sub">방문 {num(pathList.find((p) => p.path === funnelPath)!.sessions)}</span>
                )}
                {settling && <span className="ga-sub ga-loading" role="status">불러오는 중</span>}
              </span>
            </div>
            {from < SECTION_TRACK_FIX_DATE && (
              <p className="ga-notice" role="note">
                {SECTION_TRACK_FIX_DATE.replace(/-/g, ".")} 이전 데이터는 화면 높이의 2배가 넘는 긴 섹션이 과소 기록됐습니다 — 이 날짜 이전을 포함한 기간의 긴 섹션(신청 폼 등) 수치는 실제보다 낮게 보일 수 있습니다.
              </p>
            )}
            <p className="ga-sub" style={{ margin: "0 0 8px" }}>줄마다 그 구간까지 내려가서 본 방문의 수와 비율입니다. 숫자가 갑자기 줄어드는 곳이 방문자가 떠나는 지점입니다.</p>
            <Insight text={settling ? null : funnelInsight} />
            {funnelErr && !funnel && !(paths && paths.length) ? (
              funnelErr.code === "TRACK_NOT_READY" ? null : <ErrBox title="섹션 도달 데이터를 불러오지 못했습니다" err={funnelErr} />
            ) : paths && paths.length === 0 ? (
              <Empty hint="방문이 생기면 이 기간 안에서 집계됩니다">추적된 랜딩 방문이 아직 없습니다</Empty>
            ) : !funnel || (settling && !funnel.rows?.length) ? (
              <Skel h={90} />
            ) : !funnel.rows || funnel.rows.length === 0 ? (
              <Empty hint="방문이 생기면 이 기간 안에서 집계됩니다">이 랜딩의 섹션 도달 기록이 아직 없습니다</Empty>
            ) : (
              <div
                className={"ga-fbars" + (funnel.totalSessions !== undefined && funnel.totalSessions < FUNNEL_MIN ? " is-low" : "") + (settling ? " ga-data is-stale" : "") + (selSec ? " has-sel" : "")}
                aria-busy={settling}
              >
                {funnel.totalSessions !== undefined && funnel.totalSessions < FUNNEL_MIN && (
                  <p><span className="ga-warnbadge">표본 적음 ({num(funnel.totalSessions)}방문) — 판단 보류 권장</span></p>
                )}
                {funnel.rows.map((r, i) => {
                  const prev = i > 0 ? funnel.rows![i - 1].rate : null;
                  const dr = prev === null ? null : prev - r.rate;
                  const isDrop = !!drop && drop.index === i;
                  const isWarn = !isDrop && dr !== null && Math.round(dr * 100) >= 20;
                  return (
                    <div
                      className={"ga-fbar" + (isDrop ? " is-drop" : isWarn ? " is-warn" : "") + (selSec === r.section ? " is-sel" : "")}
                      key={r.section}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selSec === r.section}
                      onClick={() => toggleSec(r.section)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleSec(r.section);
                        }
                      }}
                    >
                      <span className="ga-fbar-name" title={r.section}>{TRACK_SECTION_LABEL[r.section] ?? r.section}</span>
                      <span className="ga-fbar-track"><i style={{ width: `${Math.max(2, r.rate * 100)}%` }} /></span>
                      <span className="ga-fbar-r">
                        <span className="ga-fbar-v" title={`직접 기록 ${num(r.direct)}명 (이 섹션을 직접 본 것으로 기록된 방문)`}>도달 {num(r.sessions)}명 · {Math.round(r.rate * 100)}%</span>
                        <span className="ga-fbar-d" title="직전 섹션 대비">
                          {dr === null ? "–" : dr > 0 ? `−${(dr * 100).toFixed(0)}%p` : dr < 0 ? `+${(-dr * 100).toFixed(0)}%p` : "0%p"}
                        </span>
                      </span>
                    </div>
                  );
                })}
                {selRow && (
                  <div className="ga-fdetail" key={selRow.section} role="status">
                    <div className="ga-fd-t">
                      <b>{TRACK_SECTION_LABEL[selRow.section] ?? selRow.section}</b>
                      <span>구간 상세</span>
                      <button type="button" className="ga-fd-x" aria-label="선택 해제" onClick={() => setSelSt(null)}>×</button>
                    </div>
                    <div className="ga-fd-g">
                      <div><small>도달</small><b>{num(selRow.sessions)}명</b><i>{Math.round(selRow.rate * 100)}%</i></div>
                      <div>
                        <small>직전 구간 대비 이탈</small>
                        <b>{selPrev ? `${num(Math.max(0, selPrev.sessions - selRow.sessions))}명` : "–"}</b>
                        <i>{selPrev ? `−${((selPrev.rate - selRow.rate) * 100).toFixed(0)}%p` : "첫 구간"}</i>
                      </div>
                      <div><small>처음부터 누적 이탈</small><b>{num(Math.max(0, (funnel.totalSessions ?? selRow.sessions) - selRow.sessions))}명</b><i>{((1 - selRow.rate) * 100).toFixed(0)}%</i></div>
                      <div>
                        <small>여기서 마지막으로 이탈</small>
                        <b>{exitHere ? `${num(exitHere.count)}건` : "Top 밖"}</b>
                        <i>{exitHere && exits?.exited ? pct(exitHere.count / exits.exited) : ""}</i>
                      </div>
                    </div>
                  </div>
                )}
                <p className="ga-sub">기준: 이 페이지에 들어온 {num(funnel.totalSessions ?? 0)}방문 중 그 섹션 또는 그보다 뒤 섹션을 본 방문 (섹션은 절반 또는 화면 절반 이상 보였을 때 기록) · 빨강 = 직전 대비 가장 크게 떨어진 구간 · 주황 = 20%p 이상 하락 · 구간을 누르면 상세와 이탈 지점 표가 연결됩니다</p>
              </div>
            )}
          </section>

          {/* ── 이탈 지점 ───────────────────────────────────────────── */}
          <section className="ga-card" aria-label="이탈 지점">
            <h2 className="ga-h">이탈 지점 Top <span className="ga-sub">· {periodLabel} · (페이지, 마지막으로 본 섹션) 조합</span></h2>
            {exitsErr && !exits ? (
              exitsErr.code === "TRACK_NOT_READY" ? null : <ErrBox title="이탈 지점을 불러오지 못했습니다" err={exitsErr} />
            ) : !exits ? (
              <Skel h={90} />
            ) : exits.top.length === 0 ? (
              <Empty hint="방문자가 사이트를 떠나면 여기에 쌓입니다">이탈로 집계된 방문이 아직 없습니다</Empty>
            ) : (
              <div className="ga-table-wrap">
                <table className="ga-table">
                  <thead>
                    <tr><th>페이지</th><th>마지막 섹션</th><th>떠난 방문</th><th>비율</th></tr>
                  </thead>
                  <tbody>
                    {exits.top.map((r) => {
                      const linkable = pathList.some((p) => p.path === r.path);
                      const linked = r.path === funnelPath && r.section === selSec;
                      const go = () => {
                        if (r.path === funnelPath) toggleSec(r.section);
                        else {
                          setPick(r.path);
                          setSelSt({ path: r.path, sec: r.section });
                        }
                      };
                      return (
                      <tr
                        key={`${r.path}|${r.section}`}
                        data-section={r.section}
                        className={(linkable ? "is-link" : "") + (linked ? " is-selected" : "")}
                        {...(linkable
                          ? {
                              tabIndex: 0,
                              role: "button",
                              "aria-pressed": linked,
                              onClick: go,
                              onKeyDown: (e: React.KeyboardEvent) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  go();
                                }
                              },
                            }
                          : {})}
                      >
                        <td title={r.path}>{r.path}{linkable && <span className="ga-rowhint">단계 보기 ›</span>}</td>
                        <td>{secLabel(r.section)}</td>
                        <td className="is-key"><BarNum value={r.count} max={maxExit} sum={sumExit} /></td>
                        <td>{exits.exited ? pct(r.count / exits.exited) : "-"}</td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
