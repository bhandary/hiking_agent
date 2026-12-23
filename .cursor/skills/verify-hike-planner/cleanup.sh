#!/usr/bin/env bash
# Stop the processes this verification run started. Does not delete proof files.
set -euo pipefail

pid_file="${HIKE_VERIFY_PIDS:-/tmp/hike-planner-verify.pids}"
proof_dir="${HIKE_PROOF_DIR:-/tmp/hike-planner-proof}"

if [[ ! -f "${pid_file}" ]]; then
  echo "cleanup: no pid file at ${pid_file}"
  exit 0
fi

while read -r pid; do
  [[ -z "${pid}" ]] && continue
  if kill -0 "${pid}" 2>/dev/null; then
    kill "${pid}" 2>/dev/null || true
    echo "cleanup: stopped ${pid}"
  else
    echo "cleanup: ${pid} was not running"
  fi
done < "${pid_file}"

rm -f "${pid_file}"
echo "cleanup: proof files left in ${proof_dir}"
