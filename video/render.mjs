// node video/render.mjs <opening|live> out.mp4  — 1920x1080, 30 fps, no audio
import { chromium } from "/Users/rayane/hush-rh/node_modules/playwright-core/index.mjs";
import fs from "node:fs"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const [, , v, out] = process.argv; const fps = 30;
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage();
await p.goto("file://" + fileURLToPath(new URL("./motion.html", import.meta.url)));
const total = await p.evaluate(async (v) => { const d = await window.prepare(v); const cv = document.createElement("canvas"); cv.width = 1920; cv.height = 1080; window.__c = cv.getContext("2d"); window.__cv = cv; return d; }, v);
const n = Math.round(total * fps);
const ff = spawn("/Users/rayane/leonida-agents-sol/node_modules/ffmpeg-static/ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart", out]);
for (let i = 0; i < n; i += 10) {
  const batch = await p.evaluate(({ i, n, fps }) => { const o = []; for (let k = i; k < Math.min(n, i + 10); k++) { window.frame(window.__c, k / fps); o.push(window.__cv.toDataURL("image/jpeg", 0.92).split(",")[1]); } return o; }, { i, n, fps });
  for (const x of batch) if (!ff.stdin.write(Buffer.from(x, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
}
ff.stdin.end(); await new Promise((r) => ff.on("close", r)); await b.close();
console.log(out, total.toFixed(1) + "s", n, "frames");
