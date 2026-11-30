import { AGENTS, PAPER_START, type State } from "@/lib/config";
export default function Chart({ state }: { state: State }) {
  const W = 1000, H = 360, P = 8;
  const series = AGENTS.map((a) => ({ a, h: state.agents[a.id].history.length > 1 ? state.agents[a.id].history : [] as [number, number][] }));
  const all = series.flatMap((s) => s.h);
  const live = all.length > 0;
  let t0 = Math.min(...all.map((p) => p[0])), t1 = Math.max(...all.map((p) => p[0]));
  let lo = Math.min(PAPER_START * 0.98, ...all.map((p) => p[1])), hi = Math.max(PAPER_START * 1.02, ...all.map((p) => p[1]));
  if (!live) { t0 = 0; t1 = 1; }
  const x = (t: number) => P + ((t - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - lo) / (hi - lo)) * (H - 2 * P);
  // idle state: four flat lines breathing around the start, labelled honestly
  const idle = (i: number) => Array.from({ length: 60 }, (_, k) => `${k ? "L" : "M"}${(k / 59) * W},${y(PAPER_START) + Math.sin(k / 4 + i * 1.7) * (3 + i)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" preserveAspectRatio="none" aria-label="Account value over time">
      <line x1="0" x2={W} y1={y(PAPER_START)} y2={y(PAPER_START)} stroke="rgba(140,255,200,.18)" strokeDasharray="3 6" />
      {series.map(({ a, h }, i) => {
        const d = live && h.length > 1 ? h.map((p, k) => `${k ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join("") : idle(i);
        const last = h[h.length - 1];
        return (
          <g key={a.id}>
            <path d={d} pathLength={1} className="draw" fill="none" stroke={a.color} strokeWidth={2} vectorEffect="non-scaling-stroke" opacity={live ? 1 : 0.55} style={{ animationDelay: `${i * 0.18}s` }} />
            {live && last && <circle cx={x(last[0])} cy={y(last[1])} r={4} fill={a.color} />}
          </g>
        );
      })}
    </svg>
  );
}
