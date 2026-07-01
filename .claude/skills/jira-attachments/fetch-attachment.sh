#!/usr/bin/env bash
# Download a single Jira attachment by ID using a personal Atlassian API token.
#
# Usage: fetch-attachment.sh <attachment_id> <output_path>
#
# Auth (from shell profile / env):
#   ATLASSIAN_EMAIL      - email on your Atlassian account (e.g. you@o3apps.com)
#   ATLASSIAN_API_TOKEN  - token from id.atlassian.com/manage-profile/security/api-tokens
#   ATLASSIAN_SITE       - optional, defaults to o3apps.atlassian.net
#
# Notes:
#  - Uses the SITE url form (Basic auth), NOT api.atlassian.com/ex/jira (that gateway
#    only accepts OAuth Bearer tokens).
#  - The content endpoint 302-redirects to a pre-signed media URL on another host;
#    curl -L follows it. Credentials are intentionally NOT resent cross-host (the
#    signed URL is self-authorizing), which is correct and safe.

set -euo pipefail

id="${1:?usage: fetch-attachment.sh <attachment_id> <output_path>}"
out="${2:?usage: fetch-attachment.sh <attachment_id> <output_path>}"
site="${ATLASSIAN_SITE:-o3apps.atlassian.net}"

: "${ATLASSIAN_EMAIL:?set ATLASSIAN_EMAIL in your shell profile (~/.zshrc)}"
: "${ATLASSIAN_API_TOKEN:?set ATLASSIAN_API_TOKEN in your shell profile (~/.zshrc)}"

url="https://${site}/rest/api/3/attachment/content/${id}"

http_code=$(curl -sS -L \
  -u "${ATLASSIAN_EMAIL}:${ATLASSIAN_API_TOKEN}" \
  -w '%{http_code}' -o "$out" "$url")

if [ "$http_code" != "200" ]; then
  echo "ERROR: HTTP $http_code fetching attachment ${id} from ${site}" >&2
  echo "--- first 500 bytes of response ---" >&2
  head -c 500 "$out" >&2 2>/dev/null || true
  echo >&2
  rm -f "$out"
  exit 1
fi

mime=$(file -b --mime-type "$out" 2>/dev/null || echo "unknown")
size=$(wc -c < "$out" | tr -d ' ')

# Guard against saving an auth/error page (HTML/JSON) as if it were the file.
case "$mime" in
  text/html|application/json)
    echo "ERROR: got '${mime}' back, not a binary attachment — likely an auth failure." >&2
    echo "Check ATLASSIAN_EMAIL / ATLASSIAN_API_TOKEN. First 300 bytes:" >&2
    head -c 300 "$out" >&2 2>/dev/null || true
    echo >&2
    rm -f "$out"
    exit 1
    ;;
esac

echo "saved: ${out} (${mime}, ${size} bytes)"
