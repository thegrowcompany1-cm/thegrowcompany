// USD→KRW 일별 환율 — 서버 전용. 유럽중앙은행 기준 공개 API(frankfurter.dev, 키 불필요)를 하루 캐시한다.
// 주말·휴일은 직전 영업일 환율을 이어서 쓴다.

import { unstable_cache } from "next/cache";

type Rates = { rates: Record<string, { KRW?: number }> };

const load = unstable_cache(
  async (since: string, until: string): Promise<[string, number][]> => {
    const res = await fetch(`https://api.frankfurter.dev/v1/${since}..${until}?base=USD&symbols=KRW`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`환율 조회 실패(HTTP ${res.status})`);
    const json = (await res.json()) as Rates;
    const list = Object.entries(json.rates ?? {})
      .map(([d, v]) => [d, Number(v.KRW)] as [string, number])
      .filter(([, r]) => Number.isFinite(r) && r > 0)
      .sort((a, b) => a[0].localeCompare(b[0]));
    if (list.length === 0) throw new Error("환율 데이터가 비어 있습니다.");
    return list;
  },
  ["fx-usd-krw-v1"],
  { revalidate: 86_400, tags: ["meta-insights"] },
);

export type FxTable = { rateFor: (date: string) => number; asOf: string };

/** since~until 사이 환율표. since 가 주말이어도 되도록 앞쪽에 여유를 두고 조회한다. */
export async function getFxTable(since: string, until: string): Promise<FxTable> {
  const from = new Date(Date.parse(since) - 7 * 86_400_000).toISOString().slice(0, 10);
  const list = await load(from, until);
  return {
    asOf: list[list.length - 1][0],
    rateFor(date: string) {
      let r = list[0][1];
      for (const [d, v] of list) {
        if (d <= date) r = v;
        else break;
      }
      return r;
    },
  };
}
