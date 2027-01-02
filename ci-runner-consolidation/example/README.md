# サンプル：1 つの CI ジョブで MSI と pkg を作る

## このサンプルで確かめられること

- Windows 用と macOS 用のプログラムと、MSI / pkg / dmg を、1 台ですべて作れること
- その作業を GitHub Actions の Ubuntu の runner 1 つにまとめる書き方

![図：サンプルの中で起きること](./images/build.svg)

## 中身

| ファイル | 内容 |
| --- | --- |
| [app/](./app/) | Go で作った小さな CLI（`relay`） |
| [makefat.go](./makefat.go) | Intel 用と Apple シリコン用を 1 つにまとめる。`lipo` と違い、macOS 以外でも動く |
| [workflows/release.yml](./workflows/release.yml) | Ubuntu の 1 ジョブで、ビルドからインストーラー作成まで行う |
| [workflows/verify-install.yml](./workflows/verify-install.yml) | Windows と macOS の runner で、インストールとアンインストールを確かめる |

## 必要なもの

- macOS、Linux、Windows（Git Bash）のどれか（実行して確かめたのは macOS だけ）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）
- Go

## 手順

手元で、CI と同じ作業をする：

```sh
./build.sh
```

GitHub Actions で使う：

1. このフォルダーの中身を、自分のリポジトリのルートに置く
2. `workflows/` の 2 つのファイルを `.github/workflows/` に移す
3. `v1.0.0` のようなタグを打つ

ワークフローは、公開済みの Kompou 1.4.3 をダウンロードします。版を変えるときは、`KOMPOU_VERSION` を書き換えます。セキュリティの修正が入った 1.4.0 以降を使ってください。

## CI の費用を見積もる

GitHub が公開している、標準の runner の 1 分あたりの料金です（[出典](https://docs.github.com/en/billing/reference/actions-runner-pricing)、2026-12-19 に確認）。

| runner | 1 分あたり | Linux との比 |
| --- | ---: | ---: |
| Linux（2 コア、x64） | $0.006 | 1 倍 |
| Windows | $0.010 | 約 1.7 倍 |
| macOS | $0.062 | 約 10.3 倍 |

1 回のリリースで減る金額は、次の式で計算します。時間はジョブごとに分単位へ切り上げます。

```text
減る金額 =（なくせる macOS のジョブの分数 × 0.062 + なくせる Windows のジョブの分数 × 0.010）
         − Linux のジョブで増える分数 × 0.006
```

- なくせるのは、**インストーラーを作るためだけのジョブ**です。プログラムのビルドやテストに macOS や Windows を使っているなら、そのジョブは残ります。
- プランに含まれる無料枠の範囲に収まっている間は、請求額は変わりません。

## 確認方法

この Mac で確かめたこと：

- MSI と pkg に、プログラムが決めた場所で入っている
- pkg から取り出した `relay` が起動する（インストールはしていない）
- 2 つのワークフローが、構文検査ツール `actionlint` の指摘なしで通る

**未検証：** GitHub Actions 上での実行、Ubuntu 上での作成、実機へのインストール。`verify-install.yml` は、次の項目を自動で確かめるように書いてあります。

- Windows：ICE 検証、インストール、コマンドの実行、アンインストール
- macOS：インストール、コマンドの実行、アンインストール

このサンプルの Mac 用プログラムは、Apple シリコン側だけに簡易署名が付きます。配布するときは、Developer ID で全体に署名し、公証を受けてください。
