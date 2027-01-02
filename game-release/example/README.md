# サンプル：Ebitengine、tetra3d、LÖVE のゲームを両 OS に配る

## このサンプルで確かめられること

- Mac 1 台で、3 つのゲームの Windows 版と Mac 版をそろえられること
- 3D の描画と音が加わっても、追加の道具や DLL なしで、exe 1 つにまとまること
- 中のファイルが少ないゲームも多いゲームも、ほぼ同じ定義で MSI / pkg / dmg にできること

| | StarGo | StarTetra | StarLua |
| --- | --- | --- | --- |
| 内容 | 落ちてくる星を受け止める | 奥へ進み続ける 3D シューティング | StarGo と同じ |
| エンジン | Ebitengine 2.10.7（Go） | tetra3d 0.18.0 と Ebitengine 2.10.7（Go） | LÖVE 11.5（Lua） |
| 用意のしかた | `go build` でビルドする | 同左 | 公式の配布物に、ゲームを組み込む |
| MSI に入るもの | exe と使用許諾 | exe と使用許諾 | exe、DLL 7 個、使用許諾 |
| Mac 用のアプリ | ファイル 3 個 | ファイル 3 個 | ファイルとリンクで 174 個 |

StarGo と StarLua は、左右の矢印キーで動かします。StarTetra の遊び方は、[下](#startetra-の遊び方と作り)にあります。

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS（Linux と Windows でも動く作りだが、未検証）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Go 1.25 以降
- `curl`、`zip`、`unzip`（macOS には標準で入っている）

C コンパイラや Windows SDK は要りません。初回だけ、Ebitengine と tetra3d のライブラリと、LÖVE の配布物（約 14 MB）をダウンロードします。

## 手順

```sh
./build.sh
```

1. StarGo と StarTetra を、Windows 用と Mac 用（Intel と Apple シリコン）にビルドする
2. LÖVE の配布物を取得し、ハッシュを確かめる（[fetch-love.sh](./love/fetch-love.sh)）
3. StarLua を組み立てる。Windows 用は `love.exe` の後ろにゲームをつなげ、Mac 用は `.app` の中にゲームを置く
4. Kompou で、それぞれ MSI / pkg / dmg にする
5. pkg から Mac 版を取り出し、`--selftest` で起動する。**1〜2 秒ずつ、ゲームの画面が 3 回開きます**（音は出ません）

LÖVE の保存先は `.tools/love` です。`LOVE_CACHE_DIR` で変えられます。

## StarTetra の遊び方と作り

自機を操り、平原、市街、トンネル、防衛線を抜けて、最後に待つ大型メカ「GORGON」を倒します。1 周は 3 分ほどです。低い解像度の線画は、1990 年代の立体ゲームを意識したものです。画面は、生成りの紙に墨で描いた図面のような色合いにし、敵の弾とボスの弱点、残り少ない盾だけを朱色にしています。

| 操作 | キーボード | ゲームパッド |
| --- | --- | --- |
| 移動 | 矢印キー、または WASD | 左スティック、十字ボタン |
| 撃つ（押し続けると連射） | スペース、Z | 下のボタン（A） |
| ボム（弾を消し、敵をまとめて攻撃する） | X | 左のボタン（X） |
| 回転（回っている間は、敵の弾をはじく） | C、Shift | L、R |
| 一時停止 | P、Esc | START |
| 音の入り切り、全画面 | M、F | なし |

インストーラーを作らずに遊ぶには、次のようにします。

```sh
cd tetra3d
go run .
```

形も、曲も、効果音も、すべてコードで作っています。画像、音、3D モデルのファイルはありません。

| ファイル | 内容 |
| --- | --- |
| [models.go](./tetra3d/models.go) | 自機、敵、地形の形 |
| [stage.go](./tetra3d/stage.go) | ステージの構成と、敵の動き |
| [world.go](./tetra3d/world.go) | 自機の操作、当たり判定、デモ用の自動操縦 |
| [render.go](./tetra3d/render.go)、[retro.kage](./tetra3d/retro.kage) | tetra3d での描画と、紙に墨で描いたような線画に仕上げるシェーダー |
| [music.go](./tetra3d/music.go)、[synth.go](./tetra3d/synth.go) | 楽譜と効果音、それを音にする FM 音源 |

`go test .` を実行すると、画面を出さずに自動操縦で 2 周分を進め、ボスまで倒せることを確かめます。

## 組み込むときの注意

- **`upgradeCode` を作り直す**：製品を見分ける番号です。`kompou guid` で最初に 1 回だけ作り、以後は変えません。
- **記録の保存先**：インストール先には、一般の利用者の権限では書き込めません。このサンプルは、利用者ごとのフォルダーに保存します。アンインストールしても、記録は残ります。
- **アイコン**：このサンプルでは設定していません。Windows の StarLua には、LÖVE のアイコンが付きます。配布するときは、自分のゲームのものに変えます。
- **署名の順番**：LÖVE の Windows 版は、ゲームをつなげた**後に**署名します。Mac 版を公証に出すには、中のフレームワークにも署名が必要です。どちらも未検証です。
- **使用許諾**：エンジンや、中で使われているライブラリの表記を一緒に配ります。このサンプルは、`licenses.txt`（Ebitengine、tetra3d など）と `license.txt`（LÖVE）を入れています。

## ほかのゲームエンジンで使うには

書き出したフォルダーを次の場所に置き、[love/installer.ts](./love/installer.ts) の名前と識別子を変えます。

| 置き場所 | 置くもの |
| --- | --- |
| `dist/windows/` | exe と、一緒に書き出されたファイルすべて |
| `dist/mac/` | `.app` |

Godot では、書き出し用のテンプレート（4.8 で約 1.3 GB）を入れたあと、`godot --headless --export-release` で書き出せます。**Godot、Unity などでは、まだ試していません。**

## 確認方法

この Mac で確かめたこと：

- 3 つのゲームと LÖVE の DLL が、MSI と pkg の決めた場所に入っている
- pkg から取り出した `.app` の中のリンクが、元と一致する
- pkg から取り出した 3 つのゲームが、Intel と Apple シリコンの両方に対応し、Apple シリコンの Mac で画面を出して 60 回更新できる（Intel 版も、同じ Mac の Rosetta で確認）
- StarTetra が 3D の場面を描き、曲の再生を始められる（音量 0 で確認）
- StarTetra を、自動操縦で最後まで進められる

**未検証：** Windows での起動、StarTetra のゲームパッドでの操作、Intel の Mac の実機での起動、両 OS の実機へのインストール。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりです。
