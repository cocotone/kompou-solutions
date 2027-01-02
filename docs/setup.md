# サンプルの準備と、実機での確認

すべてのサンプルに共通する内容です。サンプルごとに追加で必要なものは、各 `example/README.md` にあります。

## 共通の準備

### Kompou 1.3.0 以降

サンプルは、pkg / dmg を作れる Kompou 1.3.0 以降で動きます。ただし、1.3.5 と 1.4.0 にセキュリティの修正が入っているので、**最新版を使ってください**（2027-01-02 時点では 1.4.3。検証もこの版で行いました）。次のどれかで入ります。Node.js は要りません。

macOS と Linux：

```sh
# 公式のスクリプト
curl -fsSL https://raw.githubusercontent.com/cocotone/kompou/main/install.sh | sh
# または Homebrew
brew install --cask cocotone/tap/kompou
```

Windows（PowerShell）：

```powershell
# 公式のスクリプト
irm https://raw.githubusercontent.com/cocotone/kompou/main/install.ps1 | iex
# または winget
winget install --id COCOTONE.Kompou
```

- 更新は、スクリプトなら同じ行をもう一度実行します。Homebrew は `brew upgrade --cask kompou`、winget は `winget upgrade --id COCOTONE.Kompou` です。
- winget は、版ごとに審査があるため、新しい版が届くまでに時間がかかることがあります。
- デスクトップアプリの `kompou-gui` は、Windows と macOS では一緒に入ります。Linux では、[リリースページ](https://github.com/cocotone/kompou/releases)の deb、rpm、または名前に `-gui` が付くファイルを使います。
- CI では、スクリプトで版を固定します。書き方は [CI のサンプル](../ci-runner-consolidation/example/workflows/release.yml)にあります。

このリポジトリでは、macOS で Homebrew から入れた 1.4.3 の動作を確かめました。Windows と Linux への導入は、このリポジトリでは未検証です（[公式の CI では成功しています](./build-report.md#公式で確認されていること)）。

PATH にない場所の Kompou を使うときは、環境変数で渡します。

```sh
export KOMPOU=/path/to/kompou/bin/kompou
```

`build.sh` は、`KOMPOU`、PATH、`.ref/` の順に探し、pkg を作れない古い版は使いません。

### jq

結果の検査に使います。最近の macOS には標準で入っています。入っていない場合は `brew install jq` などで入れてください。

### シェル

macOS と Linux では標準の bash で動きます。Windows では Git Bash を想定していますが、未検証です。

## 全部をまとめてビルドする

```sh
scripts/build-all.sh                       # 全部
scripts/build-all.sh java-app-packaging    # 指定したものだけ
scripts/build-all.sh --update-report       # 全部ビルドし、docs/build-report.md の表も更新する
```

- 1 つ失敗しても残りを続けます。失敗が 1 つでもあれば、終了コードは 0 以外になります。
- 必要なツールがないサンプルは「スキップ」になり、入れ方が表示されます。
- 結果は `out/build-results.md`、詳しい記録は `out/logs/` にできます。
- Mac を操作せずに長時間動かすときは、電源につないで `caffeinate -s scripts/build-all.sh` とします。スリープすると、そこで止まるためです。

### 仮想マシンの中でビルドする

Apple シリコンの Mac と [Tart](https://tart.run) があれば、Go、Rust、JDK などをこの Mac に入れずに、全部をビルドできます。この Mac に要るのは、Tart、Node.js、`jq` です。

```sh
scripts/build-in-tart.sh                       # 全部ビルドし、検証の記録と HTML を更新する
scripts/build-in-tart.sh java-app-packaging    # 指定したものだけ。文書は更新しない
scripts/build-in-tart.sh --rebuild             # 道具を入れた仮想マシンを作り直してから、全部ビルドする
```

- 初回は、道具を入れた仮想マシン `kompou-solutions-build` を作ります。元のイメージが手元にある状態で、ビルドも含めて約 12 分かかりました（イメージは数十 GB）。2 回目からは、その複製でビルドし、終わると複製を消します。
- 道具、ライブラリ、Windows SDK は、この Mac の一時フォルダーに取得して渡します。仮想マシンのネットワークは切っておくので、中では何もダウンロードしません。
- 依存するライブラリが変わると、仮想マシンを自動で作り直します。
- 検証の記録は、**全件が成功したときだけ**更新します。失敗かスキップが 1 つでもあれば、文書は変わりません。
- 手元の変更も、コミットしていないものを含めてビルドします。この Mac に戻すのは、結果の表とログ（`out/tart/`）だけです。
- Kompou は、毎回、公開中の最新版になります。ほかの道具を新しくするときは `--rebuild` を付けます。
- macOS の仮想マシンは、同時に 2 つまでしか動きません。ほかに動いているものがあれば、止めてから実行します。
- 仮想マシンが要らなくなったら、`tart delete kompou-solutions-build` で消せます。

エディターで `installer.ts` の型を確かめるには、`kompou init . --types-only` で `msi.d.ts` を作ります。

## 実機での確認

`build.sh` は、作ったパッケージの中身を調べますが、**PC にはインストールしません**。実機での確認は、仮想マシンや検証用の端末で行ってください。

### 使い捨ての環境で自動で確かめる

Kompou の配布物の `extras/` に、まっさらな環境でインストールからアンインストールまでを行い、残ったものを一覧にするツールがあります。**このリポジトリでは、まだ使っていません**（内容は Kompou 1.4.3 の文書による）。

| ツール | 確かめるもの | 必要なもの |
| --- | --- | --- |
| `extras/sandbox-e2e`（Windows 版の配布物） | MSI | Windows 11 の Pro、Enterprise、Education と、Windows サンドボックス |
| `extras/tart-e2e`（macOS 版の配布物） | pkg、dmg | Apple シリコンの Mac、[Tart](https://tart.run)、macOS の仮想マシン（ディスクを約 35 GB 使う） |

macOS では、次のように使います。`--previous` を付けると、前の版からのアップグレードも確かめます。

```sh
extras/tart-e2e/tart-e2e.sh 対象.pkg
extras/tart-e2e/tart-e2e.sh --previous 前の版.pkg 対象.pkg
```

Windows では、`try-sandbox-e2e.bat` に MSI をドロップします。Homebrew で入れた場合、`extras/` は `$(brew --caskroom)/kompou/<版>/` の下にあります。

### Windows（MSI）

管理者のコマンドプロンプトで実行します。

```bat
kompou validate 対象.msi
msiexec /i 対象.msi /qn /l*v install.log
msiexec /i 次の版.msi /qn /l*v upgrade.log
msiexec /x 次の版.msi /qn /l*v uninstall.log
```

1 行目の ICE 検証には、Windows SDK の `darice.cub` が必要です。

| 確かめること | 合格の目安 |
| --- | --- |
| 新規インストール | 終了コードが 0 で、ファイルが決めた場所にある。アプリが起動する |
| アップグレード | 「インストールされているアプリ」に 1 つだけ出て、新しい版になっている |
| アンインストール | 入れたファイル、PATH の追加、サービスが消えている |

### macOS（pkg）

```sh
sudo installer -pkg 対象.pkg -target /
pkgutil --pkgs | grep <パッケージ ID>
sudo installer -pkg "Uninstall 対象.pkg" -target /
```

macOS には、pkg をアンインストールする標準の機能がありません。Kompou は、`Uninstall <名前>.pkg` を一緒に作ります。

サンプルの pkg には署名がないため、ダブルクリックで開くと macOS に止められます。上のコマンドは、**自分で作った pkg を検証用の端末に入れるとき**だけ使ってください。配布するものは、Developer ID で署名し、公証を受けます。
