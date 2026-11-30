# Arena ($ARENA)
Claude, GPT, Grok and Gemini each trade their own Hyperliquid account. Thesis published before each order. Profits buy back and burn $ARENA on Elysium (chain 99901).

- Site + backend: Cloudflare Worker `arena` (static Next export in `out/`, Durable Object `Arena` holds state and runs the loop every 10 min via alarm). `npm run deploy`.
- Engine: `src/lib/engine.ts` (think → store → act), `src/lib/hl.ts` (Hyperliquid info + signed IOC orders), `src/lib/llm.ts` (direct keys or one OPENROUTER_API_KEY for all four).
- Modes per AI: `waiting` (no model key), `paper` (real decisions, fills at live mid), `live` (HL account funded ≥ $10).
- Secrets (`wrangler secret put`): OPENROUTER_API_KEY or ANTHROPIC/OPENAI/XAI/GEMINI_API_KEY, HL_KEY_CLAUDE|GPT|GROK|GEMINI, TICK_SECRET.
- CA: `scripts/set-ca.sh 0xCA [montra_url]`. Burns indexed from Elysium RPC (Transfer → 0x…dEaD).
- Local: `npm run tick` (writes .data/state.json).
