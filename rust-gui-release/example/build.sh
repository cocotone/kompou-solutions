#!/usr/bin/env bash
# 純 Rust の GUI アプリ（egui）を、Tauri を使わずに MSI と pkg / dmg にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin rust-gui-release
[ "$HOST_OS" = macOS ] || skip "macOS 版のビルドに macOS が必要"
need cargo-xwin "cargo install cargo-xwin --locked"
export XWIN_CACHE_DIR="${XWIN_CACHE_DIR:-$ROOT/.tools/xwin-cache}" APP_VERSION=1.0.0

build_windows() { (cd app && cargo xwin build --release --target x86_64-pc-windows-msvc); }
build_macos() {
  local a
  for a in aarch64 x86_64; do (cd app && cargo build --release --target $a-apple-darwin); done
}
# .app は決まった形のフォルダーなので、自分で組み立てる
collect() {
  rm -rf dist; mkdir -p dist/Palette.app/Contents/MacOS
  cp app/target/x86_64-pc-windows-msvc/release/palette.exe dist/Palette.exe
  lipo -create app/target/{aarch64,x86_64}-apple-darwin/release/palette -output dist/Palette.app/Contents/MacOS/Palette
  cp Info.plist dist/Palette.app/Contents/Info.plist
}
step "Windows 版をビルド（cargo-xwin）" build_windows
step "macOS 版をビルド（Intel と Apple シリコン）" build_macos
step ".app を組み立てる" collect

for t in msi pkg dmg; do pack "$t" out/palette.$t; done
expect_path out/palette.msi 'C:\Program Files\Palette\Palette.exe'
expect_path out/palette.pkg '/Applications/Palette.app/Contents/MacOS/Palette'
extract_pkg out/palette.pkg out/root
lipo -archs out/root/Applications/Palette.app/Contents/MacOS/Palette
out/root/Applications/Palette.app/Contents/MacOS/Palette --version
