// Pixel creatures (Weightlings lineage). One per AI, plus the Arena mark.
const G: Record<string, string[]> = {
  mark: ["...#####...", "..#.....#..", ".#..c.g..#.", "#.........#", "#..k...m..#", "#.........#", ".#.......#.", "..#.....#..", "...#####..."],
  claude: ["..#..#..", "...##...", ".######.", "##.##.##", "########", ".#.##.#.", "#......#", ".#....#."],
  gpt: [".######.", "#......#", "#.#..#.#", "#......#", "#.####.#", "#......#", ".##..##.", "#..##..#"],
  grok: ["#......#", ".#....#.", "..####..", ".#.##.#.", "########", "..#..#..", ".#.##.#.", "#......#"],
  gemini: ["...##...", "..####..", ".#.##.#.", "########", "########", "..#..#..", ".#....#.", "##....##"],
};
const C: Record<string, string> = { c: "#ff8a5c", g: "#5cf2a8", k: "#e6eee8", m: "#7aa2ff" };
export default function Pixel({ kind, color = "currentColor", size = 32, className = "" }: { kind: keyof typeof G; color?: string; size?: number; className?: string }) {
  const g = G[kind]; const w = g[0].length, h = g.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={size} height={(size * h) / w} shapeRendering="crispEdges" className={className} aria-hidden>
      {g.flatMap((row, y) => [...row].map((ch, x) => ch === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={ch === "#" ? color : C[ch]} />))}
    </svg>
  );
}
