#!/usr/bin/env bash
# 顧客 3 社分のエージェントをまとめて作り、それぞれに正しい設定が入ったことを確かめる。
. "$(dirname "$0")/../../scripts/lib.sh"
begin saas-agent-distribution
need go "https://go.dev/dl/"
export AGENT_VERSION=${AGENT_VERSION:-1.0.0}

compile() {
  local f="-X main.version=$AGENT_VERSION"
  rm -rf dist; mkdir -p dist/windows dist/macos dist/tmp
  (cd agent && go vet ./... && go test ./...)
  go_build agent windows amd64 dist/windows/example-agent.exe "$f"
  go_build agent darwin arm64 dist/tmp/arm64 "$f"
  go_build agent darwin amd64 dist/tmp/amd64 "$f"
  make_universal dist/macos/example-agent dist/tmp/arm64 dist/tmp/amd64
}
step "エージェントをビルド" compile
step "顧客 3 社分の MSI と pkg をまとめて生成" ./generate.sh

for id in $(jq -r '.[].id' customers/customers.json); do
  want=$(jq -r --arg id "$id" '.[] | select(.id == $id) | .tenantId' customers/customers.json)
  f=out/$id/example-agent-$AGENT_VERSION-$id
  # MSI と pkg から設定を取り出し、その顧客の ID が入っているかを見る
  rm -rf "out/$id/import"
  "$KOMPOU" import "$f.msi" -o "out/$id/import/installer.ts" >/dev/null
  got=$(find "out/$id/import/files" -name '*.json' -exec jq -r .tenantId {} \;)
  [ "$got" = "$want" ] || die "$id の MSI の設定が違う：$got"
  record package msi ok "" "$(size_of "$f.msi")" "$(basename "$f.msi")" "中の設定が顧客と一致"
  if [ "$HOST_OS" = macOS ]; then
    extract_pkg "$f.pkg" "out/$id/root"
    data="out/$id/root/Library/Application Support/Example Agent"
    got=$("$data/example-agent" -check -config "$data/agent.json")
    echo "   ${id}：$got"
    grep -qF "tenant=$want " <<<"$got" || die "$id の pkg の設定が違う"
    record package pkg ok "" "$(size_of "$f.pkg")" "$(basename "$f.pkg")" "取り出したエージェントが顧客の設定を読んだ"
  fi
done
"$KOMPOU" inspect "out/acme/example-agent-$AGENT_VERSION-acme.msi" | jq -c '.services[0] | {name, startType, account}'
