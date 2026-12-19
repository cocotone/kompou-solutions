#!/usr/bin/env bash
# workflows/release.yml の「installers」ジョブと同じ作業を、手元の 1 台で行う。
. "$(dirname "$0")/../../scripts/lib.sh"
begin ci-runner-consolidation
need go "https://go.dev/dl/"

export APP_VERSION=${APP_VERSION:-1.0.0}
compile() {
  rm -rf dist; mkdir -p dist/windows dist/macos dist/tmp
  go_build app windows amd64 dist/windows/relay.exe "-X main.version=$APP_VERSION"
  go_build app darwin arm64 dist/tmp/arm64 "-X main.version=$APP_VERSION"
  go_build app darwin amd64 dist/tmp/amd64 "-X main.version=$APP_VERSION"
  go run makefat.go dist/macos/relay dist/tmp/arm64 dist/tmp/amd64
}
step "go build（Windows、macOS の Intel と Apple シリコン）" compile

NAME=out/relay-$APP_VERSION
for t in msi pkg dmg; do pack "$t" "$NAME.$t"; done
expect_path "$NAME.msi" 'C:\Program Files\Relay\relay.exe'
expect_path "$NAME.pkg" '/usr/local/bin/relay'
if [ "$HOST_OS" = macOS ]; then extract_pkg "$NAME.pkg" out/root; out/root/usr/local/bin/relay; fi
