#!/usr/bin/env bash
set -euo pipefail

BASE_URL=${1:-http://localhost:3003}
LANGUAGE=${AI_SMOKE_LANGUAGE:-ar}
PROMPT=${AI_SMOKE_PROMPT:-"ما هو جدول الري المثالي للطماطم؟"}
TIMEOUT=${AI_SMOKE_TIMEOUT:-30}

if ! command -v node >/dev/null 2>&1; then
  echo "smoke-ai: node is required to build the request payload" >&2
  exit 1
fi

PAYLOAD=$(node -e "const [prompt, language] = process.argv.slice(1); console.log(JSON.stringify({ messages: [{ role: 'user', content: prompt }], language }));" "$PROMPT" "$LANGUAGE")

TMP_HEADERS=$(mktemp)
trap 'rm -f "$TMP_HEADERS"' EXIT

RESPONSE=$(curl --silent --show-error --no-buffer \
  --request POST "$BASE_URL/api/ai-assistant" \
  --header "Content-Type: application/json" \
  --data "$PAYLOAD" \
  --max-time "$TIMEOUT" \
  --dump-header "$TMP_HEADERS")

if [[ -z "$RESPONSE" ]]; then
  echo "smoke-ai: empty response from $BASE_URL" >&2
  exit 2
fi

if grep -qi "Unsupported model version" <<<"$RESPONSE"; then
  echo "smoke-ai: endpoint responded with Unsupported model version" >&2
  exit 3
fi

USED_MODEL=$(grep -i "^x-ai-used-model:" "$TMP_HEADERS" | tail -n 1 | cut -d':' -f2- | xargs)
FALLBACK_FLAG=$(grep -i "^x-ai-fallback:" "$TMP_HEADERS" | tail -n 1 | cut -d':' -f2- | xargs)

if [[ -n "$USED_MODEL" ]]; then
  echo "✔ Used model: $USED_MODEL"
fi

if [[ "$FALLBACK_FLAG" == "1" ]]; then
  echo "ℹ️ Fallback model was used for this response"
fi

echo "--- Response preview ---"
printf '%s\n' "$RESPONSE" | head -n 20
