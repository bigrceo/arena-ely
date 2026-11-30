"use client";
import { useState } from "react";
import { SITE } from "@/lib/config";
export default function Ca({ plain }: { plain?: boolean }) {
  const [ok, setOk] = useState(false);
  const ca = SITE.ca;
  if (!ca) return null;
  const label = ca ? (ok ? "Copied" : `${ca.slice(0, 6)}…${ca.slice(-4)}`) : "CA soon";
  return (
    <button disabled={!ca} onClick={() => { navigator.clipboard.writeText(ca); setOk(true); setTimeout(() => setOk(false), 1400); }}
      className={plain ? "hover:text-[var(--fg)]" : "btn btn-go rounded-xl px-4 py-3 disabled:opacity-90"}>{label}</button>
  );
}
