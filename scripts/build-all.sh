#!/usr/bin/env bash
# 全サンプルを順にビルドし、結果を表にまとめる。
#
#   scripts/build-all.sh                  全部
#   scripts/build-all.sh <ユースケース>...  指定したものだけ
#   scripts/build-all.sh --update-report  全部ビルドし、docs/build-report.md の表も更新する
#
# 1 つ失敗しても残りを続ける。必要なツールがないサンプルはスキップとして記録する。
# 終了コード：失敗が 1 つでもあれば 1、なければ 0（スキップは失敗に数えない）
#
# macOS で長時間動かすときは、スリープで止まらないよう電源につないで実行する：
#   caffeinate -s scripts/build-all.sh
set -uo pipefail
cd "$(dirname "$0")/.."

update=
if [ "${1:-}" = --update-report ]; then update=1; shift; fi
[ -z "$update" ] || [ $# -eq 0 ] || { echo "エラー：--update-report は全件のときだけ使える（表がその分だけに置き換わるため）" >&2; exit 2; }
cases=("$@")
[ $# -gt 0 ] || cases=(
  windows-release-from-mac internal-tools-and-configs it-admin-mdm-packaging
  ci-runner-consolidation split-build-and-packaging saas-agent-distribution
  tauri-app-release rust-gui-release java-app-packaging js-cli-release
  ai-built-tools audio-plugin-release msi-inspection installer-migration
  game-release
)

mkdir -p out/logs
export KOMPOU_RESULTS=$PWD/out/build-results.tsv
: > "$KOMPOU_RESULTS"
failed=0
for c in "${cases[@]}"; do
  [ -x "$c/example/build.sh" ] || { echo "エラー：$c/example/build.sh がない" >&2; exit 2; }
  "$c/example/build.sh" > "out/logs/$c.log" 2>&1
  case $? in
    0) echo "成功      $c" ;;
    77) echo "スキップ  ${c}：$(grep '^スキップ：' "out/logs/$c.log" | tail -1)" ;;
    *) failed=$((failed + 1)); echo "失敗      ${c}（out/logs/$c.log）"; tail -5 "out/logs/$c.log" | sed 's/^/    /' ;;
  esac
done

# TSV の列：ユースケース OS 種類 ターゲット 結果 秒 バイト ファイル 備考
label='function r(x) { return (x == "ok") ? "成功" : ((x == "skip") ? "スキップ" : "失敗") }
function size(b) { return (b == "") ? "-" : ((b < 1048576) ? sprintf("%.0f KB", b / 1024) : sprintf("%.1f MB", b / 1048576)) }
function dash(x) { return (x == "") ? "-" : x }'
{
  echo '### パッケージング'
  echo
  echo '| ユースケース | ターゲット | ホスト OS | 結果 | 所要時間（秒） | 成果物のサイズ | 成果物 | 備考 |'
  echo '| --- | --- | --- | --- | ---: | ---: | --- | --- |'
  awk -F'\t' "$label"' $3 == "package" { t = ($4 == "msi") ? "MSI" : (($4 ~ /^(pkg|dmg)$/) ? $4 : "-")
    printf "| %s | %s | %s | %s | %s | %s | %s | %s |\n", $1, t, $2, r($5), dash($6), size($7), (($8 == "") ? "-" : ("`" $8 "`")), $9 }' "$KOMPOU_RESULTS" || exit 1
  echo
  echo '### ビルドなど、パッケージング以外の工程'
  echo
  echo '| ユースケース | 工程 | ホスト OS | 結果 | 所要時間（秒） |'
  echo '| --- | --- | --- | --- | ---: |'
  awk -F'\t' "$label"' $3 == "build" { printf "| %s | %s | %s | %s | %s |\n", $1, $9, $2, r($5), dash($6) }' "$KOMPOU_RESULTS" || exit 1
} > out/build-results.md || { echo "エラー：結果の表を作れなかった" >&2; exit 2; }
echo "結果：out/build-results.md"

if [ -n "$update" ]; then
  perl -0 -i -pe 'BEGIN { local $/; open my $f, "<", "out/build-results.md" or die; our $t = <$f> }
    s/(<!-- build-all:begin -->\n).*?(<!-- build-all:end -->)/$1\n$t\n$2/s or die "docs/build-report.md に目印がない\n"' docs/build-report.md || { echo "エラー：docs/build-report.md を更新できなかった" >&2; exit 2; }
  echo "docs/build-report.md の表を更新した。HTML は node scripts/docs/build.mjs で作り直す"
fi
[ "$failed" -eq 0 ]
