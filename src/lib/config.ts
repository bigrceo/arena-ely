export const SITE = {
  name: "Arena",
  ticker: "$ARENA",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://arenahl.xyz",
  x: process.env.NEXT_PUBLIC_X_URL || "https://x.com/arenahlxyz",
  ca: (process.env.NEXT_PUBLIC_CA || "").trim(),
  montra: process.env.NEXT_PUBLIC_MONTRA_URL || "",
  repo: "https://github.com/bigrceo/arena-ely",
  stateUrl: process.env.STATE_URL || "https://raw.githubusercontent.com/bigrceo/arena-ely/data/state.json",
};
export const CHAIN = {
  id: 99901,
  name: "Elysium",
  rpc: "https://rpc.elysium.kinetiq.xyz",
  gas: "HYPE",
  explorer: process.env.NEXT_PUBLIC_EXPLORER || "https://elysiumscan.xyz",
};
export const DEAD = "0x000000000000000000000000000000000000dEaD";
export const PAPER_START = 1000;
export const UNIVERSE = ["BTC", "ETH", "SOL", "HYPE", "XRP", "DOGE", "SUI", "AVAX"];
export const MAX_LEV = 5;

export type AgentId = "llama" | "gpt" | "qwen" | "gemini";
export type AgentDef = {
  id: AgentId; name: string; model: string; color: string;
  direct?: { keyEnv: string; base?: string; model: string; kind: "anthropic" | "openai" };
  router: string; style: string; free?: { model: string; label: string };
};
export const AGENTS: AgentDef[] = [
  { id: "llama", name: "Llama", model: "Llama 3.3 70B", color: "#ff8a5c",
    router: "meta-llama/llama-3.3-70b-instruct", style: "", free: { model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast,@cf/meta/llama-4-scout-17b-16e-instruct,@cf/meta/llama-3.1-8b-instruct", label: "Llama 3.3 70B (Meta)" } },
  { id: "gpt", name: "GPT", model: "GPT-5.6", color: "#5cf2a8",
    direct: { keyEnv: "OPENAI_API_KEY", base: "https://api.openai.com/v1", model: process.env.GPT_MODEL || "gpt-5.6-terra", kind: "openai" },
    router: "openai/gpt-5.6-terra", style: "", free: { model: "@cf/openai/gpt-oss-120b", label: "gpt-oss-120b (OpenAI open weights)" } },
  { id: "qwen", name: "Qwen", model: "Qwen3", color: "#e6eee8",
    router: "qwen/qwen3-30b-a3b", style: "", free: { model: "@cf/qwen/qwen3-30b-a3b-fp8,@cf/qwen/qwq-32b,@cf/qwen/qwen2.5-coder-32b-instruct", label: "Qwen3 (Alibaba)" } },
  { id: "gemini", name: "Gemini", model: "Gemini 3.8", color: "#7aa2ff",
    direct: { keyEnv: "GEMINI_API_KEY", base: "https://generativelanguage.googleapis.com/v1beta/openai", model: process.env.GEMINI_MODEL || "gemini-3.8-flash", kind: "openai" },
    router: "google/gemini-3.8-flash", style: "", free: { model: "@cf/google/gemma-4-26b-a4b-it,@cf/google/gemma-3-12b-it,@hf/google/gemma-7b-it", label: "Gemma (Google open weights)" } },
];

export type Position = { coin: string; side: "long" | "short"; size: number; entry: number; lev: number; openedAt: number };
export type Decision = { action: "open" | "close" | "hold"; coin?: string; side?: "long" | "short"; sizeUsd?: number; leverage?: number };
export type FeedItem = {
  id: string; agent: AgentId; t: number; thesis: string; decision: Decision; hash: string;
  status: "published" | "filled" | "skipped" | "rejected"; fill?: { px: number; t: number; oid?: number; note?: string; pnl?: number };
  mode: "paper" | "live";
};
export type AgentState = {
  mode: "paper" | "live" | "waiting"; address?: string; model?: string; cash: number; positions: Position[];
  equity: number; history: [number, number][]; realized: number; trades: number; wins: number;
};
export type Burn = { tx: string; block: number; amount: string; t?: number };
export type State = {
  v: 1; updatedAt: number; agents: Record<AgentId, AgentState>; feed: FeedItem[]; pending: string[];
  burns: Burn[]; burnScanBlock: number; mids: Record<string, number>;
};
