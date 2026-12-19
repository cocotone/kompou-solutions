#!/usr/bin/env bash
# Rust と Go のツールを、それぞれ 1 コマンドで MSI / pkg / dmg にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin ai-built-tools
[ "$HOST_OS" = macOS ] || skip "macOS 用のビルドに macOS が必要"
need cargo-xwin "cargo install cargo-xwin --locked"
need go "https://go.dev/dl/"
export XWIN_CACHE_DIR="${XWIN_CACHE_DIR:-$ROOT/.tools/xwin-cache}"

for p in rust-tool go-tool; do
  step "to-installer.sh ${p}（ビルドから 3 形式の作成まで）" ./to-installer.sh "$p" "out/$p"
  for f in out/"$p"/*-1.0.0.msi out/"$p"/*-1.0.0.pkg out/"$p"/*-1.0.0.dmg; do
    case "$f" in *"/Uninstall "*) continue ;; esac
    note=$(check_package "$f") || die "$f の検査に失敗した：$note"
    record package "${f##*.}" ok "" "$(size_of "$f")" "$(basename "$f")" "$note"
    echo "   $(basename "$f")：$note"
  done
done
expect_path out/rust-tool/todo-count-1.0.0.msi 'C:\Program Files\todo-count\todo-count.exe'
expect_path out/go-tool/slugify-1.0.0.pkg '/usr/local/bin/slugify'
extract_pkg out/rust-tool/todo-count-1.0.0.pkg out/root
extract_pkg out/go-tool/slugify-1.0.0.pkg out/root-go
out/root/usr/local/bin/todo-count ../README.md
out/root-go/usr/local/bin/slugify "Hello, kompou Solutions"
