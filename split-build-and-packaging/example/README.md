# サンプル：ビルドは各 OS、パッケージングと署名は 1 か所

## このサンプルで確かめられること

- 別々の OS でビルドしたプログラムを受け取り、1 か所で MSI と pkg / dmg にできること
- 署名の鍵を持つ作業だけを、パッケージングから切り離せること

![図：サンプルの中で起きること](./images/build.svg)

## 流れ

```text
Windows の runner ── signboard.exe ─┐
                                    ├─ パッケージング ─→ 署名 ─→ パッケージング ─→ 署名
macOS の runner ──── Signboard.app ─┘   （鍵なし）    （鍵あり）   （鍵なし）    （鍵あり）
                                       kompou stage    中の       kompou build   MSI / pkg
                                                    プログラム    --payload       全体
```

署名が 2 回に分かれるのは、中のプログラムとインストーラー本体の両方に署名が必要だからです。

## 必要なもの

- macOS（Swift のアプリをビルドするため）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Rust と `cargo-xwin`（手元で Windows 版の代わりを作るため）
- Xcode Command Line Tools

## 手順

```sh
./build.sh
```

1. Windows 版（Rust）と macOS 版（Swift）をビルドし、`dist/` に集める
2. MSI を作る
3. 本番用の署名の設定（`signing/windows.json`、`signing/macos.json`）を、`--dry-run` で確かめる。鍵は読まれない
4. pkg を、`stage` → 署名 → `build --payload` の順で作る。ここでは、証明書のいらない**アドホック署名**（`signing/macos-adhoc.json`）を使う

CI で使うときは [workflows/release.yml](./workflows/release.yml) を参考にします。作成と署名を別のジョブに分けるときは、**署名するジョブの Kompou も 1.4.0 以降**にしてください。古い版では、受け取ったものによって、作業フォルダーの外のファイルを書き換えられるおそれがありました（[詳細](../../docs/findings.md#セキュリティの修正)）。

## 確認方法

この Mac で確かめたこと：

- 別のフォルダーに渡して署名した `.app` が、pkg に入ったあとも `codesign --verify --deep --strict` に合格する
- pkg から取り出したアプリが起動する（インストールはしていない）
- 本番用の署名の設定が、`--dry-run` でエラーにならない
- ワークフローが、`actionlint` の指摘なしで通る

**未検証：** 本物の証明書での署名、Apple の公証、GitHub Actions 上での実行。アドホック署名は手順の確認用で、配布には使えません。本番では次を用意し、最初は社内向けの版で試します。

| 対象 | 必要なもの | 道具 |
| --- | --- | --- |
| MSI | コード署名証明書（鍵はクラウドか専用機器で保管） | jsign、または Windows の signtool |
| pkg / dmg | Developer ID Application と Developer ID Installer の証明書、公証用の API キー | rcodesign、または Apple の標準ツール |

署名後の確認コマンド：

```sh
# macOS
pkgutil --check-signature signboard.pkg
spctl --assess --type install --verbose signboard.pkg
```

```powershell
# Windows
Get-AuthenticodeSignature .\signboard.msi
```

証明書やパスワードは、リポジトリに置かず、CI のシークレットから渡してください。
