# 各サンプルの build.sh が読み込む共通の関数。
#
#   . "$(dirname "$0")/../../scripts/lib.sh"
#   begin <ユースケース名>
#   need cargo "Rust を入れる：https://rustup.rs"     足りなければスキップ（終了コード 77）
#   step "<説明>" <コマンド...>                        パッケージング以外の工程。時間を記録する
#   pack <msi|pkg|dmg> <出力ファイル> [Kompou の引数...]  ビルドし、成果物を検査して記録する
#
# 環境変数：
#   KOMPOU          使う Kompou のパス（省略時は自動で探す）
#   KOMPOU_RESULTS  結果を追記する TSV（build-all.sh が設定する）

set -euo pipefail

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
HERE=$(cd "$(dirname "$0")" && pwd)
export PATH="$ROOT/.tools/bin:$ROOT/.tools/go/bin:$PATH"
if [ -x "$ROOT/.tools/go/bin/go" ]; then export GOPATH="$ROOT/.tools/gopath" GOCACHE="$ROOT/.tools/gocache" GOFLAGS=-modcacherw; fi
cd "$HERE"

die() { echo "エラー：$*" >&2; exit 1; }
skip() { echo "スキップ：$*" >&2; record package "${1%% *}" skip "" "" "" "$*"; exit 77; }

case "$(uname -s)" in
  Darwin) HOST_OS=macOS ;;
  Linux) HOST_OS=Linux ;;
  *) HOST_OS=Windows ;;
esac

# pkg / dmg を作れる Kompou を探す：KOMPOU → PATH → 参照資料の中の配布物
# 1.3.0 より前の版は MSI しか作れないので、見つけても使わない
can_build_pkg() { "$1" targets --json 2>/dev/null | jq -e '.targets[] | select(.name == "pkg" and .available)' >/dev/null 2>&1; }
find_kompou() {
  local c
  if [ -n "${KOMPOU:-}" ]; then
    can_build_pkg "$KOMPOU" || die "KOMPOU=${KOMPOU} は実行できないか、pkg / dmg に対応していない。1.3.0 以降が必要"
    export KOMPOU; return 0
  fi
  for c in "$(command -v kompou || true)" "$ROOT"/.ref/kompou-*/bin/kompou; do
    if [ -x "$c" ] && can_build_pkg "$c"; then KOMPOU=$c; export KOMPOU; return 0; fi
  done
  die "pkg / dmg に対応した Kompou（1.3.0 以降）が見つからない。環境変数 KOMPOU にパスを設定する"
}

# 経過時間用の時計。PC がスリープしている間は進まない（macOS は CLOCK_UPTIME_RAW、ほかは CLOCK_MONOTONIC）
now() { perl -MTime::HiRes=clock_gettime -e 'printf "%.3f", clock_gettime($^O eq "darwin" ? 8 : 1)'; }
elapsed() { perl -e 'printf "%.2f", $ARGV[1] - $ARGV[0]' "$1" "$2"; }
size_of() { wc -c < "$1" | tr -d ' '; }

# 種類 ターゲット 結果 秒 バイト ファイル 備考
record() {
  [ -n "${KOMPOU_RESULTS:-}" ] || return 0
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "${USECASE:-?}" "$HOST_OS" "$@" >> "$KOMPOU_RESULTS"
}

begin() {
  USECASE=$1
  find_kompou
  mkdir -p out
  echo "== ${USECASE}（$("$KOMPOU" --version)、${HOST_OS}）"
}

need() { command -v "$1" >/dev/null 2>&1 || skip "$1 がない。$2"; }

step() {
  local what=$1 t0 t1; shift
  echo "-- $what"
  t0=$(now)
  if ! "$@"; then record build - fail "" "" "" "$what"; die "$what に失敗した"; fi
  t1=$(now)
  record build - ok "$(elapsed "$t0" "$t1")" "" "" "$what"
}

pack() {
  local target=$1 out=$2 t0 t1 sec note log; shift 2
  rm -f "$out"
  mkdir -p "$(dirname "$out")"
  t0=$(now)
  if ! log=$("$KOMPOU" build "$@" --target "$target" -o "$out" 2>&1); then
    echo "$log"
    record package "$target" fail "" "" "$(basename "$out")" "kompou build が失敗"
    die "$out を作れなかった"
  fi
  t1=$(now); sec=$(elapsed "$t0" "$t1")
  echo "$log"
  # --baseline の検査は、版が下がっても警告だけで、終了コードは 0 になる。警告もここで失敗にする
  if grep -q '^warning KOMPOU60' <<<"$log"; then
    record package "$target" fail "$sec" "$(size_of "$out")" "$(basename "$out")" "前の版との比較で警告"
    die "$out は、前の版から正しく更新できない可能性がある（上の警告を参照）"
  fi
  if ! note=$(check_package "$out"); then
    record package "$target" fail "$sec" "$(size_of "$out")" "$(basename "$out")" "検査に失敗"
    die "$out の検査に失敗した：$note"
  fi
  record package "$target" ok "$sec" "$(size_of "$out")" "$(basename "$out")" "$note"
  echo "   $target ${sec} 秒、$(size_of "$out") バイト。$note"
}

# 成果物がその形式として読めるかを調べる。インストールはしない。
check_package() {
  local f=$1 tmp n
  case "$f" in
    *.msi)
      n=$("$KOMPOU" inspect "$f" | jq '.files | length') || { echo "inspect で読めない"; return 1; }
      echo "inspect で読めた（${n} ファイル）" ;;
    *.pkg)
      [ "$HOST_OS" = macOS ] || { echo "未検査（pkgutil は macOS のみ）"; return 0; }
      tmp=$(mktemp -d)
      pkgutil --expand-full "$f" "$tmp/x" >/dev/null 2>&1 || { rm -rf "$tmp"; echo "pkgutil で展開できない"; return 1; }
      n=$(find "$tmp/x" -path '*/Payload/*' \( -type f -o -type l \) | wc -l | tr -d ' ')
      rm -rf "$tmp"
      echo "pkgutil で展開できた（${n} ファイル）" ;;
    *.dmg)
      [ "$HOST_OS" = macOS ] || { echo "未検査（hdiutil は macOS のみ）"; return 0; }
      hdiutil verify -quiet "$f" >/dev/null 2>&1 || { echo "hdiutil の検証に失敗"; return 1; }
      echo "hdiutil の検証に合格" ;;
  esac
}

# 成果物の中身についての期待を確かめる。外れたら止まる。
msi_paths() { "$KOMPOU" inspect "$1" | jq -r '.files[].path'; }
pkg_paths() {
  local tmp; tmp=$(mktemp -d)
  pkgutil --expand-full "$1" "$tmp/x" >/dev/null
  (cd "$tmp/x" && find . -path '*/Payload/*' \( -type f -o -type l \) | sed 's|^\./[^/]*/Payload||' | sort)
  rm -rf "$tmp"
}
# pkg の中身を、インストール後と同じフォルダー構成で取り出す（macOS のみ）
extract_pkg() {
  local tmp p; tmp=$(mktemp -d)
  pkgutil --expand-full "$1" "$tmp/x" >/dev/null
  rm -rf "$2"; mkdir -p "$2"
  for p in "$tmp"/x/*/Payload; do ditto "$p" "$2"; done
  rm -rf "$tmp"
}
# Go のプログラムを 1 つの OS・CPU 向けにビルドする：go_build <フォルダー> <os> <arch> <出力> [ldflags]
go_build() {
  local out; out=$(cd "$(dirname "$4")" && pwd)/$(basename "$4")
  (cd "$1" && CGO_ENABLED=0 GOOS=$2 GOARCH=$3 go build -trimpath -ldflags "-s -w ${5:-}" -o "$out" .)
}
# Intel 用と Apple シリコン用を 1 つにまとめる（lipo と違い、どの OS でも動く）
make_universal() { go run "$ROOT/scripts/makefat.go" "$@"; }

expect_path() {
  local f=$1 want=$2 list
  case "$f" in
    *.msi) list=$(msi_paths "$f") ;;
    *.pkg) [ "$HOST_OS" = macOS ] || return 0; list=$(pkg_paths "$f") ;;
  esac
  if ! grep -qxF -- "$want" <<<"$list"; then
    record package "${f##*.}" fail "" "" "$(basename "$f")" "想定した場所にない：$want"
    die "$(basename "$f") に $want がない。あるもの：
$list"
  fi
  echo "   確認：$want"
}
