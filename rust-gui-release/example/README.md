# サンプル：純 Rust の GUI アプリを両 OS に配る

## このサンプルで確かめられること

- egui で作った画面付きのアプリを、Mac で Windows 向けにもビルドできること
- Tauri のインストーラー作成機能がなくても、MSI / pkg / dmg を作れること

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Rust と `cargo-xwin`

```sh
rustup target add x86_64-pc-windows-msvc aarch64-apple-darwin x86_64-apple-darwin
cargo install cargo-xwin --locked
```

`cargo-xwin` は、Microsoft の CRT と Windows SDK をダウンロードします。Microsoft のライセンスを確認してから使ってください。

## 手順

```sh
./build.sh
```

1. `cargo xwin build` で `Palette.exe` を作る
2. Intel 用と Apple シリコン用をビルドし、1 つにまとめて `Palette.app` を組み立てる
3. Kompou で MSI / pkg / dmg にする

## ほかの GUI ライブラリの結果

小さなアプリを作り、同じ Mac から Windows 向けにビルドして確かめました。

| ライブラリ | Mac から Windows 向けのビルド | 補足 |
| --- | --- | --- |
| egui / eframe 0.38 | 成功 | このサンプル |
| Iced 0.14 | 成功 | ビルドだけ確認。リポジトリには含めていない |
| GPUI 0.3 | **リリースビルドは失敗**、デバッグビルドは成功 | 下を参照 |
| Slint | 未検証 | |

GPUI のリリースビルドは、画面描画用の部品（シェーダー）を `fxc.exe` で作ります。これは Windows でしか動きません。エラーメッセージは、Windows で作った部品のフォルダーを `GPUI_SHADERS_DIR` で渡す方法を案内しています。この方法は未検証です。

## 確認方法

この Mac で確かめたこと：

- `Palette.exe` と `Palette.app` が、MSI と pkg の決めた場所に入っている
- pkg から取り出したアプリが Intel と Apple シリコンの両方に対応し、`--version` に応答する（画面の表示は確かめていない）

**未検証：** Windows の実機での起動と画面の表示。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりです。
