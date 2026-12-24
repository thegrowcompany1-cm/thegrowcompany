"use client";

// 메타 데이터 새로고침 버튼 — 서버 액션이 관리자·60초 제한을 검사한다. 결과 메시지만 보여 준다.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { refreshMeta } from "../_actions/meta";
import type { MetaParams } from "../_lib/metaReport";

export default function MetaRefreshButton({ params, fetchedLabel }: { params: MetaParams; fetchedLabel: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await refreshMeta(params);
            setMsg(r.message);
            if (r.ok) router.refresh();
          })
        }
        className="rounded-full border border-white/15 px-4 py-2 text-[13px] font-bold text-gray-200 transition-colors hover:border-white/40 hover:text-white disabled:opacity-50"
      >
        {pending ? "불러오는 중…" : "새로고침"}
      </button>
      <span className="text-[12px] text-gray-500">{msg || fetchedLabel}</span>
    </div>
  );
}
