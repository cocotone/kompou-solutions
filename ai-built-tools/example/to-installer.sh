#!/usr/bin/env bash
# Rust か Go のツールのフォルダーを渡すと、ビルドして MSI / pkg / dmg を作る。
# 企画書の「cargo kompou」が提供する体験を、いまの Kompou で試すための試作。
#
#   ./to-installer.sh <プロジェクトのフォルダー> <出力フォルダー> [msi pkg dmg]
#
# 名前やバージョンは、Rust は Cargo.toml、Go は kompou.json から読む。
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
KOMPOU=${KOMPOU:-kompou}
project=$(cd "$1" && pwd)
mkdir -p "$2"; out=$(cd "$2" && pwd)
shift 2
targets=("$@"); [ $# -gt 0 ] || targets=(msi pkg dmg)

if [ -f "$project/Cargo.toml" ]; then
  kind=rust
  meta=$(cd "$project" && cargo metadata --no-deps --format-version 1 | jq '.packages[0] | {
    name, version, description, upgradeCode: .metadata.kompou."upgrade-code",
    identifier: .metadata.kompou.identifier, manufacturer: .metadata.kompou.manufacturer }')
elif [ -f "$project/go.mod" ]; then
  kind=go
  meta=$(cat "$project/kompou.json")
else
  echo "エラー：$project に Cargo.toml も go.mod もない" >&2; exit 1
fi

get() { jq -er --arg k "$1" '.[$k] // empty' <<<"$meta" || { echo "エラー：設定に $1 がない" >&2; exit 1; }; }
TOOL_NAME=$(get name); TOOL_VERSION=$(get version); TOOL_DESCRIPTION=$(get description)
TOOL_UPGRADE_CODE=$(get upgradeCode); TOOL_IDENTIFIER=$(get identifier); TOOL_MANUFACTURER=$(get manufacturer)
export TOOL_NAME TOOL_VERSION TOOL_DESCRIPTION TOOL_UPGRADE_CODE TOOL_IDENTIFIER TOOL_MANUFACTURER

bin=$out/bin; mkdir -p "$bin"
build_windows() {
  if [ $kind = rust ]; then
    (cd "$project" && cargo xwin build --release --target x86_64-pc-windows-msvc)
    cp "$project/target/x86_64-pc-windows-msvc/release/$TOOL_NAME.exe" "$bin/$TOOL_NAME.exe"
  else
    (cd "$project" && CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-s -w -X main.version=$TOOL_VERSION" -o "$bin/$TOOL_NAME.exe" .)
  fi
}
build_macos() {
  local a
  for a in arm64:aarch64 amd64:x86_64; do
    if [ $kind = rust ]; then
      (cd "$project" && cargo build --release --target "${a#*:}-apple-darwin")
      cp "$project/target/${a#*:}-apple-darwin/release/$TOOL_NAME" "$bin/${a%:*}"
    else
      (cd "$project" && CGO_ENABLED=0 GOOS=darwin GOARCH=${a%:*} go build -trimpath -ldflags "-s -w -X main.version=$TOOL_VERSION" -o "$bin/${a%:*}" .)
    fi
  done
  lipo -create "$bin/arm64" "$bin/amd64" -output "$bin/$TOOL_NAME"
}

# 実行ファイルは OS ごとに 1 回だけビルドする
case " ${targets[*]} " in *" msi "*) build_windows ;; esac
case " ${targets[*]} " in *" pkg "*|*" dmg "*) build_macos ;; esac
for t in "${targets[@]}"; do
  if [ "$t" = msi ]; then TOOL_BINARY=$bin/$TOOL_NAME.exe; else TOOL_BINARY=$bin/$TOOL_NAME; fi
  export TOOL_BINARY
  "$KOMPOU" build "$HERE/installer.ts" --target "$t" -o "$out/$TOOL_NAME-$TOOL_VERSION.$t"
done
