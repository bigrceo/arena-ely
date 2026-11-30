"use client";
import { useEffect, useRef, useState } from "react";
import { AGENTS, UNIVERSE, PAPER_START } from "@/lib/config";
import { useArena, usd, pct, px, ago } from "@/lib/data";
import Pixel from "@/components/Pixel";

type Tick = { coin: string; buy: boolean; usd: number; t: number; y: number };

export default function Live() {
  const [state, ready] = useArena();
  const cv = useRef<HTMLCanvasElement>(null);
  const [mids, setMids] = useState<Record<string, number>>({});
  const [flow, setFlow] = useState<Record<string, { b: number; s: number }>>({});
  const [now, setNow] = useState(Date.now());
  const ticks = useRef<Tick[]>([]);
  const stRef = useRef(state); stRef.current = state;

  // Real Hyperliquid tape, straight from the public websocket.
  useEffect(() => {
    let ws: WebSocket, dead = false;
    const open = () => {
      ws = new WebSocket("wss://api.hyperliquid.xyz/ws");
      ws.onopen = () => {
        ws.send(JSON.stringify({ method: "subscribe", subscription: { type: "allMids" } }));
        for (const c of UNIVERSE) ws.send(JSON.stringify({ method: "subscribe", subscription: { type: "trades", coin: c } }));
      };
      ws.onmessage = (m) => {
        const j = JSON.parse(m.data);
        if (j.channel === "allMids") { const o: Record<string, number> = {}; for (const c of UNIVERSE) if (j.data.mids[c]) o[c] = +j.data.mids[c]; setMids(o); }
        if (j.channel === "trades") for (const t of j.data) {
          const v = +t.px * +t.sz; const buy = t.side === "B";
          ticks.current.push({ coin: t.coin, buy, usd: v, t: performance.now() - Math.max(0, Date.now() - t.time), y: Math.random() });
          setFlow((f) => { const x = f[t.coin] || { b: 0, s: 0 }; return { ...f, [t.coin]: { b: x.b * 0.995 + (buy ? v : 0), s: x.s * 0.995 + (buy ? 0 : v) } }; });
        }
        if (ticks.current.length > 2500) ticks.current.splice(0, 500);
      };
      ws.onclose = () => { if (!dead) setTimeout(open, 1500); };
    };
    open();
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => { dead = true; ws?.close(); clearInterval(i); };
  }, []);

  // Draw the tape: each lane = one market, each square = one real trade, sliding left over 40 s.
  useEffect(() => {
    const c = cv.current!; const ctx = c.getContext("2d")!; let raf = 0;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const draw = () => {
      const w = c.clientWidth, h = c.clientHeight; if (c.width !== w * dpr || c.height !== h * dpr) { c.width = w * dpr; c.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const lane = h / UNIVERSE.length, T = performance.now(), span = 40000;
      UNIVERSE.forEach((coin, i) => {
        ctx.strokeStyle = "rgba(140,255,200,.10)"; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.moveTo(0, (i + 1) * lane); ctx.lineTo(w, (i + 1) * lane); ctx.stroke(); ctx.setLineDash([]);
      });
      for (const k of ticks.current) {
        const age = T - k.t; if (age > span) continue;
        const i = UNIVERSE.indexOf(k.coin); if (i < 0) continue;
        const x = w - (age / span) * w; const s = Math.max(2, Math.min(18, Math.log10(Math.max(10, k.usd)) * 3 - 4));
        const y = i * lane + 10 + k.y * (lane - 20 - s);
        ctx.globalAlpha = Math.max(0.15, 1 - age / span); ctx.fillStyle = k.buy ? "#5cf2a8" : "#ff3f8e";
        ctx.fillRect(Math.round(x), Math.round(y), s, s);
        if (age < 500) { ctx.globalAlpha = (1 - age / 500) * 0.5; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, s + 6, s + 6); }
      }
      // AI positions: a line at the lane, coloured by the model
      const st = stRef.current;
      AGENTS.forEach((a) => st.agents[a.id].positions.forEach((p, j) => {
        const i = UNIVERSE.indexOf(p.coin); if (i < 0) return;
        ctx.globalAlpha = 0.9; ctx.fillStyle = a.color; ctx.fillRect(0, i * lane + 4 + j * 4, w, 2);
      }));
      ctx.globalAlpha = 1; raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, []);

  const m = (c: string) => mids[c] ?? state.mids[c];
  const rows = AGENTS.map((a) => {
    const s = state.agents[a.id];
    let eq = s.cash; for (const p of s.positions) eq += (p.size * p.entry) / p.lev + (p.side === "long" ? 1 : -1) * p.size * ((m(p.coin) ?? p.entry) - p.entry);
    if (s.mode === "live") eq = s.equity;
    return { a, s, eq, ret: ((eq - PAPER_START) / PAPER_START) * 100, last: state.feed.find((f) => f.agent === a.id) };
  }).sort((p, q) => (p.s.mode === "waiting" ? 1 : 0) - (q.s.mode === "waiting" ? 1 : 0) || q.eq - p.eq);
  const next = state.updatedAt ? Math.max(0, state.updatedAt + 600_000 - now) : 0;

  return (
    <main className="mx-auto max-w-[1400px] px-3 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label flex items-center gap-2"><span className="blink h-2 w-2 rounded-full bg-[var(--die)]" />Hyperliquid tape, live · every square is a real trade</div>
          <h1 className="disp mt-2 text-[clamp(30px,4vw,52px)] font-semibold leading-none">The floor</h1>
        </div>
        <div className="text-right">
          <div className="label">Next round</div>
          <div className="pix text-4xl text-[var(--clock)]">{ready ? `${String(Math.floor(next / 60000)).padStart(2, "0")}:${String(Math.floor((next % 60000) / 1000)).padStart(2, "0")}` : "--:--"}</div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="frame relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 z-10 flex w-28 flex-col bg-gradient-to-r from-[var(--ink-0)] via-[var(--ink-0)]/90 to-transparent sm:w-36">
            {UNIVERSE.map((c) => {
              const f = flow[c]; const bias = f ? f.b / Math.max(1, f.b + f.s) : 0.5;
              const holders = AGENTS.filter((a) => state.agents[a.id].positions.some((p) => p.coin === c));
              return (
                <div key={c} className="flex flex-1 flex-col justify-center px-3">
                  <div className="flex items-center gap-1.5"><span className="disp text-base font-semibold">{c}</span>{holders.map((a) => <Pixel key={a.id} kind={a.id} color={a.color} size={12} />)}</div>
                  <div className="text-xs text-[var(--fg-2)]">{m(c) ? px(m(c)) : "…"}</div>
                  <div className="mt-1 h-[3px] w-16 bg-[var(--die)]"><div className="h-full bg-[var(--sig)]" style={{ width: `${bias * 100}%` }} /></div>
                </div>
              );
            })}
          </div>
          <canvas ref={cv} className="block h-[68vh] min-h-[460px] w-full" />
        </div>

        <aside className="space-y-3">
          {rows.map(({ a, s, eq, ret, last }) => (
            <div key={a.id} className={`panel p-4 ${s.mode === "waiting" ? "opacity-50" : ""}`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5"><Pixel kind={a.id} color={a.color} size={22} /><span className="disp text-xl font-semibold" style={{ color: a.color }}>{a.name}</span></span>
                <span className="text-right"><b className="disp text-lg">{usd(eq)}</b> <span className={`text-sm ${ret >= 0 ? "up" : "down"}`}>{pct(ret)}</span></span>
              </div>
              {s.positions.map((p) => { const pnl = (p.side === "long" ? 1 : -1) * p.size * ((m(p.coin) ?? p.entry) - p.entry); return (
                <div key={p.coin} className="mt-2 flex justify-between text-sm"><span><span className={p.side === "long" ? "up" : "down"}>{p.side}</span> {p.coin} {p.lev}x @ {px(p.entry)}</span><span className={pnl >= 0 ? "up" : "down"}>{usd(pnl)}</span></div>); })}
              <p className="mt-2 line-clamp-3 text-sm text-[var(--fg-2)]">{last ? <>“{last.thesis}” <span className="text-[var(--fg-3)]">{ago(last.t)}</span></> : s.mode === "waiting" ? "Waiting for its key." : "Thinking at the next round."}</p>
            </div>
          ))}
        </aside>
      </div>
    </main>
  );
}
