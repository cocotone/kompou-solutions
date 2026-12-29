# サンプルの準備と、実機での確認

すべてのサンプルに共通する内容です。サンプルごとに追加で必要なものは、各 `example/README.md` にあります。

## 共通の準備

### kompou 1.3.0 以降

サンプルは、pkg / dmg を作れる kompou 1.3.0 以降で動きます。ただし、1.3.5 と 1.4.0 にセキュリティの修正が入っているので、**最新版を使ってください**（2026-12-29 時点では 1.4.3。検証もこの版で行いました）。公式のスクリプトで、最新版が入ります。

```sh
curl -fsSL https://raw.githubusercontent.com/cocotone/kompou/main/install.sh | sh
```

PATH にない場所の kompou を使うときは、環境変数で渡します。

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
scripts/build-all                          # 全部
scripts/build-all java-app-packaging       # 指定したものだけ
scripts/build-all --update-report          # 全部ビルドし、docs/build-report.md の表も更新する
```

- 1 つ失敗しても残りを続けます。失敗が 1 つでもあれば、終了コードは 0 以外になります。
- 必要なツールがないサンプルは「スキップ」になり、入れ方が表示されます。
- 結果は `out/build-results.md`、詳しい記録は `out/logs/` にできます。
- Mac を操作せずに長時間動かすときは、電源につないで `caffeinate -s scripts/build-all` とします。スリープすると、そこで止まるためです。

エディターで `installer.ts` の型を確かめるには、`kompou init . --types-only` で `msi.d.ts` を作ります。

## 実機での確認

`build.sh` は、作ったパッケージの中身を調べますが、**PC にはインストールしません**。実機での確認は、仮想マシンや検証用の端末で行ってください。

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

macOS には、pkg をアンインストールする標準の機能がありません。kompou は、`Uninstall <名前>.pkg` を一緒に作ります。

サンプルの pkg には署名がないため、ダブルクリックで開くと macOS に止められます。上のコマンドは、**自分で作った pkg を検証用の端末に入れるとき**だけ使ってください。配布するものは、Developer ID で署名し、公証を受けます。
