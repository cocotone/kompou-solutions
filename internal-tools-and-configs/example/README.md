# サンプル：設定・証明書・フォント・社内ツールを両 OS に配る

## このサンプルで確かめられること

- 1 つの定義から、Windows 用の MSI と macOS 用の pkg / dmg を作れること
- 実行ファイルのビルドがなくても、設定ファイルやスクリプトだけでインストーラーを作れること

![図：サンプルの中で起きること](./images/build.svg)

## 配るもの

すべてダミーです。

| 中身 | Windows での置き場所 | macOS での置き場所 |
| --- | --- | --- |
| VPN の設定 | `C:\ProgramData\Example Corp\vpn` | `/Library/Application Support/Example Corp/vpn` |
| ルート証明書 | `C:\ProgramData\Example Corp\certs` | `/Library/Application Support/Example Corp/certs` |
| フォント | `C:\Windows\Fonts` | `/Library/Fonts` |
| 社内ツール `it-check` | `C:\Program Files\Example Corp Tools` | `/usr/local/bin` |

![図：同じ中身が、OS ごとの決まった場所に入る](./images/locations.svg)

## 必要なもの

- macOS、Windows（Git Bash）、Linux のどれか（実行して確かめたのは macOS だけ）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）

## 手順

```sh
./build.sh
```

`out/` に `it-settings-1.0.0` の `.msi`、`.pkg`、`.dmg` ができます。版を変えるときは `SETTINGS_VERSION=1.1.0 ./build.sh` とします。

自社の設定に置き換えるときは、`payload/` のファイルを差し替え、[installer.ts](./installer.ts) の会社名、`identifier`、`upgradeCode`（`kompou guid` で新しく作る）を変えます。

## 証明書について

このサンプルは、証明書の**ファイルを置くだけ**です。OS に「信頼させる」処理は含みません。

- Windows：グループポリシーか MDM の証明書プロファイルで配る
- macOS：MDM の証明書プロファイルで配る。スクリプトから無人で信頼させる方法は、Apple がサポートしていない

同梱の `example-root-ca.crt` は、このサンプル専用に作った自己署名の証明書です。秘密鍵は作成時に破棄しました。**信頼済みとして登録しないでください。**

## 確認方法

この Mac で確かめたこと：4 種類の中身が、MSI と pkg のそれぞれで上の表の場所に入っている（`build.sh` が検査し、違えば止まる）。

**未検証：** このサンプルを Windows で動かすこと（[公式の CI では、Windows で pkg を作れています](../../docs/build-report.md#公式で確認されていること)）と、実機へのインストール。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりで、あわせて次を見ます。

- 新しいターミナルで `it-check` を実行すると、配った設定が見つかる
- フォントの一覧に、サンプルのフォントが出る
- アンインストールすると、上の表のファイルが消える
