#!/usr/bin/env bash
# Adds the DNS records giisrobotics.com needs (the website on Vercel, and the email-sending records for
# Resend) to your Cloudflare zone. You run it; the token is read from .env.local and never printed.
#
#   bash scripts/cloudflare-dns.sh          show the plan: what exists, what would be added (changes nothing)
#   bash scripts/cloudflare-dns.sh --go     add what is missing
#
# Needs in .env.local:  CLOUDFLARE_API_TOKEN (DNS Edit on this one zone)  and  CLOUDFLARE_ZONE_ID
# It only ADDS records. A record that already exists with the same value is skipped; one that exists
# with a different value is reported and left alone. Everything is added as DNS only (not proxied),
# which is what Vercel and Resend need.
set -euo pipefail
cd "$(dirname "$0")/.."

GO=0; [ "${1:-}" = "--go" ] && GO=1
ZONE_NAME="giisrobotics.com"
get() { sed -n "s/^$1=//p" .env.local 2>/dev/null | tail -1 | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
TOKEN="$(get CLOUDFLARE_API_TOKEN)"; ZONE="$(get CLOUDFLARE_ZONE_ID)"

# type | name | content | priority (MX only)
RECORDS=(
  "A|$ZONE_NAME|216.198.79.1|"
  "CNAME|www.$ZONE_NAME|5f098f3837964cac.vercel-dns-017.com|"
  "TXT|resend._domainkey.news.$ZONE_NAME|p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDjT3gaXW83a980afLIICUtpaBrcfkxluatHzSJ4nbM+Qc+3sWUkbNbzza1vBWcVe39XTBxSyh6bngr5e7PjRCrwYrYnjFLFvzwBDp5kRRacAlhnY9ycMk8g1jP+yryTFVTANv5X8dc9qDN6+S4myOYRlygGwXQyf+FCMlVGt+cTQIDAQAB|"
  "MX|send.news.$ZONE_NAME|feedback-smtp.ap-northeast-1.amazonses.com|10"
  "TXT|send.news.$ZONE_NAME|v=spf1 include:amazonses.com ~all|"
  "CNAME|rsend.news.$ZONE_NAME|send.forge.rmta.net|"
  "TXT|_dmarc.news.$ZONE_NAME|v=DMARC1; p=none; rua=mailto:giisrobotics@gmail.com|"
)

echo "Zone: $ZONE_NAME"
echo "Token: $([ -n "$TOKEN" ] && echo "found in .env.local" || echo "MISSING (add CLOUDFLARE_API_TOKEN)")   Zone ID: $([ -n "$ZONE" ] && echo "found" || echo "MISSING (add CLOUDFLARE_ZONE_ID)")"
if [ -z "$TOKEN" ] || [ -z "$ZONE" ]; then
  echo; echo "Planned records (nothing contacted yet):"
  for r in "${RECORDS[@]}"; do IFS='|' read -r t n c p <<<"$r"; printf "  %-6s %-46s %s\n" "$t" "$n" "$(echo "$c" | cut -c1-48)"; done
  exit 0
fi

api() { curl -sS -m 30 -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" "$@"; }

echo; [ "$GO" = 1 ] && echo "Adding what is missing:" || echo "Plan (add --go to apply):"
for r in "${RECORDS[@]}"; do
  IFS='|' read -r t n c p <<<"$r"
  existing="$(api -G "https://api.cloudflare.com/client/v4/zones/$ZONE/dns_records" --data-urlencode "type=$t" --data-urlencode "name=$n")"
  verdict="$(printf '%s' "$existing" | CONTENT="$c" python3 -c '
import json, os, sys
d = json.load(sys.stdin)
if not d.get("success"):
    print("error: " + (d.get("errors") or [{}])[0].get("message", "request failed")); sys.exit()
want = os.environ["CONTENT"].strip().strip(chr(34))
have = [x["content"].strip().strip(chr(34)) for x in d.get("result", [])]
print("same" if want in have else ("different" if have else "missing"))')"
  case "$verdict" in
    same)      printf "  %-6s %-46s already there\n" "$t" "$n" ;;
    different) printf "  %-6s %-46s EXISTS WITH A DIFFERENT VALUE: left alone, check it in Cloudflare\n" "$t" "$n" ;;
    error*)    printf "  %-6s %-46s %s\n" "$t" "$n" "$verdict"; echo "Stopping: fix the token or Zone ID first."; exit 1 ;;
    missing)
      if [ "$GO" = 1 ]; then
        body="$(T="$t" N="$n" C="$c" P="$p" python3 -c '
import json, os
b = {"type": os.environ["T"], "name": os.environ["N"], "content": os.environ["C"], "ttl": 1, "proxied": False}
if os.environ["P"]: b["priority"] = int(os.environ["P"])
print(json.dumps(b))')"
        res="$(api -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE/dns_records" --data "$body" | python3 -c '
import json, sys
d = json.load(sys.stdin); print("added" if d.get("success") else "FAILED: " + (d.get("errors") or [{}])[0].get("message", "?"))')"
        printf "  %-6s %-46s %s\n" "$t" "$n" "$res"
      else
        printf "  %-6s %-46s would add\n" "$t" "$n"
      fi ;;
  esac
done
[ "$GO" = 1 ] && echo && echo "Done. When finished, delete the token in Cloudflare (My Profile, API Tokens)."
