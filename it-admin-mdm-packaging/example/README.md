# サンプル：既存アプリと設定を MDM 向けに包む

## このサンプルで確かめられること

- ビルド済みのアプリに手を加えず、会社の設定と一緒に MSI と pkg / dmg にできること
- MDM の登録画面に入れる値（製品コード、コマンド、バンドル ID など）を書き出せること

「他社から受け取ったアプリ」の代わりに、Go で作ったダミーの Vendor Viewer を使います。

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS、Windows（Git Bash）、Linux のどれか（実行して確かめたのは macOS だけ）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Go（ダミーのアプリを作るときだけ）

## 手順

```sh
./build.sh
```

1. ダミーのアプリを `vendor/` に作る
2. アプリと `config/config.json` を、MSI / pkg / dmg に包む
3. MDM に登録する値を `out/mdm-info.md` に書き出す

実際のアプリを包むときは、次のようにします。

1. `vendor/` があれば消し、新しく作った `vendor/windows/` にプログラム一式を、`vendor/macos/` に `.app` を置く（自分で作った `vendor/` は、`build.sh` が上書きしない）
2. [installer.ts](./installer.ts) のアプリ名、会社名、`identifier`、`upgradeCode`（`kompou guid` で新しく作る）を変える
3. `PACKAGE_VERSION=<アプリの版> ./build.sh` を実行する

アプリの使用許諾で、再パッケージと社内配布が認められているかを先に確認してください。

## 確認方法

この Mac で確かめたこと：

- アプリと設定が、MSI と pkg のそれぞれで決めた場所に入っている
- pkg から取り出したアプリが、同梱した設定を読んで起動する（インストールはしていない）
- `out/mdm-info.md` に、製品コードとコマンドが出ている

**未検証：** このサンプルを Windows で動かすこと（[公式の CI では、Windows で pkg を作れています](../../docs/build-report.md#公式で確認されていること)）、実機へのインストール、MDM からの配布。MDM での確認は、テスト用の端末グループで次のように行います。

| 配布先 | 登録のしかた | 注意 |
| --- | --- | --- |
| Intune（Windows） | 「基幹業務アプリ」に `.msi` を登録し、テスト端末に割り当てる | 追加できるコマンドライン引数は 1 つだけ |
| Intune（macOS、アンマネージド PKG） | 「macOS アプリ（PKG）」に `.pkg` を登録し、`mdm-info.md` のバンドル ID を検出に使う | 未署名でも登録できる。「アンインストール」の割り当てはない |
| Intune（macOS、基幹業務アプリ） | Developer ID Installer 証明書で署名してから登録する | 「管理対象」の条件（単一のアプリ、入れ子のパッケージなし）に合うかは要確認 |
| Configuration Manager | `.msi` からアプリケーションを作る | Windows だけ |
| Jamf Pro | パッケージとして登録し、ポリシーで配る | 形式と署名の条件は、公式文書で確認できていない |

どの配布先でも、新規インストール、新しい版へのアップグレード、アンインストールの 3 つを確かめます。
