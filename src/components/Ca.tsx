"use client";
import { useState } from "react";
import { SITE } from "@/lib/config";
export default function Ca({ plain }: { plain?: boolean }) {
  const [ok, setOk] = useState(false);
  const ca = SITE.ca;
  const label = ca ? (ok ? "Copied" : `CA ${ca.slice(0, 6)}…${ca.slice(-4)}`) : "CA soon";
  return (
    <button disabled={!ca} onClick={() => { navigator.clipboard.writeText(ca); setOk(true); setTimeout(() => setOk(false), 1400); }}
      className={plain ? "hover:text-[var(--ink)]" : "rounded-full border border-[var(--line)] px-4 py-1.5 text-[var(--ink)] hover:border-[var(--dim)]"}>{label}</button>
  );
}
