// /admin 광고 대시보드의 사업 분류 설정 — 새 사업(진단 등)이나 계정을 추가할 때는 이 파일만 고친다.
//
//  · 계정 ID 로 사업이 정해지는 계정(인테리어·아카데미)은 ACCOUNT_BUSINESS 에 적는다. act_ 접두사 없이 숫자만.
//  · 그 외 계정은 캠페인 이름에 CAMPAIGN_KEYWORDS 의 낱말이 들어 있는지로 나눈다.
//    어느 사업에도 안 맞거나, 두 사업 낱말이 함께 들어 있으면 "미분류"로 두고 화면 아래에 이름과 광고비를 보여 준다.
//  · 어떤 계정을 조회할지는 환경변수 META_AD_ACCOUNT_IDS 가 정한다(여기서는 분류만).
//  · DB 수(구글 시트)의 사업 키는 docs/apps-script/db-stats.gs 의 biz 값과 같아야 한다.

export type BizKey = "interior" | "startup" | "outsourcing" | "academy";

export const BUSINESSES: { key: BizKey; label: string; color: string }[] = [
  { key: "interior", label: "인테리어", color: "#DB2777" },
  { key: "startup", label: "창업", color: "#2563EB" },
  { key: "outsourcing", label: "위탁", color: "#009519" },
  { key: "academy", label: "아카데미", color: "#F59E0B" },
];

/** 계정 전체가 한 사업인 경우 (계정 ID → 사업) */
export const ACCOUNT_BUSINESS: Record<string, BizKey> = {
  "1579329876594971": "interior", // 그로우인테리어
  "1453564886380052": "academy", // 그로우 아카데미
  "1093174727222018": "academy", // 그로우 아카데미 2
};

/** 위 표에 없는 계정(더그로우 계정 등)은 캠페인 이름의 낱말로 분류 */
export const CAMPAIGN_KEYWORDS: { key: BizKey; words: string[] }[] = [
  { key: "startup", words: ["창업"] },
  { key: "outsourcing", words: ["위탁"] },
];

/** 사업 키. 어느 쪽에도 안 맞으면 null(미분류) */
export function classifyCampaign(accountId: string, campaignName: string): BizKey | null {
  const byAccount = ACCOUNT_BUSINESS[accountId];
  if (byAccount) return byAccount;
  const hits = CAMPAIGN_KEYWORDS.filter((k) => k.words.some((w) => campaignName.includes(w)));
  return hits.length === 1 ? hits[0].key : null;
}
