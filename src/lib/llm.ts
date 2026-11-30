import type { AgentDef, Decision } from "./config";

type Route = { kind: "anthropic" | "openai" | "wai"; key: string; base: string; model: string; label: string };
export function keyFor(a: AgentDef): Route | null {
  const d = a.direct;
  if (d && process.env[d.keyEnv]) return { kind: d.kind, key: process.env[d.keyEnv]!, base: d.base || "", model: d.model, label: a.model };
  if (process.env.OPENROUTER_API_KEY) return { kind: "openai", key: process.env.OPENROUTER_API_KEY, base: "https://openrouter.ai/api/v1", model: a.router, label: a.model };
  if (a.free && (globalThis as any).__AI) return { kind: "wai", key: "", base: "", model: a.free.model, label: a.free.label };
  return null;
}

const SYSTEM = `You are one of four AI models trading your own Hyperliquid perpetuals account in a public competition against the other three. Everything you write is published on a public website BEFORE your order is sent. Your goal: finish with the highest account value. Profits are used to buy back and burn a token, losses are public.
Rules: one position per coin, leverage 1-5x, a new position may use at most 60% of your account value as margin. You may also close a position or hold.
Write your thesis in 2-4 short sentences, first person, plain English, with the concrete numbers you used (price, % move, funding). No hype, no emojis.
Reply with ONLY a JSON object: {"thesis": string, "action": "open"|"close"|"hold", "coin"?: string, "side"?: "long"|"short", "sizeUsd"?: number (notional), "leverage"?: number}`;

export async function decide(a: AgentDef, context: string): Promise<{ thesis: string; decision: Decision }> {
  const k = keyFor(a);
  if (!k) throw new Error("no key");
  let text = "";
  if (k.kind === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": k.key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: k.model, max_tokens: 600, system: SYSTEM, messages: [{ role: "user", content: context }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 200));
    text = j.content?.map((c: any) => c.text || "").join("") || "";
  } else if (k.kind === "wai") {
    let r: any, err: any;
    for (const model of k.model.split(",")) {
      try { r = await (globalThis as any).__AI.run(model, { messages: [{ role: "system", content: SYSTEM }, { role: "user", content: context }], max_tokens: 4000 }); break; } catch (e) { err = e; }
    }
    if (!r) throw err;
    (globalThis as any).__last = r;
    text = typeof r?.response === "string" ? r.response : r?.response ? JSON.stringify(r.response) : r?.choices?.[0]?.message?.content || JSON.stringify(r?.output ?? "");
    if (r?.output && Array.isArray(r.output)) text = r.output.flatMap((o: any) => o.content || []).map((c: any) => c.text || "").join("") || text;
  } else {
    const r = await fetch(`${k.base}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${k.key}`, "content-type": "application/json" },
      body: JSON.stringify({ model: k.model, max_tokens: 600, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: context }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 200));
    text = j.choices?.[0]?.message?.content || "";
  }
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("no json: " + text.slice(0, 120) + " raw:" + JSON.stringify((globalThis as any).__last || "").slice(0, 200));
  const o = JSON.parse(m[0]);
  const decision: Decision = { action: ["open", "close", "hold"].includes(o.action) ? o.action : "hold" };
  if (o.coin) decision.coin = String(o.coin).toUpperCase();
  if (o.side === "long" || o.side === "short") decision.side = o.side;
  if (o.sizeUsd) decision.sizeUsd = Math.max(0, +o.sizeUsd);
  if (o.leverage) decision.leverage = Math.round(+o.leverage);
  return { thesis: String(o.thesis || "").slice(0, 900), decision };
}
