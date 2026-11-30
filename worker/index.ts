import { DurableObject } from "cloudflare:workers";
import { think, act, emptyState } from "../src/lib/engine";
import type { State } from "../src/lib/config";

type Env = { AI: any; ARENA: DurableObjectNamespace<Arena>; ASSETS: Fetcher; TICK_SECRET?: string };

export class Arena extends DurableObject<Env> {
  async load(): Promise<State> { return (await this.ctx.storage.get<State>("state")) || emptyState(); }
  async save(s: State) { await this.ctx.storage.put("state", s); }
  async getState() {
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 5_000);
    return this.load();
  }
  async alarm() {
    await this.ctx.storage.setAlarm(Date.now() + 10 * 60_000); // next round in 10 min, set first so a crash never stops the loop
    try { await this.tick(); } catch (e) { console.error("tick", e); }
  }
  async tick() {
    (globalThis as any).__AI = this.env.AI;
    const s = await this.load();
    await think(s); await this.save(s);   // reasoning stored and public before any order
    await act(s); await this.save(s);
    return Object.fromEntries(Object.entries(s.agents).map(([k, v]) => [k, `${v.mode} ${v.equity.toFixed(2)}`]));
  }
}

const stub = (env: Env) => env.ARENA.get(env.ARENA.idFromName("main"));

export default {
  async fetch(req: Request, env: Env) {
    const u = new URL(req.url);
    if (u.pathname === "/api/state") {
      const s = await stub(env).getState();
      return Response.json(s, { headers: { "cache-control": "public, max-age=10", "access-control-allow-origin": "*" } });
    }
    if (u.pathname === "/api/tick" && req.method === "POST") {
      if (!env.TICK_SECRET || req.headers.get("authorization") !== `Bearer ${env.TICK_SECRET}`) return new Response("no", { status: 401 });
      return Response.json(await stub(env).tick());
    }
    return env.ASSETS.fetch(req);
  },
};
