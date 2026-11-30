"use client";
import { useEffect, useState } from "react";
import type { State } from "./config";
import { emptyState } from "./empty";
export function useArena(): [State, boolean] {
  const [s, set] = useState<State>(emptyState);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    const load = () => fetch((process.env.NEXT_PUBLIC_API || "") + "/api/state", { cache: "no-store" }).then((r) => r.json()).then((j) => { if (on) { set(j); setReady(true); } }).catch(() => {});
    load(); const i = setInterval(load, 20000);
    return () => { on = false; clearInterval(i); };
  }, []);
  return [s, ready];
}
export const usd = (n: number, d = 2) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
export const px = (n: number) => n.toLocaleString("en-US", { maximumSignificantDigits: 6 });
export const ago = (t: number) => { if (!t) return "just now"; const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? `${s | 0}s ago` : s < 3600 ? `${(s / 60) | 0}m ago` : s < 86400 ? `${(s / 3600) | 0}h ago` : `${(s / 86400) | 0}d ago`; };
export const clock = (t: number) => new Date(t).toISOString().slice(11, 19) + " UTC";
