#!/usr/bin/env bash
# 全サンプルを、Tart の macOS 仮想マシン（VM）の中でビルドし、結果だけをこのリポジトリに反映する。
#
#   scripts/build-in-tart.sh                     全部ビルドし、docs/build-report.md の結果と HTML を更新する
#   scripts/build-in-tart.sh <ユースケース>...     指定したものだけビルドする（文書は更新しない）
#   scripts/build-in-tart.sh --rebuild [...]     道具を入れた VM を作り直してから、ビルドする
#
# - 道具（Go、Rust、JDK など）、ライブラリ、Windows SDK は、この Mac の一時フォルダーに取得して VM に渡す。
#   VM のネットワークは切っておくので、VM の中では何もダウンロードしない。
# - 道具を入れた VM「kompou-solutions-build」は残しておき、毎回その複製でビルドする。複製は終わると消す。
#   依存するライブラリが変わると、自動で作り直す。要らなくなったら `tart delete kompou-solutions-build` で消せる。
# - 手元の変更（未コミットと、Git に未追加のファイル）も含めてビルドする。
# - 文書を更新するのは、全件が成功したときだけ。失敗かスキップが 1 つでもあれば、文書には触らず、終了コード 1 で終わる。
# - Kompou は、毎回、公開中の最新版を使う。ほかの道具は、VM を作ったときの版のまま。
# - 結果の控えとログは out/tart/ に置く。
#
# 環境変数：TART_IMAGE（元にするイメージ）、TART_CPU（CPU の数）、TART_MEMORY（メモリ。MB）
#
# cargo-xwin で、Microsoft の CRT と Windows SDK を取得する。ライセンスを確認してから使うこと。
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=${TART_IMAGE:-ghcr.io/cirruslabs/macos-tahoe-base:latest}
BASE=kompou-solutions-build
VM=kompou-solutions-run-$$   # この実行だけで使う VM。終わると消す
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
for c in node jq; do command -v $c >/dev/null || die "$c がない"; done

# ---------- この Mac での取得 ----------
# $H の下に、VM のホームフォルダーと同じ構成で置く
fetch() { # <URL> <SHA-256> <保存先> [curl の追加の引数...]
  local url=$1 sha=$2 to=$3; shift 3
  curl -fsSL --retry 5 --retry-all-errors "$@" -o "$to" "$url"
  echo "$sha  $to" | shasum -a 256 -c - >/dev/null || { echo "ハッシュが違う：$url" >&2; return 1; }
}
get_kompou() { # 公式の導入スクリプト。署名とハッシュの確認も、その中で行われる
  curl -fsSL --retry 5 --retry-all-errors -o "$TMP/install.sh" https://raw.githubusercontent.com/cocotone/kompou/main/install.sh
  KOMPOU_INSTALL=$H/tools/kompou KOMPOU_NO_MODIFY_PATH=1 sh "$TMP/install.sh"
}
get_rust() {
  local u=https://static.rust-lang.org/rustup/dist/aarch64-apple-darwin/rustup-init f
  export RUSTUP_HOME=$H/.rustup CARGO_HOME=$H/.cargo RUSTUP_INIT_SKIP_PATH_CHECK=yes
  fetch "$u" "$(curl -fsSL --retry 5 "$u.sha256" | cut -d' ' -f1)" "$TMP/rustup-init"
  chmod +x "$TMP/rustup-init"
  "$TMP/rustup-init" -y --no-modify-path --profile minimal --target x86_64-pc-windows-msvc --target aarch64-apple-darwin --target x86_64-apple-darwin
  git ls-files '*Cargo.lock' | while read -r f; do
    PATH="$CARGO_HOME/bin:$PATH" cargo fetch --locked --manifest-path "${f%.lock}.toml"
  done
}
get_cargo_tools() {
  fetch https://github.com/rust-cross/cargo-xwin/releases/download/v0.25.0/cargo-xwin-v0.25.0.universal2-apple-darwin.tar.gz \
    55daad8f5c26263a94a08202784bc959d6001f361fc6a9a915ffaf2be44572cb "$TMP/xwin.tar.gz"
  fetch https://github.com/tauri-apps/tauri/releases/download/tauri-cli-v2.10.0/cargo-tauri-aarch64-apple-darwin.zip \
    2a826e1682ecb46fc3132b65e994aed11d96cc3d4da0f5685408794aee6906c6 "$TMP/tauri.zip"
  tar -xf "$TMP/xwin.tar.gz" -C "$H/tools/bin" cargo-xwin
  ditto -xk "$TMP/tauri.zip" "$H/tools/bin"
  chmod +x "$H/tools/bin/cargo-tauri"
  XWIN_CACHE_DIR=$H/cache/xwin "$H/tools/bin/cargo-xwin" xwin cache xwin
}
get_go() {
  local i f
  i=$(curl -fsSL --retry 5 'https://go.dev/dl/?mode=json' | jq -r '.[0].files[] | select(.os == "darwin" and .arch == "arm64" and .kind == "archive") | "\(.filename) \(.sha256)"')
  fetch "https://go.dev/dl/${i% *}" "${i#* }" "$TMP/go.tar.gz"
  tar -xf "$TMP/go.tar.gz" -C "$H/tools"
  git ls-files '*go.sum' | while read -r f; do
    (cd "$(dirname "$f")" && GOTOOLCHAIN=local GOFLAGS=-modcacherw GOMODCACHE=$H/go/pkg/mod "$H/tools/go/bin/go" mod download)
  done
}
get_deno() {
  local i t
  i=$(curl -fsSL --retry 5 https://api.github.com/repos/denoland/deno/releases/latest | jq -r '.assets[] | select(.name == "deno-aarch64-apple-darwin.zip") | "\(.browser_download_url) \(.digest)"')
  fetch "${i% *}" "${i#*sha256:}" "$TMP/deno.zip"
  ditto -xk "$TMP/deno.zip" "$H/tools/bin"
  # 1 回作ってみて、各 OS 用の土台を取得する。出来たものは使わない
  for t in x86_64-pc-windows-msvc aarch64-apple-darwin; do
    DENO_DIR=$H/cache/deno "$H/tools/bin/deno" compile --quiet --target $t -o "$TMP/deno-$t" js-cli-release/example/main.ts
  done
}
get_jdk() { # JDK と、同じ版の Windows 用 jmods
  local api mac win; api='https://api.adoptium.net/v3/assets/latest/25/hotspot?vendor=eclipse'
  mac=$(curl -fsSL --retry 5 "$api&os=mac&architecture=aarch64&image_type=jdk")
  win=$(curl -fsSL --retry 5 "$api&os=windows&architecture=x64&image_type=jmods")
  [ "$(jq -r '.[0].release_name' <<<"$mac")" = "$(jq -r '.[0].release_name' <<<"$win")" ] || { echo "JDK と jmods の版が違う" >&2; return 1; }
  fetch "$(jq -r '.[0].binary.package.link' <<<"$mac")" "$(jq -r '.[0].binary.package.checksum' <<<"$mac")" "$TMP/jdk.tar.gz"
  fetch "$(jq -r '.[0].binary.package.link' <<<"$win")" "$(jq -r '.[0].binary.package.checksum' <<<"$win")" "$TMP/jmods.zip"
  mkdir -p "$H/tools/jdk"; tar -xf "$TMP/jdk.tar.gz" -C "$H/tools/jdk" --strip-components 1
  ditto -xk "$TMP/jmods.zip" "$TMP/jmods"
  mv "$(dirname "$(find "$TMP/jmods" -name java.base.jmod)")" "$H/tools/jmods"
}
get_llvm() { # Tauri が使う llvm-rc と clang。VM の macOS に合う Homebrew の配布物を、公式の一覧から取得する
  local f i
  mkdir -p "$H/bottles"
  for f in z3 llvm; do
    i=$(curl -fsSL --retry 5 "https://formulae.brew.sh/api/formula/$f.json" |
      jq -er --arg t "$BOTTLE" '.bottle.stable as $b | .versions.stable as $v | $b.files[$t] | "\(.url) \(.sha256) \($v)"')
    set -- $i
    fetch "$1" "$2" "$H/bottles/$f--$3.$BOTTLE.bottle.tar.gz" -H 'Authorization: Bearer QQ=='
  done
}
get_love() { game-release/example/love/fetch-love.sh "$H/cache/love"; }

# 並べて動かす。1 つでも失敗したら止まる
all() {
  local f pids=() bad=0
  for f in "$@"; do (set -euo pipefail; "$f") >"$OUT/logs/$f.log" 2>&1 & pids+=($!); done
  for f in "$@"; do
    if wait "${pids[0]}"; then echo "   ${f#get_}"; else bad=1; echo "   ${f#get_} に失敗した"; tail -8 "$OUT/logs/$f.log"; fi
    pids=("${pids[@]:1}")
  done
  [ $bad -eq 0 ] || die "取得できないものがある。ログ：$OUT/logs/"
}
# 依存するライブラリの一覧。変わったら VM を作り直す
spec() { git ls-files '*Cargo.lock' '*go.sum' '*fetch-love.sh' | while read -r f; do shasum -a 256 "$f"; done | shasum -a 256 | cut -c1-16; }

# ---------- VM の中で動かすスクリプト ----------
guest() { cat <<'EOF'
set -euo pipefail
T=$HOME/tools
export PATH="$T/bin:$T/go/bin:$T/kompou/bin:$HOME/.cargo/bin:/opt/homebrew/bin:/opt/homebrew/sbin:/usr/bin:/bin:/usr/sbin:/sbin"
export JAVA_HOME=$T/jdk/Contents/Home WINDOWS_JMODS=$T/jmods XWIN_CACHE_DIR=$HOME/cache/xwin LOVE_CACHE_DIR=$HOME/cache/love DENO_DIR=$HOME/cache/deno
# ダウンロードしようとしたら、待たずに失敗させる
export CARGO_NET_OFFLINE=true GOPROXY=off GOTOOLCHAIN=local DENO_NO_UPDATE_CHECK=1
export HOMEBREW_NO_ENV_HINTS=1 HOMEBREW_NO_INSTALL_CLEANUP=1 HOMEBREW_NO_AUTO_UPDATE=1

# 広げたディスクを使えるようにする。起動の直後は失敗することがあるので、やり直す
grow_disk() {
  local i
  for i in 1 2 3 4 5 6; do
    sudo diskutil apfs resizeContainer "$(diskutil info -plist / | plutil -extract APFSPhysicalStores.0.APFSPhysicalStore raw -)" 0 >/tmp/resize.log 2>&1 && return 0
    grep -q 'must be different than the existing size' /tmp/resize.log && return 0 # もう広がっている
    sleep 10
  done
  cat /tmp/resize.log >&2; return 1
}
v() { "$@" 2>/dev/null | head -1 | grep -oE '[0-9]+(\.[0-9]+)+' | head -1; }

case $1 in
  grow) grow_disk ;;
  install) brew install --ignore-dependencies "$HOME"/bottles/z3--* && brew install --ignore-dependencies "$HOME"/bottles/llvm--* && rm -rf "$HOME/bottles" ;;
  build) shift; cd "$HOME/work"; scripts/build-all.sh "$@" ;;
  versions)
    echo "| Kompou | $(v kompou --version)（macOS universal 版） |"
    echo "| Rust | $(v rustc --version)、cargo-xwin $(v cargo-xwin --version)、tauri-cli $(v cargo-tauri --version) |"
    echo "| そのほか | Go $(v go version)、JDK $(sed -n 's/^JAVA_RUNTIME_VERSION="\([0-9.]*\).*/\1/p' "$JAVA_HOME/release")（Temurin）、Deno $(v deno --version)、Swift $(v swift --version) |" ;;
esac
EOF
}

# ---------- VM の操作 ----------
in_vm() { tart exec "$VM" /bin/bash guest.sh "$@"; }
start_vm() { # 起動し、共有フォルダーが使えるようになるまで待つ
  local t=$SECONDS
  nohup tart run --no-graphics --no-audio --no-clipboard --dir="kompou:$SHARE:ro" "$VM" >"$OUT/logs/tart.log" 2>&1 </dev/null &
  until tart exec "$VM" test -d "/Volumes/My Shared Files/kompou" >/dev/null 2>&1; do
    kill -0 $! 2>/dev/null || die "VM が起動しない（macOS の VM は同時に 2 つまで）：$(cat "$OUT/logs/tart.log")"
    [ $((SECONDS - t)) -lt 180 ] || die "VM が 180 秒たっても応答しない：$(cat "$OUT/logs/tart.log")"
    sleep 2
  done
  tart exec "$VM" sudo /sbin/ifconfig en0 down # VM の中では何もダウンロードさせない。tart exec と共有フォルダーは、ネットワークを使わない
  guest | tart exec -i "$VM" /bin/bash -c 'cat > guest.sh'
}
# 標準入力の tar を、共有フォルダーを通して VM に展開する：send <展開先> <途中で使う名前>。tart exec の標準入力は、大きなデータだと途中で切れる
send() {
  cat > "$SHARE/$2"
  tart exec "$VM" /bin/bash -c 'mkdir -p "$1" && tar -xf "/Volumes/My Shared Files/kompou/$2" -C "$1"' _ "$1" "$2"
  rm "$SHARE/$2"
}
export COPYFILE_DISABLE=1 # tar に、macOS の付加情報（._ で始まるファイル）を入れない
send_home() { tar --no-xattrs -C "$H" -cf - . | send /Users/admin "${H##*/}.tar"; }
# 手元のファイルを送る。Git が無視するもの（成果物、.tools、.ref など）は送らない
send_source() {
  git ls-files -coz --exclude-standard | while IFS= read -r -d '' f; do if [ -e "$f" ] || [ -L "$f" ]; then printf '%s\0' "$f"; fi; done |
    tar --no-xattrs --null -T - -cf - | send /Users/admin/work source.tar
}
cleanup() {
  local p; p=$(jobs -p); [ -z "$p" ] || kill $p 2>/dev/null || true
  tart stop "$VM" >/dev/null 2>&1 || true
  tart delete "$VM" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
clone_vm() { tart clone "$1" "$VM"; tart set "$VM" --cpu "$CPU" --memory "$MEMORY"; }
has_vm() { tart list --source local --quiet | grep -qxF "$1"; }
minutes() { if [ "$1" -ge 60 ]; then printf '%d 分 %d 秒' $(($1 / 60)) $(($1 % 60)); else printf '%d 秒' "$1"; fi; }

rm -rf "$OUT"; mkdir -p "$OUT/logs"
TMP=$(mktemp -d)
SHARE=$TMP/share; mkdir "$SHARE"
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP
caffeinate -i -w $$ & # 終わるまで、この Mac をスリープさせない

make_base() {
  say "道具を入れた VM を作る"
  tart list --quiet | grep -qxF "$IMAGE" || echo "   イメージを取得する。数十 GB あるので、時間がかかる"
  clone_vm "$IMAGE"
  tart set "$VM" --disk-size "$DISK"
  start_vm
  BOTTLE=arm64_$(tart exec "$VM" sw_vers -productVersion | awk -F. '{ split("sequoia tahoe golden_gate", n, " "); i = $1 == 15 ? 1 : $1 - 24; print n[i] }')
  H=$TMP/base; mkdir -p "$H/tools/bin" "$H/cache"
  in_vm grow & grow=$!
  all get_rust get_cargo_tools get_go get_deno get_jdk get_llvm get_love
  wait $grow || die "VM のディスクを広げられない"
  spec > "$H/spec"
  say "道具を VM に渡す（$(du -sh "$H" | cut -f1 | tr -d ' ')）"
  send_home
  in_vm install >"$OUT/logs/install.log" 2>&1 || { tail -20 "$OUT/logs/install.log" >&2; die "LLVM を入れられない"; }
  tart exec "$VM" sync
  tart stop --timeout 90 "$VM"
  rm -rf "$H"
  if has_vm "$BASE"; then tart delete "$BASE"; fi
  tart rename "$VM" "$BASE"
}
start_run() {
  say "VM を複製して起動（CPU ${CPU}、メモリ $((MEMORY / 1024)) GB）"
  clone_vm "$BASE"
  start_vm
}

if [ -n "$rebuild" ] || ! has_vm "$BASE"; then make_base; fi
start_run
if [ "$(tart exec "$VM" cat spec)" != "$(spec)" ]; then
  echo "   依存するライブラリが変わったので、VM を作り直す"
  tart stop "$VM"; tart delete "$VM"
  make_base
  start_run
fi
H=$TMP/run; mkdir -p "$H/tools"
all get_kompou
send_home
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
