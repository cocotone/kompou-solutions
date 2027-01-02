#!/usr/bin/env bash
# 既存の MSI を Kompou の定義に変換し、作り直したものが元と同じかを比べる。
#
#   ./migrate.sh <既存の.msi> <出力フォルダー>
set -euo pipefail
KOMPOU=${KOMPOU:-kompou}
msi=$1 out=$2
[ ! -e "$out" ] || { echo "エラー：$out がすでにある" >&2; exit 1; }
mkdir -p "$out"

"$KOMPOU" import "$msi" -o "$out/installer.ts"
"$KOMPOU" build "$out/installer.ts" -o "$out/rebuilt.msi"
echo "== 元の MSI との違い"
"$KOMPOU" diff "$msi" "$out/rebuilt.msi" --no-upgrade-check | tee "$out/diff.txt"
