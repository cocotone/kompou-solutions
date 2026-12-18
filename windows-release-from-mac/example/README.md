# サンプル：Rust の CLI を Mac だけで MSI にする

## このサンプルで確かめられること

- Mac で `cargo-xwin` を使い、`x86_64-pc-windows-msvc` 向けにビルドできること
- そのバイナリを、Mac 上で kompou を使って MSI にできること

## 必要なもの

- macOS
- Rust と `cargo-xwin`
- TODO（kompou ○.○ 以降）

## 手順

```sh
rustup target add x86_64-pc-windows-msvc
cargo install cargo-xwin
cargo xwin build --release --target x86_64-pc-windows-msvc

# TODO: kompou で MSI を生成
```

## 確認方法

- TODO（例：生成した MSI を Windows でインストール、アップグレード、アンインストールできること）
- TODO（例：インストール後、PATH からコマンドを実行できること）
