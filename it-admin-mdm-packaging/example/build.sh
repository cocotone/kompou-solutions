#!/usr/bin/env bash
# ビルド済みアプリ（ここではダミー）と会社の設定を、MDM 向けの MSI / pkg / dmg に包み直す。
. "$(dirname "$0")/../../scripts/lib.sh"
begin it-admin-mdm-packaging

# 「他社から受け取ったアプリ」の代わりを vendor/ に用意する。
# 実際のアプリを包むときは、この工程の代わりに vendor/ へファイルを置く。
# 目印（vendor/.dummy）のない vendor/ は利用者のものとみなし、書き換えない
make_vendor() {
  local v=4.2.0 app="vendor/macos/Vendor Viewer.app/Contents" a
  rm -rf vendor; mkdir -p vendor/windows "$app/MacOS" out/tmp
  go_build vendor-src windows amd64 vendor/windows/VendorViewer.exe "-X main.version=$v"
  for a in arm64 amd64; do go_build vendor-src darwin $a out/tmp/$a "-X main.version=$v"; done
  make_universal "$app/MacOS/Vendor Viewer" out/tmp/arm64 out/tmp/amd64
  cp vendor-src/Info.plist "$app/Info.plist"
  touch vendor/.dummy
}
if [ ! -e vendor ] || [ -e vendor/.dummy ]; then
  need go "ダミーのアプリを作るのに使う：https://go.dev/dl/"
  step "ダミーのアプリを用意" make_vendor
fi

export PACKAGE_VERSION=${PACKAGE_VERSION:-4.2.0}
NAME=out/VendorViewer-$PACKAGE_VERSION
for t in msi pkg dmg; do pack "$t" "$NAME.$t"; done

expect_path "$NAME.msi" 'C:\Program Files\Vendor Viewer\VendorViewer.exe'
expect_path "$NAME.msi" 'C:\ProgramData\Vendor Viewer\config.json'
expect_path "$NAME.pkg" '/Applications/Vendor Viewer.app/Contents/MacOS/Vendor Viewer'
expect_path "$NAME.pkg" '/Library/Application Support/Vendor Viewer/config.json'

# MDM の登録画面に入力する値を、出来上がった MSI から書き出す
"$KOMPOU" inspect "$NAME.msi" | jq -r '
  .package as $p | "# MDM に登録する値（\($p.productName) \($p.productVersion)）\n\n" +
  "| 項目 | 値 |\n| --- | --- |\n" +
  "| MSI の製品コード | `\($p.productCode)` |\n" +
  "| MSI のアップグレードコード | `\($p.upgradeCode)` |\n" +
  "| インストール | `msiexec /i \"" + "'"$(basename "$NAME.msi")"'" + "\" /qn /norestart` |\n" +
  "| アンインストール | `msiexec /x \($p.productCode) /qn /norestart` |\n" +
  (.registry[] | select(.key | test("Packages")) | "| 検出に使うレジストリ値 | `\(.root)\\\(.key)` の `\(.name)` |\n") +
  "| Mac アプリのバンドル ID | `com.example.vendorviewer` |\n" +
  "| pkg のパッケージ ID | `com.example.it.vendorviewer.main` |"' > out/mdm-info.md
cat out/mdm-info.md

# pkg から取り出したアプリが、同梱の設定を読んで動くことを確かめる（インストールはしない）
if [ "$HOST_OS" = macOS ]; then
  extract_pkg "$NAME.pkg" out/root
  VENDORVIEWER_CONFIG="out/root/Library/Application Support/Vendor Viewer/config.json" \
    "out/root/Applications/Vendor Viewer.app/Contents/MacOS/Vendor Viewer"
fi
