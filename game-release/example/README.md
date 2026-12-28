# サンプル：Ebitengine と LÖVE のゲームを両 OS に配る

## このサンプルで確かめられること

- Mac 1 台で、2 つのゲームエンジンの Windows 版と Mac 版をそろえられること
- 中のファイルが少ないゲームも多いゲームも、ほぼ同じ定義で MSI / pkg / dmg にできること

落ちてくる星を受け止める、同じ内容のゲームを 2 つ入れています。左右の矢印キーで動かします。

| | StarGo | StarLua |
| --- | --- | --- |
| エンジン | Ebitengine 2.10.7（Go） | LÖVE 11.5（Lua） |
| 用意のしかた | `go build` でビルドする | 公式の配布物に、ゲームを組み込む |
| MSI に入るもの | exe と使用許諾 | exe、DLL 7 個、使用許諾 |
| Mac 用のアプリ | ファイル 3 個 | ファイルとリンクで 174 個 |

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS（Linux と Windows でも動く作りだが、未検証）
- kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Go 1.25 以降
- `curl`、`zip`、`unzip`（macOS には標準で入っている）

C コンパイラや Windows SDK は要りません。初回だけ、Ebitengine のライブラリと、LÖVE の配布物（約 14 MB）をダウンロードします。

## 手順

```sh
./build.sh
```

1. StarGo を、Windows 用と Mac 用（Intel と Apple シリコン）にビルドする
2. LÖVE の配布物を取得し、ハッシュを確かめる（[fetch-love.sh](./love/fetch-love.sh)）
3. StarLua を組み立てる。Windows 用は `love.exe` の後ろにゲームをつなげ、Mac 用は `.app` の中にゲームを置く
4. kompou で、それぞれ MSI / pkg / dmg にする
5. pkg から Mac 版を取り出し、`--selftest` で起動する。**1 秒ほど、ゲームの画面が 2 回開きます**

LÖVE の保存先は `.tools/love` です。`LOVE_CACHE_DIR` で変えられます。

## 組み込むときの注意

- **`upgradeCode` を作り直す**：製品を見分ける番号です。`kompou guid` で最初に 1 回だけ作り、以後は変えません。
- **記録の保存先**：インストール先には、一般の利用者の権限では書き込めません。このサンプルは、利用者ごとのフォルダに保存します。アンインストールしても、記録は残ります。
- **アイコン**：このサンプルでは設定していません。Windows の StarLua には、LÖVE のアイコンが付きます。配布するときは、自分のゲームのものに変えます。
- **署名の順番**：LÖVE の Windows 版は、ゲームをつなげた**後に**署名します。Mac 版を公証に出すには、中のフレームワークにも署名が必要です。どちらも未検証です。
- **使用許諾**：エンジンや、中で使われているライブラリの表記を一緒に配ります。このサンプルは、`licenses.txt`（Ebitengine など）と `license.txt`（LÖVE）を入れています。

## ほかのゲームエンジンで使うには

書き出したフォルダを次の場所に置き、[love/installer.ts](./love/installer.ts) の名前と識別子を変えます。

| 置き場所 | 置くもの |
| --- | --- |
| `dist/windows/` | exe と、一緒に書き出されたファイルすべて |
| `dist/mac/` | `.app` |

Godot では、書き出し用のテンプレート（4.8 で約 1.3 GB）を入れたあと、`godot --headless --export-release` で書き出せます。**Godot、Unity などでは、まだ試していません。**

## 確認方法

この Mac で確かめたこと：

- 2 つのゲームと LÖVE の DLL が、MSI と pkg の決めた場所に入っている
- pkg から取り出した `.app` の中のリンクが、元と一致する
- pkg から取り出した 2 つのゲームが、Intel と Apple シリコンの両方に対応し、Apple シリコンの Mac で画面を出して 60 回更新できる（Intel 版も、同じ Mac の Rosetta で確認）

**未検証：** Windows での起動、Intel の Mac の実機での起動、両 OS の実機へのインストール。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりです。
