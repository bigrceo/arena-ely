"use client";
import { useEffect, useRef } from "react";
// Four swarms on a slowly turning globe (Weightlings' brain, one lobe per model). Lobe size follows account value.
export default function Swarm({ lobes }: { lobes: { color: string; weight: number; alive: boolean }[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const L = useRef(lobes); L.current = lobes;
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const poles = [[0.9, 0.3, 0.3], [-0.6, 0.5, 0.6], [0.1, -0.8, 0.6], [-0.4, -0.2, -0.9]].map((v) => { const n = Math.hypot(...v); return v.map((x) => x / n); });
    const pts = Array.from({ length: 560 }, (_, i) => {
      const k = i % 4; const p = poles[k];
      const s = 0.55; let v = [p[0] + (Math.random() - 0.5) * s * 2, p[1] + (Math.random() - 0.5) * s * 2, p[2] + (Math.random() - 0.5) * s * 2];
      const n = Math.hypot(...v); v = v.map((x) => x / n);
      return { k, v, ph: Math.random() * 6.28, r: 0.92 + Math.random() * 0.12 };
    });
    let raf = 0, t = 0;
    const draw = () => {
      const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      t += 0.0028; const R = Math.min(w, h) * 0.42, cx = w / 2, cy = h / 2;
      const ca = Math.cos(t), sa = Math.sin(t), tilt = 0.35, ct = Math.cos(tilt), st = Math.sin(tilt);
      const proj = pts.map((p) => {
        const lobe = L.current[p.k]; const grow = 0.85 + 0.3 * Math.max(0, Math.min(1, lobe?.weight ?? 0.5));
        let [x, y, z] = p.v; const rr = p.r * grow * (1 + 0.02 * Math.sin(t * 9 + p.ph));
        x *= rr; y *= rr; z *= rr;
        const x1 = x * ca + z * sa, z1 = -x * sa + z * ca; const y1 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        return { k: p.k, X: cx + x1 * R, Y: cy + y1 * R, z: z2 };
      });
      ctx.lineWidth = 0.6;
      for (let i = 0; i < proj.length; i += 3) {
        const a = proj[i], b = proj[(i * 7 + 11) % proj.length]; if (a.k !== b.k) continue;
        const lobe = L.current[a.k]; ctx.strokeStyle = lobe.color; ctx.globalAlpha = (lobe.alive ? 0.16 : 0.05) * (0.5 + (a.z + 1) / 4);
        ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
      }
      for (const p of proj) {
        const lobe = L.current[p.k]; const d = (p.z + 1) / 2;
        ctx.globalAlpha = (lobe.alive ? 0.25 + 0.75 * d : 0.08 + 0.15 * d); ctx.fillStyle = lobe.color;
        const s = 1 + d * 2.2; ctx.fillRect(Math.round(p.X), Math.round(p.Y), s, s);
      }
      ctx.globalAlpha = 1; raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="h-full w-full" aria-hidden />;
}
