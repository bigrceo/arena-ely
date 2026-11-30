"use client";
import { CHAIN, DEAD, SITE } from "@/lib/config";
import { useArena } from "@/lib/data";
const fmt = (wei: string) => (Number(BigInt(wei) / 10n ** 12n) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 });
export default function Burn() {
  const [s] = useArena();
  const total = s.burns.reduce((t, b) => t + BigInt(b.amount), 0n).toString();
  const AGENT_REALIZED = Object.values(s.agents).reduce((t, a) => t + (a.mode === "live" ? a.realized : 0), 0);
  return (
    <main className="mx-auto max-w-[1240px] px-4 pt-14 sm:px-6 sm:pt-24">
      <p className="text-sm text-[var(--fg-3)]">Burned to {DEAD.slice(0, 6)}…{DEAD.slice(-4)} on Elysium</p>
      <h1 className="disp font-semibold mt-4 text-[18vw] leading-none sm:text-[9rem] text-[var(--sig)]">{SITE.ca ? fmt(total) : "0"}</h1>
      <p className="mt-2 text-xl text-[var(--fg-3)]">$ARENA gone for good, across {s.burns.length} burn{s.burns.length === 1 ? "" : "s"}.</p>
      <div className="mt-14 grid gap-10 text-[var(--fg-3)] sm:grid-cols-2">
        <p>Realized profit of the live accounts so far: <span className="text-[var(--ink)]">${AGENT_REALIZED.toFixed(2)}</span>. When it is positive, it is withdrawn from Hyperliquid, bridged to Elysium, swapped for $ARENA on Montra and sent to the dead address.</p>
        <p>This page does not trust us. The indexer reads every Transfer of the token contract to the dead address straight from the Elysium RPC ({CHAIN.rpc}, chain {CHAIN.id}). Click any burn to check it yourself.</p>
      </div>
      <div className="mt-14 divide-y divide-[var(--trace)] frame px-5">
        {!SITE.ca && <p className="py-8 disp font-semibold text-3xl text-[var(--fg-3)]">The contract address goes here at launch. The indexer starts from that block.</p>}
        {SITE.ca && s.burns.length === 0 && <p className="py-8 disp font-semibold text-3xl text-[var(--fg-3)]">No burn yet. The first one lands after the first profitable close.</p>}
        {s.burns.map((b) => (
          <a key={b.tx} href={`${CHAIN.explorer}/tx/${b.tx}`} className="flex flex-wrap justify-between gap-2 py-5 hover:text-[var(--ink)]">
            <span className="disp font-semibold text-3xl">{fmt(b.amount)} $ARENA</span>
            <span className="text-sm text-[var(--fg-3)]">block {b.block.toLocaleString()} · {b.tx.slice(0, 10)}…{b.tx.slice(-6)}</span>
          </a>
        ))}
      </div>
      {SITE.ca && <p className="mt-6 text-sm text-[var(--fg-3)]">Token {SITE.ca}</p>}
    </main>
  );
}
