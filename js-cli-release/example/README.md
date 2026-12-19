# サンプル：TypeScript の CLI を両 OS に配る

## このサンプルで確かめられること

- `deno compile` で、1 台の Mac から Windows 用と macOS 用の実行ファイルを作れること
- それを MSI / pkg / dmg にし、Node.js や Deno が入っていない PC にも配れる形にすること

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS、Linux、Windows（Git Bash）のどれか（実行して確かめたのは macOS だけ）
- kompou、`jq`（[共通の準備](../../docs/setup.md)）
- [Deno](https://docs.deno.com/runtime/)

## 手順

```sh
./build.sh
```

1. 単体テストを通す
2. `deno compile --target` で、CSV を集計する `csvstat` を OS ごとに作る
3. kompou で MSI / pkg / dmg にする

実行ファイルには Deno の本体が入るので、小さなツールでも 1 つ数十 MB 以上になります。実際のサイズは [ビルド検証の記録](../../docs/build-report.md) にあります。

macOS 版は Apple シリコン用だけです。Intel の Mac にも配るときは、`--target x86_64-apple-darwin` で別に作ります。

## 確認方法

この Mac で確かめたこと：

- 実行ファイルが、MSI と pkg の決めた場所に入っている
- pkg から取り出した `csvstat` が、CSV を集計する（インストールはしていない）

**未検証：** Windows の実機での動作。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりで、新しいターミナルで `csvstat <CSV ファイル>` を実行します。Bun の `bun build --compile` も未検証です。
