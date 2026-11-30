#!/usr/bin/env bash
# Usage: scripts/set-ca.sh 0xCA [montra_url]  — puts the CA on the site + burn indexer, redeploys (~1 min).
set -euo pipefail
CA="${1:?usage: set-ca.sh 0xCA [montra_url]}"; MONTRA="${2:-}"
[[ "$CA" =~ ^0x[0-9a-fA-F]{40}$ ]] || { echo "bad CA"; exit 1; }
cd "$(dirname "$0")/.."
B=$(curl -s -X POST https://rpc.elysium.kinetiq.xyz -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber"}' | sed -E 's/.*"result":"(0x[0-9a-f]+)".*/\1/')
FROM=$(( B - 2000 ))
node -e 'const fs=require("fs");let s=fs.readFileSync("wrangler.jsonc","utf8");s=s.replace(/"NEXT_PUBLIC_CA": "[^"]*"/,`"NEXT_PUBLIC_CA": "${process.argv[1]}"`).replace(/"CA_FROM_BLOCK": "[^"]*"/,`"CA_FROM_BLOCK": "${process.argv[2]}"`);fs.writeFileSync("wrangler.jsonc",s)' "$CA" "$FROM"
NEXT_PUBLIC_CA="$CA" NEXT_PUBLIC_MONTRA_URL="$MONTRA" npx next build >/dev/null
npx wrangler deploy 2>&1 | grep -E "https://"
NEXT_PUBLIC_CA="$CA" NEXT_PUBLIC_MONTRA_URL="$MONTRA" NEXT_PUBLIC_API=https://arena.qubit-web.workers.dev npx next build >/dev/null
echo arenahl.xyz > out/CNAME; touch out/.nojekyll
D=$(mktemp -d); cp -R out/. "$D"; (cd "$D" && git init -q -b gh-pages && git add -A && git commit -qm "CA $CA" && git push -qf https://github.com/bigrceo/arena-ely.git gh-pages)
echo "CA $CA live, burn indexer from block $FROM"
