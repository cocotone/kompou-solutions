#!/usr/bin/env bash
# 設定ファイル・証明書・フォント・社内ツールを、1 つの定義から MSI / pkg / dmg にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin internal-tools-and-configs

export SETTINGS_VERSION=${SETTINGS_VERSION:-1.0.0}
NAME=out/it-settings-$SETTINGS_VERSION
for t in msi pkg dmg; do pack "$t" "$NAME.$t"; done

expect_path "$NAME.msi" 'C:\ProgramData\Example Corp\vpn\example-vpn.ovpn'
expect_path "$NAME.msi" 'C:\ProgramData\Example Corp\certs\example-root-ca.crt'
expect_path "$NAME.msi" 'C:\Windows\Fonts\kompou-sample.ttf'
expect_path "$NAME.msi" 'C:\Program Files\Example Corp Tools\it-check.cmd'
expect_path "$NAME.pkg" '/Library/Application Support/Example Corp/vpn/example-vpn.ovpn'
expect_path "$NAME.pkg" '/Library/Application Support/Example Corp/certs/example-root-ca.crt'
expect_path "$NAME.pkg" '/Library/Fonts/kompou-sample.ttf'
expect_path "$NAME.pkg" '/usr/local/bin/it-check'
