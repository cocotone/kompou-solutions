#!/usr/bin/env bash
# Tauri のアプリを、Mac だけで MSI と pkg / dmg にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin tauri-app-release
[ "$HOST_OS" = macOS ] || skip "macOS 版のビルドに macOS が必要"
export PATH="$ROOT/.tools/llvm/bin:/opt/homebrew/opt/llvm/bin:/usr/local/opt/llvm/bin:$PATH"
cargo tauri --version >/dev/null 2>&1 || skip "cargo-tauri がない。cargo install tauri-cli --locked"
need cargo-xwin "cargo install cargo-xwin --locked"
need llvm-rc "brew install llvm"
export XWIN_CACHE_DIR="${XWIN_CACHE_DIR:-$ROOT/.tools/xwin-cache}" APP_VERSION=1.0.0

WIN=x86_64-pc-windows-msvc MAC=universal-apple-darwin
# --no-bundle：Tauri 自身のインストーラー作成（MSI は Windows 専用）を使わない
build_windows() { cargo tauri build --runner cargo-xwin --target $WIN --no-bundle; }
build_macos() { cargo tauri build --target $MAC --bundles app; }
collect() {
  rm -rf dist; mkdir -p dist
  cp src-tauri/target/$WIN/release/memo.exe dist/Memo.exe
  ditto src-tauri/target/$MAC/release/bundle/macos/Memo.app dist/Memo.app
}
step "Windows 版をビルド（cargo-xwin）" build_windows
step "macOS 版をビルド（ユニバーサル）" build_macos
step "ビルド結果を集める" collect

for t in msi pkg dmg; do pack "$t" out/memo.$t; done
expect_path out/memo.msi 'C:\Program Files\Memo\Memo.exe'
expect_path out/memo.pkg '/Applications/Memo.app/Contents/Info.plist'
extract_pkg out/memo.pkg out/root
lipo -archs out/root/Applications/Memo.app/Contents/MacOS/*
