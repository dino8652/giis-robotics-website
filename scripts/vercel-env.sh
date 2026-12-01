#!/usr/bin/env bash
# Copies this site's settings from .env.local to your Vercel project, so you never paste keys by hand.
# You run it; the values go from your file straight to Vercel and are never printed.
#
#   bash scripts/vercel-env.sh          preview only: lists what would be sent (names, never values)
#   bash scripts/vercel-env.sh --go     sends the Production settings
#   bash scripts/vercel-env.sh --preview   also sets up Preview (see below)
#
# Needs once:  npx vercel login   then   npx vercel link   (in this folder)
set -euo pipefail
cd "$(dirname "$0")/.."

GO=0; PREVIEW=0
for a in "$@"; do case "$a" in --go) GO=1;; --preview) PREVIEW=1;; esac; done
if command -v vercel >/dev/null 2>&1; then V="vercel"; else V="npx --yes vercel@latest"; fi
get() { sed -n "s/^$1=//p" .env.local | tail -1 | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }

# Production gets the real values. SITE_URL is forced to the live address, never localhost.
PROD_VARS=(AUTH_SECRET CRON_SECRET RESEND_API_KEY RESEND_SEGMENT_ID NEWSLETTER_FROM NEWSLETTER_REPLY_TO UPSTASH_REDIS_REST_URL UPSTASH_REDIS_REST_TOKEN OPENROUTER_API_KEY REV_DAILY_CAP)

[ -f .env.local ] || { echo "No .env.local here."; exit 1; }
if [ "$GO" = 1 ] || [ "$PREVIEW" = 1 ]; then
  $V whoami >/dev/null 2>&1 || { echo "Not logged in. Run: npx vercel login"; exit 1; }
  [ -f .vercel/project.json ] || { echo "Not linked. Run: npx vercel link"; exit 1; }
fi

# Is NAME really set for ENV in Vercel? (names only; Vercel never shows values)
present() { $V env ls --environment "$2" 2>/dev/null | grep -Eq "^[[:space:]]+$1[[:space:]]"; }

push() { # name value environment. Says "sent" only after Vercel's own list confirms it.
  if present "$1" "$3"; then echo "  already   $1 -> $3 (left as is; remove it in Vercel first to replace)"; return; fi
  local out; out="$(printf %s "$2" | $V env add "$1" "$3" --yes --non-interactive 2>&1 || true)"  # no questions, even in an interactive terminal
  if present "$1" "$3"; then echo "  sent      $1 -> $3"; else
    echo "  FAILED    $1 -> $3"
    printf '%s\n' "$out" | grep -vE '^[[:space:]]*$|claude-code-hint' | tail -4 | sed 's/^/            vercel said: /'
  fi
}

echo "PRODUCTION"
echo "  SITE_URL = https://www.giisrobotics.com (fixed)"
[ "$GO" = 1 ] && push SITE_URL "https://www.giisrobotics.com" production
for k in "${PROD_VARS[@]}"; do
  v="$(get "$k")"
  if [ -z "$v" ]; then
    case "$k" in
      UPSTASH_*) echo "  MISSING   $k  (required: sign-in stays off without it)";;
      OPENROUTER_API_KEY) echo "  not set   $k  (optional: REV answers from built-in knowledge without an AI key)";;
      *) echo "  MISSING   $k";;
    esac
  else
    echo "  ready     $k"
    [ "$GO" = 1 ] && push "$k" "$v" production
  fi
done

if [ "$PREVIEW" = 1 ]; then
  echo; echo "PREVIEW (test deployments): fresh secrets, and NEVER your real Resend key or member list"
  push AUTH_SECRET "$(openssl rand -base64 48 | tr -d '/+=\n')" preview
  push CRON_SECRET "$(openssl rand -base64 48 | tr -d '/+=\n')" preview
  push NEWSLETTER_FROM "$(get NEWSLETTER_FROM)" preview
  for k in UPSTASH_REDIS_REST_URL UPSTASH_REDIS_REST_TOKEN; do v="$(get "$k")"; [ -n "$v" ] && push "$k" "$v" preview; done  # counters only, safe to share
  echo "  Preview has no Resend key on purpose: test deployments cannot email anyone."
  echo "  To test emails on previews, create a SEPARATE Resend key and segment, then add them in Vercel for Preview only."
fi
[ "$GO" = 1 ] || [ "$PREVIEW" = 1 ] || { echo; echo "Nothing was sent. Add --go to send Production."; }
