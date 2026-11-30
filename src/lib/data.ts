import { SITE, type State } from "./config";
import { emptyState } from "./engine";
export async function getState(): Promise<State> {
  try {
    const r = await fetch(SITE.stateUrl, { next: { revalidate: 30 } });
    if (r.ok) return await r.json();
  } catch {}
  return emptyState();
}
export const usd = (n: number, d = 2) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
export const px = (n: number) => n.toLocaleString("en-US", { maximumSignificantDigits: 6 });
export const ago = (t: number) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? `${s | 0}s ago` : s < 3600 ? `${(s / 60) | 0}m ago` : s < 86400 ? `${(s / 3600) | 0}h ago` : `${(s / 86400) | 0}d ago`; };
export const clock = (t: number) => new Date(t).toISOString().slice(11, 19) + " UTC";
