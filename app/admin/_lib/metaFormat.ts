// 메타 대시보드 표시 포맷 — 통화는 광고 계정 통화를 따른다(원화는 정수 + "원").

export function money(n: number | null, currency: string): string {
  if (n === null || !Number.isFinite(n)) return "-";
  if (currency === "KRW") return Math.round(n).toLocaleString("ko-KR") + "원";
  try {
    return n.toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: 2 });
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}

/** 차트 축용 짧은 금액 (만·억) */
export function moneyShort(n: number, currency: string): string {
  if (currency !== "KRW") return n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n));
  if (n >= 1e8) return `${(n / 1e8).toFixed(1).replace(/\.0$/, "")}억`;
  if (n >= 1e4) return `${Math.round(n / 1e4).toLocaleString("ko-KR")}만`;
  return String(Math.round(n));
}

export const int = (n: number | null) => (n === null ? "-" : Math.round(n).toLocaleString("ko-KR"));
export const pct1 = (n: number | null) => (n === null ? "-" : n.toFixed(2) + "%");
export const roasText = (n: number | null) => (n === null ? "-" : n.toFixed(2) + "배");

export function changeText(n: number | null): string {
  if (n === null) return "비교 불가";
  const s = Math.abs(n) < 0.05 ? "0.0" : Math.abs(n).toFixed(1);
  return `${n > 0 ? "▲" : n < 0 ? "▼" : "-"} ${s}%`;
}
