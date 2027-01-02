#!/usr/bin/env bash
# Rust の CLI を Windows 向けにビルドし、MSI にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin windows-release-from-mac
need cargo "Rust を入れる：https://rustup.rs"
need cargo-xwin "cargo install cargo-xwin --locked"

TARGET=x86_64-pc-windows-msvc
export XWIN_CACHE_DIR="${XWIN_CACHE_DIR:-$ROOT/.tools/xwin-cache}"
version() { sed -n 's/^version = "\(.*\)"/\1/p' app/Cargo.toml | head -1; }

# cargo は .cargo/config.toml を作業フォルダーから探すので、app に移ってから実行する
compile() { (cd app && cargo xwin build --release --target "$TARGET"); }
step "cargo xwin build（${TARGET}）" compile

APP_EXE=app/target/$TARGET/release/greet.exe
APP_VERSION=$(version)
export APP_EXE APP_VERSION
MSI=out/greet-$APP_VERSION-x64.msi
pack msi "$MSI"
expect_path "$MSI" 'C:\Program Files\Greet CLI\greet.exe'

# 次の版を作り、前の版から正しくアップグレードできる組み合わせかを Kompou に検査させる。
# 版番号だけを変え、中身は同じ exe を使う
export APP_VERSION=1.1.0
pack msi "out/greet-$APP_VERSION-x64.msi" --baseline "$MSI"

# インストーラーの画面を、インストールせずに SVG で確かめる
"$KOMPOU" preview "$MSI" -o out/preview
