#!/usr/bin/env bash
# 「各 OS でビルド → 1 か所でパッケージング → 鍵を持つ場所で署名」の流れを、手元の 1 台で再現する。
. "$(dirname "$0")/../../scripts/lib.sh"
begin split-build-and-packaging
need cargo-xwin "cargo install cargo-xwin --locked"
export XWIN_CACHE_DIR="${XWIN_CACHE_DIR:-$ROOT/.tools/xwin-cache}" APP_VERSION=1.0.0

# 1. 各 OS でのビルド。CI では別々の runner で動かす
build_windows() {
  (cd app-windows && cargo xwin build --release --target x86_64-pc-windows-msvc)
  mkdir -p dist/windows && cp app-windows/target/x86_64-pc-windows-msvc/release/signboard.exe dist/windows/
}
step "Windows 版をビルド（CI では Windows の runner）" build_windows
if [ "$HOST_OS" = macOS ]; then step "macOS 版をビルド（CI では macOS の runner）" app-macos/build.sh
else [ -d dist/macos ] || skip "dist/macos がない。macOS で app-macos/build.sh を実行する"; fi

# 2. MSI：署名の計画を確認し、未署名の MSI を作る
"$KOMPOU" build --signing signing/windows.json --dry-run
pack msi out/signboard.msi
expect_path out/signboard.msi 'C:\Program Files\Signboard\signboard.exe'

# 3. pkg：本番の署名計画を確認する（鍵は読まれない）
"$KOMPOU" build --target pkg --signing signing/macos.json --dry-run

# 4. pkg：鍵を持つ場所を分ける流れを、アドホック署名で通す
if [ "$HOST_OS" = macOS ]; then
  rm -rf out/staging out/signing-job
  "$KOMPOU" stage installer.ts --target pkg -o out/staging             # パッケージング側
  mkdir -p out/signing-job && tar -cf - -C out staging | tar -xf - -C out/signing-job
  "$KOMPOU" sign --stage payload out/signing-job/staging --signing signing/macos-adhoc.json   # 署名側
  pack pkg out/signboard.pkg --payload out/signing-job/staging          # パッケージング側
  extract_pkg out/signboard.pkg out/root
  codesign --verify --deep --strict --verbose=2 out/root/Applications/Signboard.app
  out/root/Applications/Signboard.app/Contents/MacOS/Signboard --version
else
  pack pkg out/signboard.pkg
fi
pack dmg out/signboard.dmg
