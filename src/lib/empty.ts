import { AGENTS, PAPER_START, type AgentId, type AgentState, type State } from "./config";
export function emptyState(): State {
  const agents = {} as Record<AgentId, AgentState>;
  for (const a of AGENTS) agents[a.id] = { mode: "waiting", cash: PAPER_START, positions: [], equity: PAPER_START, history: [[Date.now(), PAPER_START]], realized: 0, trades: 0, wins: 0 };
  return { v: 1, updatedAt: 0, agents, feed: [], pending: [], burns: [], burnScanBlock: 0, mids: {} };
}
