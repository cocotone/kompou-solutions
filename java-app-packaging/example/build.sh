#!/usr/bin/env bash
# Java アプリに専用の実行環境を付けて、jpackage を使わずに MSI / pkg / dmg にする。
#
#   JAVA_HOME      このマシンの JDK（jlink を含む）
#   WINDOWS_JMODS  Windows 用 JDK の jmods フォルダー。JAVA_HOME と同じ版のもの
. "$(dirname "$0")/../../scripts/lib.sh"
begin java-app-packaging
[ -n "${JAVA_HOME:-}" ] || JAVA_HOME=$ROOT/.tools/jdk-mac/Contents/Home
[ -n "${WINDOWS_JMODS:-}" ] || WINDOWS_JMODS=$(ls -d "$ROOT"/.tools/jmods-win/*/ 2>/dev/null | head -1 || true)
[ -x "$JAVA_HOME/bin/jlink" ] || skip "JDK がない。JAVA_HOME を設定する：https://adoptium.net/"
[ -f "${WINDOWS_JMODS%/}/java.base.jmod" ] || skip "Windows 用の jmods がない。WINDOWS_JMODS を設定する：https://adoptium.net/"

MODULES=java.base
compile() {
  rm -rf dist; mkdir -p dist/classes dist/macos dist/windows
  "$JAVA_HOME/bin/javac" -d dist/classes $(find src -name '*.java')
  "$JAVA_HOME/bin/jar" --create --file dist/ledger.jar --main-class com.example.ledger.Main -C dist/classes .
}
link() { # 出力先 [追加の引数...]
  local out=$1; shift
  "$JAVA_HOME/bin/jlink" "$@" --add-modules "$MODULES" --strip-debug --no-header-files --no-man-pages --compress zip-6 --output "$out"
}
step "javac と jar" compile
step "jlink：macOS 用の実行環境" link dist/macos/runtime
step "jlink：Windows 用の実行環境" link dist/windows/runtime --module-path "$WINDOWS_JMODS"

for t in msi pkg dmg; do pack "$t" out/ledger.$t; done
expect_path out/ledger.msi 'C:\Program Files\Ledger\ledger.jar'
expect_path out/ledger.msi 'C:\Program Files\Ledger\runtime\bin\java.exe'
expect_path out/ledger.pkg '/usr/local/bin/ledger'
if [ "$HOST_OS" = macOS ]; then
  extract_pkg out/ledger.pkg out/root
  app="out/root/Library/Application Support/Ledger"
  "$app/runtime/bin/java" -jar "$app/ledger.jar"
fi
