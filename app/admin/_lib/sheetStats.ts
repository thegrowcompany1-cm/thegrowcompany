// 사업별·월별 DB 건수 — docs/apps-script/db-stats.gs 웹앱을 서버에서 호출한다(읽기 전용, 건수만 받는다).
//
//  · POST {"token": SHEET_STATS_TOKEN} → SHEET_STATS_URL (Apps Script 는 302 로 넘기므로 리다이렉트를 따라간다).
//  · 토큰은 요청 본문에만 싣고, 로그·에러 메시지·클라이언트로 내보내지 않는다.
//  · 1시간 캐시. 실패하면 캐시 함수 안에서 throw 해서 실패가 저장되지 않게 한다.

import { unstable_cache } from "next/cache";
import { META_CACHE_TAG } from "./metaApi";

export type SheetStats = { counts: Record<string, Record<string, number>>; updatedAt: string; warnings: string[]; at: number };
export type SheetStatsResult =
  | { ok: true; stats: SheetStats }
  | { ok: false; reason: "not-configured" | "failed"; message: string };

function cleanMessage(msg: string): string {
  const token = process.env.SHEET_STATS_TOKEN?.trim();
  let m = msg;
  if (token) m = m.split(token).join("[token]");
  return m.slice(0, 200);
}

const load = unstable_cache(
  async (): Promise<SheetStats> => {
    const url = process.env.SHEET_STATS_URL?.trim();
    const token = process.env.SHEET_STATS_TOKEN?.trim();
    if (!url || !token) throw new Error("not-configured");
    let host = "";
    try {
      const u = new URL(url);
      if (u.protocol !== "https:") throw new Error();
      host = u.hostname;
    } catch {
      throw new Error("SHEET_STATS_URL 형식이 올바르지 않습니다(https 주소여야 합니다).");
    }
    if (!host.endsWith("google.com")) throw new Error("SHEET_STATS_URL 은 script.google.com 웹앱 주소여야 합니다.");

    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // Apps Script 는 JSON 본문을 text/plain 으로 받는 게 가장 안정적이다
        body: JSON.stringify({ token }),
        redirect: "follow",
        signal: AbortSignal.timeout(25_000),
      });
    } catch {
      throw new Error("구글 시트 집계 웹앱에 연결하지 못했습니다(시간 초과 포함).");
    }
    const text = await res.text();
    let json: { ok?: boolean; error?: string; updatedAt?: string; counts?: unknown; warnings?: unknown } | null = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* 로그인 페이지(HTML) 등 */
    }
    if (!res.ok || !json) throw new Error(`집계 웹앱이 JSON 이 아닌 응답을 보냈습니다(HTTP ${res.status}). 웹앱 배포 권한을 '모든 사용자'로 했는지 확인해 주세요.`);
    if (json.ok !== true) throw new Error(json.error === "unauthorized" ? "집계 웹앱 토큰이 맞지 않습니다." : "집계 웹앱이 오류를 돌려줬습니다.");

    const counts: Record<string, Record<string, number>> = {};
    if (json.counts && typeof json.counts === "object") {
      for (const [biz, months] of Object.entries(json.counts as Record<string, unknown>)) {
        if (!months || typeof months !== "object") continue;
        counts[biz] = {};
        for (const [ym, n] of Object.entries(months as Record<string, unknown>)) {
          if (/^\d{4}-\d{2}$/.test(ym) && typeof n === "number" && Number.isFinite(n)) counts[biz][ym] = n;
        }
      }
    }
    const warnings = Array.isArray(json.warnings) ? json.warnings.filter((w): w is string => typeof w === "string").slice(0, 10) : [];
    return { counts, updatedAt: typeof json.updatedAt === "string" ? json.updatedAt : "", warnings, at: Date.now() };
  },
  ["sheet-stats-v1"],
  { revalidate: 3600, tags: [META_CACHE_TAG] },
);

export async function getSheetStats(): Promise<SheetStatsResult> {
  if (!process.env.SHEET_STATS_URL?.trim() || !process.env.SHEET_STATS_TOKEN?.trim()) {
    return { ok: false, reason: "not-configured", message: "SHEET_STATS_URL · SHEET_STATS_TOKEN 환경변수가 설정되지 않았습니다." };
  }
  try {
    return { ok: true, stats: await load() };
  } catch (e) {
    return { ok: false, reason: "failed", message: cleanMessage(e instanceof Error ? e.message : "알 수 없는 오류") };
  }
}
