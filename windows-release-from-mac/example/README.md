# サンプル：Rust の CLI を Mac だけで MSI にする

## このサンプルで確かめられること

- Mac で `cargo-xwin` を使い、`x86_64-pc-windows-msvc` 向けにビルドできること
- そのバイナリを、Mac 上の Kompou で MSI にできること
- 前の版からアップグレードできる組み合わせかを、MSI を作るときに検査できること
- インストーラーの画面を、インストールせずに画像（SVG）で確かめられること

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS または Linux（実行して確かめたのは macOS だけ）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Rust と `cargo-xwin`

```sh
rustup target add x86_64-pc-windows-msvc
cargo install cargo-xwin --locked
```

`cargo-xwin` は、最初のビルドで Microsoft の CRT と Windows SDK をダウンロードします。Microsoft のライセンスが適用されるので、業務で使う前に条件を確認してください。

## 手順

```sh
./build.sh
```

`build.sh` が行うことは、次の 3 つです。

1. `cargo xwin build` で `greet.exe` を作る
2. Kompou で `out/greet-1.0.0-x64.msi` を作る
3. 版番号を 1.1.0 にした MSI を、`--baseline` で 1.0.0 と比べながら作る

インストーラーの中身は [installer.ts](./installer.ts) に書いてあります。`greet.exe` を `C:\Program Files\Greet CLI` に置き、そのフォルダーを PATH に追加します。

![図：前の版から更新できるかを、作るときに確かめる](./images/upgrade-check.svg)

## 確認方法

この Mac で確かめたこと：

- `out/greet-1.0.0-x64.msi` に、`C:\Program Files\Greet CLI\greet.exe` が入っている
- `out/greet-1.1.0-x64.msi` が、1.0.0 からのアップグレードの検査に合格する
- `out/preview/` の SVG を開くと、ライセンス表示やフォルダー選択の画面が見られる

**未検証：** Windows の実機での動作と ICE 検証。管理者のコマンドプロンプトで、次の順に確かめます。

```bat
kompou build installer.ts --validate
msiexec /i greet-1.0.0-x64.msi /qn /l*v install.log
greet
msiexec /i greet-1.1.0-x64.msi /qn /l*v upgrade.log
msiexec /x greet-1.1.0-x64.msi /qn /l*v uninstall.log
```

- 1 行目は、環境変数 `APP_EXE` と `APP_VERSION` を設定してから実行する
- `greet` は、新しいコマンドプロンプトを開いて実行する（PATH の変更は、開いている画面には反映されない）
- アップグレード後、「インストールされているアプリ」の Greet CLI が 1 つだけで、版が 1.1.0 になっている
- アンインストール後、`C:\Program Files\Greet CLI` と PATH の追加分が消えている
