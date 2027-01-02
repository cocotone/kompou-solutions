# サンプル：AI で作ったツールを 1 コマンドでインストーラーにする

## このサンプルで確かめられること

- Rust か Go のフォルダーを渡すだけで、ビルドから MSI / pkg / dmg の作成まで進むこと
- AI エージェントに渡す手順書（[AGENTS.md](./AGENTS.md)）の例

企画書の `cargo kompou` は、まだ存在しません。[to-installer.sh](./to-installer.sh) は、その使い心地をいまの Kompou で試すための**試作**です。

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Rust のツール：Rust と `cargo-xwin`。Go のツール：Go

```sh
rustup target add x86_64-pc-windows-msvc aarch64-apple-darwin x86_64-apple-darwin
cargo install cargo-xwin --locked
```

`cargo-xwin` は、Microsoft の CRT と Windows SDK をダウンロードします。Microsoft のライセンスを確認してから使ってください。

## 手順

2 つのサンプル（Rust の `todo-count`、Go の `slugify`）をまとめて作る：

```sh
./build.sh
```

自分のツールで試す：

```sh
KOMPOU=/path/to/kompou ./to-installer.sh <ツールのフォルダー> <出力先>
```

名前とバージョンのほかに、次の情報が必要です。

| 言語 | 書く場所 | 例 |
| --- | --- | --- |
| Rust | `Cargo.toml` の `[package.metadata.kompou]` | [rust-tool/Cargo.toml](./rust-tool/Cargo.toml) |
| Go | `kompou.json` | [go-tool/kompou.json](./go-tool/kompou.json) |

`upgrade-code` は製品を見分ける番号です。`kompou guid` で最初に 1 回だけ作り、以後は変えません。サンプルの番号を使い回さないでください。

## 確認方法

この Mac で確かめたこと：

- どちらのツールも、1 コマンドで 3 形式ができる
- pkg から取り出したツールが動く（インストールはしていない）

**未検証：** 実機へのインストールと、AI エージェントに `AGENTS.md` だけを渡して完成させられるか。実機での手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりです。
