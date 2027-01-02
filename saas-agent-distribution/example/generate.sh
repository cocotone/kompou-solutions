#!/usr/bin/env bash
# 顧客の一覧を読み、顧客ごとの MSI と pkg を out/<顧客 ID>/ にまとめて作る。
#
#   ./generate.sh [customers/customers.json] [同時に作る数]
set -euo pipefail
cd "$(dirname "$0")"
LIST=${1:-customers/customers.json}
JOBS=${2:-4}
export KOMPOU=${KOMPOU:-kompou} AGENT_VERSION=${AGENT_VERSION:-1.0.0}

# ID はフォルダー名とファイル名になるので、使える文字を限る。値が欠けた顧客があれば、何も作らずに止める
jq -e 'length > 0
  and all(.[]; (.id | test("^[a-z0-9][a-z0-9-]*$")) and (.tenantId | length > 0) and (.endpoint | startswith("https://")))
  and (map(.id) | length == (unique | length))' "$LIST" >/dev/null || {
  echo "エラー：${LIST} に、ID の重複か、id・tenantId・endpoint の誤りがある" >&2; exit 1; }

one() {
  local dir=out/$1 log
  mkdir -p "$dir"
  jq --arg id "$1" '.[] | select(.id == $id) | { tenantId, endpoint }' "$2" > "$dir/agent.json"
  for t in msi pkg; do
    log=$(CUSTOMER_CONFIG="$dir/agent.json" "$KOMPOU" build installer.ts --target "$t" \
      -o "$dir/example-agent-$AGENT_VERSION-$1.$t" 2>&1) || { echo "$1 の $t に失敗：$log" >&2; return 1; }
  done
  echo "$1"
}
export -f one
jq -r '.[].id' "$LIST" | xargs -P "$JOBS" -I{} bash -c 'one "$1" "$2"' _ {} "$LIST"
