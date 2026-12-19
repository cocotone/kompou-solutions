#!/usr/bin/env bash
# TypeScript の CLI を、deno compile で両 OS 向けの実行ファイルにし、MSI / pkg / dmg にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin js-cli-release
need deno "https://docs.deno.com/runtime/"

compile() {
  rm -rf dist; mkdir -p dist/windows dist/macos
  deno test --quiet main_test.ts
  deno compile --quiet --allow-read --target x86_64-pc-windows-msvc -o dist/windows/csvstat.exe main.ts
  deno compile --quiet --allow-read --target aarch64-apple-darwin -o dist/macos/csvstat main.ts
}
step "deno compile（Windows x64、macOS Apple シリコン）" compile

for t in msi pkg dmg; do pack "$t" out/csvstat.$t; done
expect_path out/csvstat.msi 'C:\Program Files\csvstat\csvstat.exe'
expect_path out/csvstat.pkg '/usr/local/bin/csvstat'
if [ "$HOST_OS" = macOS ]; then
  extract_pkg out/csvstat.pkg out/root
  printf 'name,qty\npaper,2\nink,1\n' > out/sample.csv
  if [ "$(uname -m)" = arm64 ]; then out/root/usr/local/bin/csvstat out/sample.csv; fi
fi
