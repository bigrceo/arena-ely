import type { Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { AGENTS, UNIVERSE, MAX_LEV, CHAIN, DEAD, type AgentId, type State, type AgentState, type FeedItem } from "./config";
import { markets, account, marketOrder, setLeverage, type Market } from "./hl";
import { decide, keyFor } from "./llm";

import { emptyState } from "./empty";
export { emptyState };
const sha256 = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

const hlKey = (id: AgentId) => (process.env[`HL_KEY_${id.toUpperCase()}`] || "") as Hex;
const hlAddr = (id: AgentId) => process.env[`HL_ACCOUNT_${id.toUpperCase()}`] || (hlKey(id) ? privateKeyToAccount(hlKey(id)).address : "");

function paperEquity(s: AgentState, mids: Record<string, number>) {
  let eq = s.cash;
  for (const p of s.positions) eq += (p.size * p.entry) / p.lev + (p.side === "long" ? 1 : -1) * p.size * ((mids[p.coin] ?? p.entry) - p.entry);
  return eq;
}

async function refresh(state: State, mk: Record<string, Market>) {
  const fresh = emptyState();
  for (const k of Object.keys(state.agents)) if (!AGENTS.find((a) => a.id === k)) delete (state.agents as any)[k];
  for (const a of AGENTS) if (!state.agents[a.id]) { state.agents[a.id] = fresh.agents[a.id]; state.agents[a.id].mode = "paper"; }
  state.feed = state.feed.filter((f) => AGENTS.find((a) => a.id === f.agent));
  state.mids = Object.fromEntries(Object.values(mk).map((m) => [m.coin, m.mid]));
  for (const a of AGENTS) {
    const s = state.agents[a.id];
    const addr = hlAddr(a.id);
    s.address = addr || undefined;
    s.model = keyFor(a)?.label || a.model;
    if (!keyFor(a)) s.mode = "waiting";
    if (addr) {
      try {
        const acc = await account(addr);
        if (acc.equity >= 10 && hlKey(a.id)) {
          if (s.mode !== "live") { s.history = []; s.realized = 0; s.trades = 0; s.wins = 0; }
          s.mode = keyFor(a) ? "live" : "waiting";
          s.equity = acc.equity; s.cash = acc.withdrawable;
          s.positions = acc.positions.map((p: any) => ({ ...p, openedAt: s.positions.find((q) => q.coin === p.coin)?.openedAt ?? Date.now() }));
          continue;
        }
      } catch {}
    }
    if (s.mode === "live") s.mode = "paper";
    if (keyFor(a) && s.mode === "waiting") s.mode = "paper";
    s.equity = paperEquity(s, state.mids);
  }
}

function contextFor(state: State, id: AgentId, mk: Record<string, Market>) {
  const s = state.agents[id];
  const lines = Object.values(mk).map((m) => `${m.coin}: ${m.mid} (${(((m.mid - m.prev) / m.prev) * 100).toFixed(2)}% 24h), funding ${(m.funding * 100).toFixed(4)}%/h, 24h volume $${(m.vol / 1e6).toFixed(0)}M`);
  const pos = s.positions.length ? s.positions.map((p) => `${p.side} ${p.size} ${p.coin} @ ${p.entry} (${p.lev}x), now ${state.mids[p.coin]}`).join("; ") : "none";
  const board = AGENTS.map((a) => `${a.name} $${state.agents[a.id].equity.toFixed(2)}`).join(", ");
  const mine = state.feed.filter((f) => f.agent === id).slice(0, 3).map((f) => `- ${new Date(f.t).toISOString()}: ${f.decision.action} ${f.decision.coin || ""} ${f.decision.side || ""} (${f.status})`).join("\n");
  return `Time: ${new Date().toISOString()}\nYour account value: $${s.equity.toFixed(2)} (free margin $${s.cash.toFixed(2)})\nYour positions: ${pos}\nLeaderboard: ${board}\nYour last decisions:\n${mine || "none"}\n\nMarkets (Hyperliquid perps):\n${lines.join("\n")}\n\nDecide your next move.`;
}

/** Phase 1: every model thinks; reasoning is stored (and committed by CI) before any order. */
export async function think(state: State) {
  const mk = await markets(UNIVERSE);
  await refresh(state, mk);
  for (const a of AGENTS) {
    delete (state.agents[a.id] as any).error;
    if (state.agents[a.id].mode === "waiting") continue;
    try {
      const { thesis, decision } = await decide(a, contextFor(state, a.id, mk));
      const t = Date.now();
      const id = `${a.id}-${t}`;
      const hash = await sha256(JSON.stringify({ id, agent: a.id, t, thesis, decision }));
      const item: FeedItem = { id, agent: a.id, t, thesis, decision, hash, status: "published", mode: state.agents[a.id].mode as "paper" | "live" };
      state.feed.unshift(item);
      if (decision.action !== "hold") state.pending.push(id); else item.status = "skipped";
    } catch (e: any) { (state.agents[a.id] as any).error = String(e.message).slice(0, 300); }
  }
  state.feed = state.feed.slice(0, 400);
  state.updatedAt = Date.now();
}

/** Phase 2: execute published decisions (live on Hyperliquid, or paper at the real mid). */
export async function act(state: State) {
  const mk = await markets(UNIVERSE);
  await refresh(state, mk);
  for (const id of state.pending) {
    const f = state.feed.find((x) => x.id === id);
    if (!f) continue;
    const s = state.agents[f.agent];
    const d = f.decision;
    const m = d.coin ? mk[d.coin] : undefined;
    try {
      if (!m) throw new Error(`unknown market ${d.coin}`);
      const live = s.mode === "live";
      const key = hlKey(f.agent);
      const cur = s.positions.find((p) => p.coin === m.coin);
      if (d.action === "close") {
        if (!cur) throw new Error("no position to close");
        const fill = live ? await marketOrder(key, m, cur.side === "short", cur.size, true) : { px: m.mid, size: cur.size };
        const pnl = (cur.side === "long" ? 1 : -1) * cur.size * (fill.px - cur.entry);
        if (!live) { s.cash += (cur.size * cur.entry) / cur.lev + pnl; s.positions = s.positions.filter((p) => p !== cur); }
        s.realized += pnl; s.trades++; if (pnl > 0) s.wins++;
        f.fill = { px: fill.px, t: Date.now(), oid: (fill as any).oid, pnl };
      } else {
        if (cur) throw new Error(`already ${cur.side} ${m.coin}`);
        const lev = Math.min(MAX_LEV, m.maxLev, Math.max(1, d.leverage || 1));
        const notional = Math.min(d.sizeUsd || 0, s.equity * 0.6 * lev, s.cash * lev);
        if (notional < 11) throw new Error("size too small");
        const size = notional / m.mid;
        let px = m.mid, oid: number | undefined;
        if (live) { await setLeverage(key, m, lev); const r = await marketOrder(key, m, d.side === "long", size); px = r.px; oid = r.oid; }
        else { s.cash -= notional / lev; s.positions.push({ coin: m.coin, side: d.side!, size, entry: px, lev, openedAt: Date.now() }); }
        f.fill = { px, t: Date.now(), oid };
      }
      f.status = "filled";
    } catch (e: any) { f.status = "rejected"; f.fill = { px: 0, t: Date.now(), note: String(e.message).slice(0, 160) }; }
  }
  state.pending = [];
  await refresh(state, mk);
  const now = Date.now();
  for (const a of AGENTS) { const s = state.agents[a.id]; if (s.mode !== "waiting") { s.history.push([now, +s.equity.toFixed(2)]); s.history = s.history.slice(-2000); } }
  await indexBurns(state);
  state.updatedAt = now;
}

async function rpc(method: string, params: any[]) {
  const r = await fetch(CHAIN.rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
}

/** Indexer: every Transfer of $ARENA to 0x…dEaD on Elysium. */
export async function indexBurns(state: State) {
  const ca = (process.env.NEXT_PUBLIC_CA || "").trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(ca)) return;
  const head = parseInt(await rpc("eth_blockNumber", []), 16);
  let from = state.burnScanBlock || +(process.env.CA_FROM_BLOCK || head - 50_000);
  const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const toTopic = "0x" + DEAD.slice(2).toLowerCase().padStart(64, "0");
  while (from <= head) {
    const to = Math.min(head, from + 9_999);
    const logs = await rpc("eth_getLogs", [{ address: ca, fromBlock: "0x" + from.toString(16), toBlock: "0x" + to.toString(16), topics: [TRANSFER, null, toTopic] }]);
    for (const l of logs) if (!state.burns.find((b) => b.tx === l.transactionHash)) state.burns.unshift({ tx: l.transactionHash, block: parseInt(l.blockNumber, 16), amount: BigInt(l.data).toString() });
    from = to + 1;
  }
  state.burnScanBlock = head;
}
