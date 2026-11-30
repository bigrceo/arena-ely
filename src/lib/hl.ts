import { encode } from "@msgpack/msgpack";
import { keccak256, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const API = "https://api.hyperliquid.xyz";

export async function info<T = any>(body: object): Promise<T> {
  const r = await fetch(`${API}/info`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  if (!r.ok) throw new Error(`hl info ${r.status}`);
  return r.json();
}

export type Market = { coin: string; idx: number; szDecimals: number; maxLev: number; mid: number; prev: number; funding: number; oi: number; vol: number };

export async function markets(coins: string[]): Promise<Record<string, Market>> {
  const [meta, ctxs] = await info<[any, any[]]>({ type: "metaAndAssetCtxs" });
  const out: Record<string, Market> = {};
  meta.universe.forEach((u: any, i: number) => {
    if (!coins.includes(u.name)) return;
    const c = ctxs[i];
    out[u.name] = { coin: u.name, idx: i, szDecimals: u.szDecimals, maxLev: u.maxLeverage, mid: +(c.midPx ?? c.markPx), prev: +c.prevDayPx, funding: +c.funding, oi: +c.openInterest, vol: +c.dayNtlVlm };
  });
  return out;
}

export async function account(address: string) {
  const s = await info<any>({ type: "clearinghouseState", user: address });
  const equity = +s.marginSummary.accountValue;
  const positions = (s.assetPositions || []).map((p: any) => {
    const q = +p.position.szi;
    return { coin: p.position.coin, side: q > 0 ? "long" : "short", size: Math.abs(q), entry: +p.position.entryPx, lev: p.position.leverage?.value ?? 1, upnl: +p.position.unrealizedPnl };
  });
  return { equity, positions, withdrawable: +s.withdrawable };
}

// --- signing (L1 action, phantom agent) ---
function wireNum(x: number, dec: number) {
  let s = x.toFixed(dec);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" ? "0" : s;
}
export function priceWire(px: number, szDecimals: number) {
  const sig = Number(px.toPrecision(5));
  return wireNum(sig, Math.max(0, 6 - szDecimals));
}
export function sizeWire(sz: number, szDecimals: number) { return wireNum(Math.floor(sz * 10 ** szDecimals) / 10 ** szDecimals, szDecimals); }

async function exchange(key: Hex, action: any) {
  const nonce = Date.now();
  const bytes = encode(action);
  const n = new Uint8Array(8); new DataView(n.buffer).setBigUint64(0, BigInt(nonce));
  const data = new Uint8Array(bytes.length + 9); data.set(bytes); data.set(n, bytes.length); data[bytes.length + 8] = 0;
  const connectionId = keccak256(data);
  const acct = privateKeyToAccount(key);
  const sig = await acct.signTypedData({
    domain: { name: "Exchange", version: "1", chainId: 1337, verifyingContract: "0x0000000000000000000000000000000000000000" },
    types: { Agent: [{ name: "source", type: "string" }, { name: "connectionId", type: "bytes32" }] },
    primaryType: "Agent", message: { source: "a", connectionId },
  });
  const signature = { r: sig.slice(0, 66), s: "0x" + sig.slice(66, 130), v: parseInt(sig.slice(130, 132), 16) };
  const r = await fetch(`${API}/exchange`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, nonce, signature, vaultAddress: null }) });
  return r.json();
}

export async function setLeverage(key: Hex, m: Market, lev: number) {
  return exchange(key, { type: "updateLeverage", asset: m.idx, isCross: true, leverage: lev });
}

/** IOC market order. Returns avg fill px or throws. */
export async function marketOrder(key: Hex, m: Market, isBuy: boolean, size: number, reduceOnly = false) {
  const px = m.mid * (isBuy ? 1.01 : 0.99);
  const order = { a: m.idx, b: isBuy, p: priceWire(px, m.szDecimals), s: sizeWire(size, m.szDecimals), r: reduceOnly, t: { limit: { tif: "Ioc" } } };
  const res = await exchange(key, { type: "order", orders: [order], grouping: "na" });
  const st = res?.response?.data?.statuses?.[0];
  if (res.status !== "ok" || !st?.filled) throw new Error(JSON.stringify(st?.error || res).slice(0, 200));
  return { px: +st.filled.avgPx, size: +st.filled.totalSz, oid: st.filled.oid as number };
}
