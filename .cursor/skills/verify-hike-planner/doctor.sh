#!/usr/bin/env bash
# Read-only check: is this hike planner instance worth driving?
set -euo pipefail

ui_url="${HIKE_UI_URL:-http://127.0.0.1:3000}"
api_url="${HIKE_API_URL:-http://127.0.0.1:2024}"

ui_code="$(curl -s -o /dev/null -w '%{http_code}' "${ui_url}/")"
if [[ "${ui_code}" != "200" ]]; then
  echo "doctor: UI ${ui_url} returned HTTP ${ui_code}" >&2
  exit 1
fi

health="$(curl -sf "${api_url}/health")" || {
  echo "doctor: ${api_url}/health did not respond" >&2
  exit 1
}
if [[ "${health}" != *'"status":"ok"'* && "${health}" != *'"status": "ok"'* ]]; then
  echo "doctor: health was ${health}" >&2
  exit 1
fi

assistants="$(curl -sf -X POST "${api_url}/assistants/search" \
  -H 'content-type: application/json' \
  -d '{"limit":20}')" || {
  echo "doctor: ${api_url}/assistants/search did not respond" >&2
  exit 1
}
if [[ "${assistants}" != *'"graph_id":"hike_planner"'* && "${assistants}" != *'"graph_id": "hike_planner"'* ]]; then
  echo "doctor: assistants search did not list graph_id hike_planner" >&2
  exit 1
fi

echo "doctor: ok ui=${ui_url} api=${api_url}"
