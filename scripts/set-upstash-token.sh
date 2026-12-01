#!/usr/bin/env bash
# Saves your Upstash token to .env.local from the clipboard, but only if Upstash accepts it.
# Copy the token first (the REST API token in the Upstash console), then run:
#   bash scripts/set-upstash-token.sh
# Accepts a bare token, or a whole "redis://default:TOKEN@host" / redis-cli line (the token is pulled out).
# Never prints the token. Keeps a backup of .env.local as .env.local.bak before changing anything.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env.local ] || { echo "No .env.local here."; exit 1; }

raw="$(pbpaste)"
tok="$(printf '%s' "$raw" | sed -nE 's#.*redis://[^:[:space:]]*:([^@[:space:]]+)@.*#\1#p' | head -1)"
[ -n "$tok" ] || tok="$(printf '%s' "$raw" | tr -d '[:space:]"'"'")"
[ -n "$tok" ] || { echo "The clipboard is empty. Copy the token first."; exit 1; }

url="$(sed -n 's/^UPSTASH_REDIS_REST_URL=//p' .env.local | tail -1)"
[ -n "$url" ] || { echo "UPSTASH_REDIS_REST_URL is missing from .env.local."; exit 1; }

code="$(curl -s -o /dev/null -w '%{http_code}' -X POST "${url%/}/pipeline" -H "Authorization: Bearer $tok" -H 'Content-Type: application/json' -d '[["PING"]]')"
if [ "$code" != "200" ]; then
  echo "Upstash rejected that token (HTTP $code). Nothing was saved."
  echo "Copy the token from console.upstash.com -> your database -> REST API (the normal one, not read-only) and try again."
  exit 1
fi

cp .env.local .env.local.bak
if grep -q '^UPSTASH_REDIS_REST_TOKEN=' .env.local; then
  python3 - "$tok" <<'PY'
import sys
t=sys.argv[1]; L=open('.env.local').read().split('\n')
L=['UPSTASH_REDIS_REST_TOKEN='+t if l.startswith('UPSTASH_REDIS_REST_TOKEN=') else l for l in L]
open('.env.local','w').write('\n'.join(L))
PY
else
  printf 'UPSTASH_REDIS_REST_TOKEN=%s\n' "$tok" >> .env.local
fi
echo "Upstash accepted the token and it is saved in .env.local (backup: .env.local.bak)."
