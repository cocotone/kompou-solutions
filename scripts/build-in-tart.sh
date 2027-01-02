#!/usr/bin/env bash
# 全サンプルを、Tart の macOS 仮想マシン（VM）の中でビルドし、結果だけをこのリポジトリに反映する。
#
#   scripts/build-in-tart.sh                     全部ビルドし、docs/build-report.md の結果と HTML を更新する
#   scripts/build-in-tart.sh <ユースケース>...     指定したものだけビルドする（文書は更新しない）
#   scripts/build-in-tart.sh --rebuild [...]     道具を入れた VM を作り直してから、ビルドする
#
# - 初回は、道具（Go、Rust、JDK など）を入れた VM「kompou-solutions-build」を作る。2 回目からは、その複製でビルドする。
# - 複製は終わると消す。サンプルの成果物と道具は、この Mac には残らない。VM 自体は `tart delete kompou-solutions-build` で消せる。
# - 手元の変更（未コミットと、Git に未追加のファイル）も含めてビルドする。
# - 文書を更新するのは、全件が成功したときだけ。失敗かスキップが 1 つでもあれば、文書には触らず、終了コード 1 で終わる。
# - Kompou は、毎回、公開中の最新版にする。ほかの道具は、VM を作ったときの版のまま。
# - 結果の控えとログは out/tart/ に置く。
#
# 環境変数：TART_IMAGE（元にするイメージ）、TART_CPU（CPU の数）、TART_MEMORY（メモリ。MB）
#
# cargo-xwin は、Microsoft の CRT と Windows SDK を VM の中にダウンロードする。ライセンスを確認してから使うこと。
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=${TART_IMAGE:-ghcr.io/cirruslabs/macos-tahoe-base:latest}
BASE=kompou-solutions-build
VM=$BASE-$$           # この実行だけで使う VM。終わると消す
DISK=90               # GB。使った分だけ、この Mac の容量を使う
OUT=out/tart
CPU=${TART_CPU:-$(($(sysctl -n hw.ncpu) > 5 ? $(sysctl -n hw.ncpu) - 2 : 4))}
MEMORY=${TART_MEMORY:-$(($(sysctl -n hw.memsize) / 1048576 / 2))}

die() { echo "エラー：$*" >&2; exit 2; }
say() { echo "== $*"; }

rebuild=
if [ "${1:-}" = --rebuild ]; then rebuild=1; shift; fi
for c in "$@"; do
  case "$c" in -*) die "知らない指定：$c" ;; esac
  [ -x "$c/example/build.sh" ] || die "$c/example/build.sh がない"
done
command -v tart >/dev/null || die "tart がない：https://tart.run"
command -v node >/dev/null || die "node がない（HTML の作り直しに使う）"

# ---------- VM の中で動かすスクリプト ----------
guest() { cat <<'EOF'
set -euo pipefail
T=$HOME/tools W=$HOME/work
export PATH="$T/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/opt/homebrew/sbin:/usr/bin:/bin:/usr/sbin:/sbin"
export JAVA_HOME=$T/jdk/Contents/Home WINDOWS_JMODS=$T/jmods XWIN_CACHE_DIR=$HOME/cache/xwin LOVE_CACHE_DIR=$HOME/cache/love
export HOMEBREW_NO_ENV_HINTS=1 HOMEBREW_NO_INSTALL_CLEANUP=1

# 取得して、ハッシュを確かめる：fetch <URL> <SHA-256> <保存先>
fetch() {
  curl -fsSL --retry 3 -o "$3" "$1"
  echo "$2  $3" | shasum -a 256 -c - >/dev/null || { echo "ハッシュが違う：$1" >&2; return 1; }
}
# 広げたディスクを使えるようにする。起動の直後は失敗することがあるので、やり直す
grow_disk() {
  local i
  for i in 1 2 3 4 5 6; do
    sudo diskutil apfs resizeContainer "$(diskutil info -plist / | plutil -extract APFSPhysicalStores.0.APFSPhysicalStore raw -)" 0 >/tmp/resize.log 2>&1 && return 0
    sleep 10
  done
  cat /tmp/resize.log >&2; return 1
}
cargo_tools() {
  local d; d=$(mktemp -d)
  fetch https://github.com/rust-cross/cargo-xwin/releases/download/v0.25.0/cargo-xwin-v0.25.0.universal2-apple-darwin.tar.gz \
    55daad8f5c26263a94a08202784bc959d6001f361fc6a9a915ffaf2be44572cb "$d/xwin.tar.gz"
  fetch https://github.com/tauri-apps/tauri/releases/download/tauri-cli-v2.10.0/cargo-tauri-aarch64-apple-darwin.zip \
    2a826e1682ecb46fc3132b65e994aed11d96cc3d4da0f5685408794aee6906c6 "$d/tauri.zip"
  tar -xf "$d/xwin.tar.gz" -C "$T/bin" cargo-xwin
  ditto -xk "$d/tauri.zip" "$T/bin"
  chmod +x "$T/bin/cargo-xwin" "$T/bin/cargo-tauri"
}
# JDK と、同じ版の Windows 用 jmods
jdk() {
  local d api mac win; d=$(mktemp -d); api='https://api.adoptium.net/v3/assets/latest/25/hotspot?vendor=eclipse'
  mac=$(curl -fsSL --retry 3 "$api&os=mac&architecture=aarch64&image_type=jdk")
  win=$(curl -fsSL --retry 3 "$api&os=windows&architecture=x64&image_type=jmods")
  [ "$(jq -r '.[0].release_name' <<<"$mac")" = "$(jq -r '.[0].release_name' <<<"$win")" ] || { echo "JDK と jmods の版が違う" >&2; return 1; }
  fetch "$(jq -r '.[0].binary.package.link' <<<"$mac")" "$(jq -r '.[0].binary.package.checksum' <<<"$mac")" "$d/jdk.tar.gz"
  fetch "$(jq -r '.[0].binary.package.link' <<<"$win")" "$(jq -r '.[0].binary.package.checksum' <<<"$win")" "$d/jmods.zip"
  mkdir -p "$T/jdk"; tar -xf "$d/jdk.tar.gz" -C "$T/jdk" --strip-components 1
  ditto -xk "$d/jmods.zip" "$d/jmods"
  mv "$(dirname "$(find "$d/jmods" -name java.base.jmod)")" "$T/jmods"
}
# 並べて動かし、1 つでも失敗したら止まる
parallel() {
  local f p pids=() bad=0
  for f in "$@"; do (set -e; "$f") >"/tmp/$f.log" 2>&1 & pids+=($!); done
  for f in "$@"; do p=${pids[0]}; pids=("${pids[@]:1}"); wait "$p" && echo "   $f" || { bad=1; echo "   $f に失敗した"; tail -20 "/tmp/$f.log"; }; done
  return $bad
}
packages() { brew install go deno llvm rustup; brew install --cask cocotone/tap/kompou; }
rust() { rustup default stable; rustup target add x86_64-pc-windows-msvc aarch64-apple-darwin x86_64-apple-darwin; }

run_builds() { cd "$W" && scripts/build-all.sh "$@"; }

case $1 in
  prepare)
    mkdir -p "$T/bin" "$HOME/cache"
    grow_disk
    parallel packages cargo_tools jdk
    parallel rust ;;
  update) # Kompou だけは最新にする
    { brew update && brew upgrade --cask cocotone/tap/kompou; } >/tmp/update.log 2>&1 || { tail -20 /tmp/update.log >&2; exit 1; }
    kompou --version ;;
  build) shift; run_builds "$@" ;;
  versions)
    v() { "$@" 2>/dev/null | head -1 | grep -oE '[0-9]+(\.[0-9]+)+' | head -1; }
    echo "| Kompou | $(v kompou --version)（macOS universal 版） |"
    echo "| Rust | $(v rustc --version)、cargo-xwin $(v cargo-xwin --version)、tauri-cli $(v cargo-tauri --version) |"
    echo "| そのほか | Go $(v go version)、JDK $(sed -n 's/^JAVA_RUNTIME_VERSION="\([0-9.]*\).*/\1/p' "$JAVA_HOME/release")（Temurin）、Deno $(v deno --version)、Swift $(v swift --version) |" ;;
esac
EOF
}

# ---------- VM の操作 ----------
in_vm() { tart exec "$VM" /bin/bash guest.sh "$@"; }
start_vm() { # 起動し、コマンドを受け付けるまで待つ
  local t=$SECONDS
  nohup tart run --no-graphics --no-audio --no-clipboard "$VM" >"$OUT/logs/tart.log" 2>&1 </dev/null &
  until tart exec "$VM" true >/dev/null 2>&1; do
    kill -0 $! 2>/dev/null || die "VM が起動しない（macOS の VM は同時に 2 つまで）：$(cat "$OUT/logs/tart.log")"
    [ $((SECONDS - t)) -lt 180 ] || die "VM が 180 秒たっても応答しない：$(cat "$OUT/logs/tart.log")"
    sleep 2
  done
  guest | tart exec -i "$VM" /bin/bash -c 'cat > guest.sh'
}
# 手元のファイルを送る。Git が無視するもの（成果物、.tools、.ref など）は送らない
send_source() {
  git ls-files -coz --exclude-standard | while IFS= read -r -d '' f; do if [ -e "$f" ] || [ -L "$f" ]; then printf '%s\0' "$f"; fi; done |
    COPYFILE_DISABLE=1 tar --no-xattrs --null -T - -cf - | tart exec -i "$VM" /bin/bash -c 'rm -rf work && mkdir work && tar -xf - -C work'
}
cleanup() {
  tart stop "$VM" >/dev/null 2>&1 || true
  tart delete "$VM" >/dev/null 2>&1 || true
}
has_vm() { tart list --source local --quiet | grep -qxF "$1"; }
minutes() { if [ "$1" -ge 60 ]; then printf '%d 分 %d 秒' $(($1 / 60)) $(($1 % 60)); else printf '%d 秒' "$1"; fi; }

rm -rf "$OUT"; mkdir -p "$OUT/logs"
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP
caffeinate -i -w $$ & # 終わるまで、この Mac をスリープさせない

if [ -n "$rebuild" ] || ! has_vm "$BASE"; then
  say "道具を入れた VM を作る（初回だけ）"
  tart list --quiet | grep -qxF "$IMAGE" || echo "   イメージを取得する。数十 GB あるので、時間がかかる"
  tart clone "$IMAGE" "$VM"
  tart set "$VM" --cpu "$CPU" --memory "$MEMORY" --disk-size "$DISK"
  start_vm
  in_vm prepare
  # 1 回通しでビルドし、ライブラリと Windows SDK のダウンロードを済ませる。計測にダウンロードの時間を含めないため
  say "1 回通しでビルドし、ダウンロードを済ませる"
  send_source
  in_vm build || echo "   ビルドできないものがある。このあとの計測で、もう一度確かめる"
  tart exec "$VM" /bin/bash -c 'rm -rf work && sync'
  tart stop --timeout 90 "$VM"
  if has_vm "$BASE"; then tart delete "$BASE"; fi
  tart rename "$VM" "$BASE"
fi

say "VM を複製して起動（CPU ${CPU}、メモリ $((MEMORY / 1024)) GB）"
tart clone "$BASE" "$VM"
tart set "$VM" --cpu "$CPU" --memory "$MEMORY"
start_vm
in_vm update
send_source

say "ビルド"
t0=$SECONDS status=0
in_vm build "$@" || status=$?
took=$((SECONDS - t0))
tart exec "$VM" /bin/bash -c 'cd work/out && tar -cf - build-results.md build-results.tsv logs' | tar -xf - -C "$OUT"
{
  echo "| ホスト | Tart の仮想マシン：macOS $(tart exec "$VM" sw_vers -productVersion)、CPU ${CPU}、メモリ $((MEMORY / 1024)) GB。動かした Mac は $(sysctl -n machdep.cpu.brand_string)、メモリ $(($(sysctl -n hw.memsize) / 1073741824)) GB、macOS $(sw_vers -productVersion) |"
  in_vm versions
} > "$OUT/environment.md"
say "ビルドの時間：$(minutes $took)。結果とログ：$OUT/"

# ---------- 結果の反映 ----------
bad=$(awk -F'\t' '$5 != "ok" { print "   " $1 "：" ($5 == "skip" ? "スキップ" : "失敗") "（" $9 "）" }' "$OUT/build-results.tsv")
if [ "$status" -ne 0 ] || [ -n "$bad" ]; then
  echo "失敗かスキップがあるので、文書は更新しない" >&2
  [ -z "$bad" ] || echo "$bad" >&2
  exit 1
fi
if [ $# -gt 0 ]; then echo "一部だけのビルドなので、文書は更新しない"; exit 0; fi

total=$(ls -d ./*/example | wc -l | tr -d ' ')
node - "$OUT" "$total" "$(minutes $took)" "$(date +%F)" <<'EOF'
const fs = require('node:fs');
const [out, total, took, date] = process.argv.slice(2), report = 'docs/build-report.md';
const read = (f) => fs.readFileSync(`${out}/${f}`, 'utf8').trim();
const rows = read('build-results.tsv').split('\n').map((l) => l.split('\t'));
const packages = rows.filter((r) => r[2] === 'package');
const built = new Set(packages.map((r) => r[0])).size;
const stop = (m) => { console.error(`エラー：${m}。文書は更新していない`); process.exit(2); };
if (built !== Number(total)) stop(`サンプルは ${total} 件あるのに、記録は ${built} 件しかない`);
const env = read('environment.md');
for (const name of ['Kompou \\|', 'Rust \\|', 'cargo-xwin', 'tauri-cli', 'Go', 'JDK', 'Deno', 'Swift'])
  if (!new RegExp(`${name} \\d+\\.\\d`).test(env)) stop(`道具の版を読み取れない：\n${env}`);
const slowest = Math.ceil(Math.max(...packages.map((r) => Number(r[5] || 0))));
let s = fs.readFileSync(report, 'utf8');
// 数字と表だけを置き換える。目印が見つからなければ、何も書かずに止まる
const put = (re, to) => { if ((s.match(new RegExp(re.source, `${re.flags}g`)) ?? []).length !== 1) stop(`${report} で、置き換える場所を 1 つに決められない：${re}`); s = s.replace(re, (...m) => to(m)); };
put(/^計測日：\S+/m, () => `計測日：${date}`);
put(/\d+ 件のサンプルは、/, () => `${total} 件のサンプルは、`);
put(/最も長いものでも \d+ 秒以内/, () => `最も長いものでも ${slowest} 秒以内`);
put(/\d+ 件の全体で .+?かかりました/, () => `${total} 件の全体で ${took}かかりました`);
put(/(<!-- build-env:begin -->\n)[\s\S]*?(<!-- build-env:end -->)/, (m) => `${m[1]}\n| 項目 | 内容 |\n| --- | --- |\n${env}\n\n${m[2]}`);
put(/(<!-- build-all:begin -->\n)[\s\S]*?(<!-- build-all:end -->)/, (m) => `${m[1]}\n${read('build-results.md')}\n\n${m[2]}`);
fs.writeFileSync(report, s);
console.log(`${report} を更新した（${built} 件、インストーラー ${packages.length} 個、すべて成功）`);
EOF
node scripts/docs/build.mjs
