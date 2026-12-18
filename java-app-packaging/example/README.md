# サンプル：Java アプリを jpackage なしで両 OS に配る

## このサンプルで確かめられること

- 1 台の Mac で、Windows 用と macOS 用の Java 実行環境を作れること
- アプリと実行環境をまとめて、MSI / pkg / dmg にできること

利用者の PC に Java が入っていなくても動く形にします。

![図：サンプルの中で起きること](./images/build.svg)

## 必要なもの

- macOS または Linux（実行して確かめたのは macOS だけ。Linux では macOS 用の実行環境を作るために、macOS 用の jmods も要る）
- kompou、`jq`（[共通の準備](../../docs/setup.md)）
- JDK 25
- **Windows 用の jmods**（JDK の部品をまとめたファイル）。JDK と同じ版のもの

Temurin 25 では、JDK の配布物に jmods が入っていません。[Adoptium](https://adoptium.net/) から、別の配布物としてダウンロードします。

## 手順

```sh
export JAVA_HOME=/path/to/jdk
export WINDOWS_JMODS=/path/to/windows-jmods
./build.sh
```

1. `javac` と `jar` で `ledger.jar` を作る
2. `jlink` で、必要な部品だけの実行環境を OS ごとに作る
3. kompou で MSI / pkg / dmg にする

自分のアプリに使うときは、`build.sh` の `MODULES` に必要なモジュールを書きます。`jdeps --print-module-deps <アプリ>.jar` で調べられます。

## 起動のしかた

`jpackage` が作る起動用の exe や `.app` は、kompou では作れません。このサンプルでは、代わりに短いスクリプト（[launcher/](./launcher/)）を入れ、`ledger` コマンドで起動します。

画面のあるアプリでは、起動時に黒い画面が出る、独自のアイコンが付かないなどの差が出ます。その場合は、起動用の exe を別に用意します。

## 確認方法

この Mac で確かめたこと：

- MSI に、`ledger.jar` と Windows 用の `java.exe` が入っている
- pkg から取り出した実行環境で、アプリが動く（インストールはしていない）

**未検証：** Windows の実機での起動。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりで、Java が入っていない端末で `ledger` を実行します。
