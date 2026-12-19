#!/usr/bin/env bash
# MSI を、インストールせずに調べて報告書（Markdown）を出す。
#
#   ./review.sh <調べる.msi> [前の版.msi]
set -euo pipefail
KOMPOU=${KOMPOU:-kompou}
msi=$1 old=${2:-}

"$KOMPOU" inspect "$msi" | jq -r --arg file "$(basename "$msi")" '
  def section(title; rows): "\n## \(title)（\(rows | length) 件）\n\n" + (if rows == [] then "なし" else (rows | map("- " + .) | join("\n")) end);
  "# 審査メモ：\($file)\n",
  "- 製品：\(.package.productName) \(.package.productVersion)（\(.package.manufacturer)）",
  "- 製品コード：`\(.package.productCode)`",
  "- 管理者権限：\(if .scope.elevationRequired then "必要" else "不要" end)",
  section("置かれるファイル"; [.files[] | "`\(.path)`（\(.size) バイト）"]),
  section("レジストリ"; [.registry[] | "`\(.root)\\\(.key)` の `\(.name)`"]),
  section("Windows サービス"; [.services[] | "\(.name)（\(.account)）"]),
  section("環境変数"; [.environment[] | .name]),
  section("インストール中に動くプログラム";
    [.customActions[] | select(.kind != "Sets a property" and any(.scheduled[]; .onInstall))
      | "`\(.id)`\(if .elevated then "（管理者権限）" else "" end)：\(.kind)"]),
  section("アンインストール後に残るもの"; [.uninstall.leftovers[] | tostring])'

if [ -n "$old" ]; then
  printf '\n## 前の版（%s）との違い\n\n```text\n' "$(basename "$old")"
  "$KOMPOU" diff "$old" "$msi" || true
  echo '```'
fi
