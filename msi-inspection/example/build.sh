#!/usr/bin/env bash
# 届いた MSI の代わりを 2 版作り、インストールせずに中身と変更点を調べる。
. "$(dirname "$0")/../../scripts/lib.sh"
begin msi-inspection
V=1.0.0 pack msi out/incoming-1.0.0.msi incoming-src/installer.ts
V=2.0.0 pack msi out/incoming-2.0.0.msi incoming-src/installer.ts

review() { ./review.sh out/incoming-2.0.0.msi out/incoming-1.0.0.msi > out/review.md; }
step "2.0.0 を審査（1.0.0 と比較）" review
sed '/^## 前の版/,$d' out/review.md
# 2.0.0 で増えた 3 つの変更に、報告書で気づけることを確かめる
for word in 'CurrentVersion\Run' Readme_Firewall1 Readme_Task1; do
  grep -qF -- "$word" out/review.md || die "報告書に「${word}」が出てこない"
done
