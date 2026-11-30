// Generates one Hyperliquid account key per AI. Prints env lines; keep them out of git.
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
for (const id of ["CLAUDE", "GPT", "GROK", "GEMINI"]) { const k = generatePrivateKey(); console.log(`HL_KEY_${id}=${k}  # ${privateKeyToAccount(k).address}`); }
