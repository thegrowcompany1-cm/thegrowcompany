"use server";

// 메타 광고 데이터 새로고침 — 관리자만, 마지막 조회에서 60초가 지나야 한다.
// DB 없이 동작한다: 캐시된 조회 시각(fetchedAt)으로 제한하고, updateTag 로 캐시를 즉시 비운다.

import { updateTag } from "next/cache";
import { getAdminContext } from "../_lib/guard";
import { META_CACHE_TAG } from "../_lib/metaApi";
import { loadOverview, type MetaParams } from "../_lib/metaReport";

export type RefreshResult = { ok: boolean; message: string };
const COOLDOWN_MS = 60_000;

const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 40) : undefined);

export async function refreshMeta(input: MetaParams): Promise<RefreshResult> {
  const ctx = await getAdminContext();
  if (!ctx) return { ok: false, message: "권한이 없습니다." };

  const params: MetaParams = {
    range: str(input?.range),
    from: str(input?.from),
    to: str(input?.to),
    account: str(input?.account),
    month: str(input?.month),
  };
  const ov = await loadOverview(params);
  if (!ov.configured) return { ok: false, message: "메타 연동 설정이 없습니다." };

  if (ov.fetchedAt !== null && Date.now() - ov.fetchedAt < COOLDOWN_MS) {
    const wait = Math.ceil((COOLDOWN_MS - (Date.now() - ov.fetchedAt)) / 1000);
    return { ok: false, message: `방금 조회한 데이터입니다. ${wait}초 뒤에 다시 눌러 주세요.` };
  }
  updateTag(META_CACHE_TAG);
  return { ok: true, message: "새로 불러옵니다." };
}
