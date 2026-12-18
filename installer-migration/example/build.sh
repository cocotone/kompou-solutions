#!/usr/bin/env bash
# 既存の MSI を定義に変換 → 作り直して元と比べる → 次の版を作り、アップグレードできるかを検査する。
. "$(dirname "$0")/../../scripts/lib.sh"
begin installer-migration

pack msi out/legacy-3.2.0.msi legacy/installer.ts     # 「既存の MSI」の代わり
rm -rf out/migrated
step "変換して作り直し、元と比べる" ./migrate.sh out/legacy-3.2.0.msi out/migrated
grep -q 'no differences' out/migrated/diff.txt || die "作り直した MSI が元と違う"
record package msi ok "" "$(size_of out/migrated/rebuilt.msi)" rebuilt.msi "元の MSI と違いなし"

# 次の版：バージョンを上げ、productCode の指定を外す（版ごとに新しい番号が要るため）
next() {
  sed -e 's/version: "3\.2\.0"/version: "3.3.0"/' -e '/^ *productCode:/d' out/migrated/installer.ts > out/migrated/installer-next.ts
  grep -q 'version: "3.3.0"' out/migrated/installer-next.ts
  ! grep -q 'productCode:' out/migrated/installer-next.ts
}
step "次の版の定義を作る" next
pack msi out/legacy-3.3.0.msi out/migrated/installer-next.ts --baseline out/legacy-3.2.0.msi

# 自分の MSI で試すとき：LEGACY_MSI=/path/to/your.msi ./build.sh
if [ -n "${LEGACY_MSI:-}" ]; then
  rm -rf out/yours
  step "指定された MSI を変換" ./migrate.sh "$LEGACY_MSI" out/yours
fi
