# サンプル：Tauri アプリを Mac だけで MSI 付きリリース

## このサンプルで確かめられること

- Tauri 2 のアプリを、Mac で Windows 向けにビルドできること
- Tauri 自身の MSI 作成（Windows 専用）の代わりに、kompou で MSI を作れること

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS
- kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Rust、`cargo-xwin`、Tauri の CLI、LLVM（Windows 用のアイコンなどを埋め込む `llvm-rc` を使う）

```sh
rustup target add x86_64-pc-windows-msvc aarch64-apple-darwin x86_64-apple-darwin
cargo install cargo-xwin tauri-cli --locked
brew install llvm
```

`cargo-xwin` は、Microsoft の CRT と Windows SDK をダウンロードします。Microsoft のライセンスを確認してから使ってください。

## 手順

```sh
./build.sh
```

1. `cargo tauri build --runner cargo-xwin --no-bundle` で `Memo.exe` を作る
2. Intel と Apple シリコンの両方で動く `Memo.app` を作る
3. kompou で MSI / pkg / dmg にする

## つまずいた点

- Rust の `+crt-static` を自分で指定すると、Tauri 自身の設定とぶつかり、`undefined symbol: round` などでリンクに失敗します。Tauri に任せれば、追加の DLL がいらない exe になります。
- 別の `cargo-xwin` と同時に動かすと、準備中のファイルがぶつかって失敗することがあります。1 つずつ動かしてください。

## 確認方法

この Mac で確かめたこと：

- `Memo.exe` と `Memo.app` が、MSI と pkg の決めた場所に入っている
- `Memo.exe` が必要とする DLL は、Windows に標準で入っているものだけ

**未検証：** Windows の実機での起動。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりです。Tauri のアプリは画面の表示に WebView2 を使います。Windows 11 には標準で入っていますが、入っていない端末では別に配る必要があります。このサンプルの MSI は WebView2 を入れません。
