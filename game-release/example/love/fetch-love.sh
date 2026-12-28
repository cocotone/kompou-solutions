#!/usr/bin/env bash
# LÖVE の公式の配布物を取得し、改ざんや破損がないかをハッシュで確かめる。2 回目からは保存したものを使う。
#   fetch-love.sh <保存先>
set -euo pipefail
VERSION=11.5
mkdir -p "$1"; cd "$1"
sha256() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
get() {
  local f=$1 want=$2
  if [ ! -f "$f" ]; then
    curl -fsSL --retry 3 -o "$f.part" "https://github.com/love2d/love/releases/download/$VERSION/$f"
    mv "$f.part" "$f"
  fi
  [ "$(sha256 "$f")" = "$want" ] || { rm -f "$f"; echo "$f のハッシュが、記録した値と違う" >&2; exit 1; }
}
get "love-$VERSION-win64.zip" ba6e56be2685e53c817749c4a5007f51137136fe5a3ab64920508babc2e74369
get "love-$VERSION-macos.zip" 6795bb3a1656af6a2fdfe741e150787b481886d3a280327a261a3fdded586913
