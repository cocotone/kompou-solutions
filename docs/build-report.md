# ビルド検証の記録

計測日：2027-01-02

## 結論

- 15 件のサンプルは、Mac 1 台ですべてビルドできました。計測は、その Mac の仮想マシンの中で行いました。失敗とスキップは 0 件です。
- 15 件とも、計測日に公開されていた最新版の Kompou で作りました。版は下の「環境」にあります。
- インストーラー 1 つの作成は、最も長いものでも 5 秒以内でした。多くは 1 秒かかっていません。
- 確かめたのは「作れること」と「中身が想定どおりであること」です。**Windows と Mac の実機へのインストールは、1 件も行っていません。**

## 環境

<!-- build-env:begin -->

| 項目 | 内容 |
| --- | --- |
| ホスト | Tart の仮想マシン：macOS 26.6.2、CPU 8、メモリ 16 GB。動かした Mac は Apple M4、メモリ 32 GB、macOS 27.3.1 |
| Kompou | 1.4.3（macOS universal 版） |
| Rust | 1.101.0、cargo-xwin 0.25.0、tauri-cli 2.10.0 |
| そのほか | Go 1.27.5、JDK 25.0.5.1（Temurin）、Deno 2.9.10、Swift 6.3.3 |

<!-- build-env:end -->

## 結果

`scripts/build-in-tart.sh` で、まっさらな仮想マシンの中で `scripts/build-all.sh` を動かした結果です。15 件の全体で 6 分 42 秒かかりました。

**数値の見方**

- 1 回だけ計測した値です。サンプルの生成物も、前のビルドの途中結果もない状態から始めました。
- 仮想マシンの中なので、Mac で直接動かすより時間がかかることがあります。
- ライブラリや Windows SDK のダウンロードは、含まれていません。先に Mac で取得して仮想マシンに渡し、仮想マシンのネットワークを切ってから計測しました。
- 「結果」の成功は、作成できて、備考の検査にも合格したことを示します。
- 所要時間が「-」のものは、まとめて作る工程の中で作ったため、個別の時間がありません。下の「パッケージング以外の工程」に合計があります。

<!-- build-all:begin -->

### パッケージング

| ユースケース | ターゲット | ホスト OS | 結果 | 所要時間（秒） | 成果物のサイズ | 成果物 | 備考 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| windows-release-from-mac | MSI | macOS | 成功 | 0.13 | 704 KB | `greet-1.0.0-x64.msi` | inspect で読めた（1 ファイル） |
| windows-release-from-mac | MSI | macOS | 成功 | 0.12 | 704 KB | `greet-1.1.0-x64.msi` | inspect で読めた（1 ファイル） |
| internal-tools-and-configs | MSI | macOS | 成功 | 0.02 | 28 KB | `it-settings-1.0.0.msi` | inspect で読めた（6 ファイル） |
| internal-tools-and-configs | pkg | macOS | 成功 | 0.02 | 18 KB | `it-settings-1.0.0.pkg` | pkgutil で展開できた（5 ファイル） |
| internal-tools-and-configs | dmg | macOS | 成功 | 0.02 | 25 KB | `it-settings-1.0.0.dmg` | hdiutil の検証に合格 |
| it-admin-mdm-packaging | MSI | macOS | 成功 | 0.13 | 804 KB | `VendorViewer-4.2.0.msi` | inspect で読めた（2 ファイル） |
| it-admin-mdm-packaging | pkg | macOS | 成功 | 0.24 | 1.4 MB | `VendorViewer-4.2.0.pkg` | pkgutil で展開できた（3 ファイル） |
| it-admin-mdm-packaging | dmg | macOS | 成功 | 0.27 | 1.4 MB | `VendorViewer-4.2.0.dmg` | hdiutil の検証に合格 |
| ci-runner-consolidation | MSI | macOS | 成功 | 0.12 | 748 KB | `relay-1.0.0.msi` | inspect で読めた（1 ファイル） |
| ci-runner-consolidation | pkg | macOS | 成功 | 0.23 | 1.4 MB | `relay-1.0.0.pkg` | pkgutil で展開できた（1 ファイル） |
| ci-runner-consolidation | dmg | macOS | 成功 | 0.27 | 1.4 MB | `relay-1.0.0.dmg` | hdiutil の検証に合格 |
| split-build-and-packaging | MSI | macOS | 成功 | 0.03 | 140 KB | `signboard.msi` | inspect で読めた（1 ファイル） |
| split-build-and-packaging | pkg | macOS | 成功 | 0.02 | 27 KB | `signboard.pkg` | pkgutil で展開できた（3 ファイル） |
| split-build-and-packaging | dmg | macOS | 成功 | 0.03 | 36 KB | `signboard.dmg` | hdiutil の検証に合格 |
| saas-agent-distribution | MSI | macOS | 成功 | - | 1.2 MB | `example-agent-1.0.0-acme.msi` | 中の設定が顧客と一致 |
| saas-agent-distribution | pkg | macOS | 成功 | - | 2.2 MB | `example-agent-1.0.0-acme.pkg` | 取り出したエージェントが顧客の設定を読んだ |
| saas-agent-distribution | MSI | macOS | 成功 | - | 1.2 MB | `example-agent-1.0.0-globex.msi` | 中の設定が顧客と一致 |
| saas-agent-distribution | pkg | macOS | 成功 | - | 2.2 MB | `example-agent-1.0.0-globex.pkg` | 取り出したエージェントが顧客の設定を読んだ |
| saas-agent-distribution | MSI | macOS | 成功 | - | 1.2 MB | `example-agent-1.0.0-initech.msi` | 中の設定が顧客と一致 |
| saas-agent-distribution | pkg | macOS | 成功 | - | 2.2 MB | `example-agent-1.0.0-initech.pkg` | 取り出したエージェントが顧客の設定を読んだ |
| tauri-app-release | MSI | macOS | 成功 | 0.60 | 2.5 MB | `memo.msi` | inspect で読めた（1 ファイル） |
| tauri-app-release | pkg | macOS | 成功 | 0.70 | 3.8 MB | `memo.pkg` | pkgutil で展開できた（3 ファイル） |
| tauri-app-release | dmg | macOS | 成功 | 0.82 | 3.8 MB | `memo.dmg` | hdiutil の検証に合格 |
| rust-gui-release | MSI | macOS | 成功 | 0.90 | 2.9 MB | `palette.msi` | inspect で読めた（1 ファイル） |
| rust-gui-release | pkg | macOS | 成功 | 1.33 | 4.5 MB | `palette.pkg` | pkgutil で展開できた（2 ファイル） |
| rust-gui-release | dmg | macOS | 成功 | 1.61 | 4.5 MB | `palette.dmg` | hdiutil の検証に合格 |
| java-app-packaging | MSI | macOS | 成功 | 1.86 | 18.2 MB | `ledger.msi` | inspect で読めた（94 ファイル） |
| java-app-packaging | pkg | macOS | 成功 | 2.44 | 16.8 MB | `ledger.pkg` | pkgutil で展開できた（45 ファイル） |
| java-app-packaging | dmg | macOS | 成功 | 3.25 | 16.7 MB | `ledger.dmg` | hdiutil の検証に合格 |
| js-cli-release | MSI | macOS | 成功 | 4.76 | 31.8 MB | `csvstat.msi` | inspect で読めた（1 ファイル） |
| js-cli-release | pkg | macOS | 成功 | 2.81 | 28.5 MB | `csvstat.pkg` | pkgutil で展開できた（1 ファイル） |
| js-cli-release | dmg | macOS | 成功 | 3.57 | 28.4 MB | `csvstat.dmg` | hdiutil の検証に合格 |
| ai-built-tools | MSI | macOS | 成功 | - | 156 KB | `todo-count-1.0.0.msi` | inspect で読めた（1 ファイル） |
| ai-built-tools | pkg | macOS | 成功 | - | 321 KB | `todo-count-1.0.0.pkg` | pkgutil で展開できた（1 ファイル） |
| ai-built-tools | dmg | macOS | 成功 | - | 332 KB | `todo-count-1.0.0.dmg` | hdiutil の検証に合格 |
| ai-built-tools | MSI | macOS | 成功 | - | 876 KB | `slugify-1.0.0.msi` | inspect で読めた（1 ファイル） |
| ai-built-tools | pkg | macOS | 成功 | - | 1.6 MB | `slugify-1.0.0.pkg` | pkgutil で展開できた（1 ファイル） |
| ai-built-tools | dmg | macOS | 成功 | - | 1.6 MB | `slugify-1.0.0.dmg` | hdiutil の検証に合格 |
| audio-plugin-release | MSI | macOS | 成功 | 0.02 | 24 KB | `example-synth.msi` | inspect で読めた（3 ファイル） |
| audio-plugin-release | pkg | macOS | 成功 | 0.02 | 16 KB | `example-synth.pkg` | pkgutil で展開できた（5 ファイル） |
| audio-plugin-release | dmg | macOS | 成功 | 0.02 | 27 KB | `example-synth.dmg` | hdiutil の検証に合格 |
| msi-inspection | MSI | macOS | 成功 | 0.02 | 24 KB | `incoming-1.0.0.msi` | inspect で読めた（1 ファイル） |
| msi-inspection | MSI | macOS | 成功 | 0.04 | 1.4 MB | `incoming-2.0.0.msi` | inspect で読めた（1 ファイル） |
| installer-migration | MSI | macOS | 成功 | 0.02 | 24 KB | `legacy-3.2.0.msi` | inspect で読めた（2 ファイル） |
| installer-migration | MSI | macOS | 成功 | - | 24 KB | `rebuilt.msi` | 元の MSI と違いなし |
| installer-migration | MSI | macOS | 成功 | 0.02 | 24 KB | `legacy-3.3.0.msi` | inspect で読めた（2 ファイル） |
| game-release | MSI | macOS | 成功 | 0.72 | 4.7 MB | `StarGo-1.0.0.msi` | inspect で読めた（2 ファイル） |
| game-release | pkg | macOS | 成功 | 1.32 | 7.8 MB | `StarGo-1.0.0.pkg` | pkgutil で展開できた（3 ファイル） |
| game-release | dmg | macOS | 成功 | 1.47 | 7.8 MB | `StarGo-1.0.0.dmg` | hdiutil の検証に合格 |
| game-release | MSI | macOS | 成功 | 0.80 | 5.3 MB | `StarTetra-1.0.0.msi` | inspect で読めた（2 ファイル） |
| game-release | pkg | macOS | 成功 | 1.49 | 9.0 MB | `StarTetra-1.0.0.pkg` | pkgutil で展開できた（3 ファイル） |
| game-release | dmg | macOS | 成功 | 1.75 | 8.9 MB | `StarTetra-1.0.0.dmg` | hdiutil の検証に合格 |
| game-release | MSI | macOS | 成功 | 0.61 | 4.8 MB | `StarLua-1.0.0.msi` | inspect で読めた（9 ファイル） |
| game-release | pkg | macOS | 成功 | 1.25 | 9.9 MB | `StarLua-1.0.0.pkg` | pkgutil で展開できた（174 ファイル） |
| game-release | dmg | macOS | 成功 | 1.54 | 9.9 MB | `StarLua-1.0.0.dmg` | hdiutil の検証に合格 |

### ビルドなど、パッケージング以外の工程

| ユースケース | 工程 | ホスト OS | 結果 | 所要時間（秒） |
| --- | --- | --- | --- | ---: |
| windows-release-from-mac | cargo xwin build（x86_64-pc-windows-msvc） | macOS | 成功 | 0.86 |
| it-admin-mdm-packaging | ダミーのアプリを用意 | macOS | 成功 | 6.84 |
| ci-runner-consolidation | go build（Windows、macOS の Intel と Apple シリコン） | macOS | 成功 | 0.30 |
| split-build-and-packaging | Windows 版をビルド（CI では Windows の runner） | macOS | 成功 | 0.16 |
| split-build-and-packaging | macOS 版をビルド（CI では macOS の runner） | macOS | 成功 | 55.54 |
| saas-agent-distribution | エージェントをビルド | macOS | 成功 | 3.69 |
| saas-agent-distribution | 顧客 3 社分の MSI と pkg をまとめて生成 | macOS | 成功 | 0.60 |
| tauri-app-release | Windows 版をビルド（cargo-xwin） | macOS | 成功 | 61.87 |
| tauri-app-release | macOS 版をビルド（ユニバーサル） | macOS | 成功 | 78.26 |
| tauri-app-release | ビルド結果を集める | macOS | 成功 | 0.05 |
| rust-gui-release | Windows 版をビルド（cargo-xwin） | macOS | 成功 | 37.66 |
| rust-gui-release | macOS 版をビルド（Intel と Apple シリコン） | macOS | 成功 | 77.93 |
| rust-gui-release | .app を組み立てる | macOS | 成功 | 0.10 |
| java-app-packaging | javac と jar | macOS | 成功 | 1.23 |
| java-app-packaging | jlink：macOS 用の実行環境 | macOS | 成功 | 3.09 |
| java-app-packaging | jlink：Windows 用の実行環境 | macOS | 成功 | 2.95 |
| js-cli-release | deno compile（Windows x64、macOS Apple シリコン） | macOS | 成功 | 2.38 |
| ai-built-tools | to-installer.sh rust-tool（ビルドから 3 形式の作成まで） | macOS | 成功 | 0.78 |
| ai-built-tools | to-installer.sh go-tool（ビルドから 3 形式の作成まで） | macOS | 成功 | 1.43 |
| audio-plugin-release | ダミーのプラグインを用意 | macOS | 成功 | 0.02 |
| msi-inspection | 2.0.0 を審査（1.0.0 と比較） | macOS | 成功 | 0.03 |
| installer-migration | 変換して作り直し、元と比べる | macOS | 成功 | 0.03 |
| installer-migration | 次の版の定義を作る | macOS | 成功 | 0.01 |
| game-release | StarGo をビルド（go build：Windows、macOS の Intel と Apple シリコン） | macOS | 成功 | 11.39 |
| game-release | StarTetra をビルド（同上。3D と音も、追加の道具なしで入る） | macOS | 成功 | 4.22 |
| game-release | LÖVE の配布物を用意（初回はダウンロード） | macOS | 成功 | 0.03 |
| game-release | StarLua を組み立てる | macOS | 成功 | 0.24 |

<!-- build-all:end -->

## 追加で確かめたこと

特に書いていないものは、2026-12-29 に Kompou 1.4.3 で、仮想マシンを使わずに確かめました。

| 内容 | 結果 |
| --- | --- |
| 顧客 100 社分のエージェント（MSI と pkg、計 200 個）の一括生成 | 4 つ同時で 15.2 秒、1 つずつで 56.3 秒 |
| Kompou とは別の道具（pymsi）で MSI を読む | サンプルの 23 個すべて読めた（あとで加えた StarTetra は含まない） |
| 同じ入力から 2 回作った pkg / dmg の比較（`SOURCE_DATE_EPOCH` を固定） | バイト単位で一致 |
| Apple シリコン版と Intel 版（Rosetta）の Kompou で作った pkg の比較 | バイト単位で一致 |
| WiX で作られた公開中の MSI（GitHub CLI）の変換と作り直し | 成功。違いは、Kompou の文書が動作に影響しないとしている種類だけ |
| 日本語の製品名（2027-01-02 に確認） | MSI は、既定のままでは失敗し（`KOMPOU3001`）、`--culture ja-JP` を付けると成功。pkg / dmg は、既定のまま成功 |
| `kompou init` が作るひな形（2027-01-02 に確認） | 同じ定義から、MSI / pkg / dmg の 3 つとも成功 |
| Kompou 1.2.0 で pkg を作る（2026-12-19 に確認） | `KOMPOU0005` で失敗。pkg / dmg に対応したのは 1.3.0 から |
| GitHub Actions のワークフロー 3 つの構文検査（actionlint） | 指摘なし |

GUI ライブラリを、Mac から Windows 向けにビルドした結果です。Tauri と egui は上の表の計測、Iced と GPUI は 2026-12-19 の結果です。

| ライブラリ | 結果 |
| --- | --- |
| Tauri 2、egui / eframe 0.38 | 成功。MSI まで作成 |
| Iced 0.14 | 成功（ビルドだけ） |
| GPUI 0.3 | デバッグビルドは成功、**リリースビルドは失敗** |

## 失敗の原因と切り分け

| 起きたこと | 原因 | 対応 |
| --- | --- | --- |
| GPUI のリリースビルドが止まる | GPUI 側の制約。シェーダーの変換に、Windows 専用の `fxc.exe` を使う | Windows で変換したファイルを渡す方法がある（未検証） |
| Mac で `--validate` が失敗する（`KOMPOU5003`） | Kompou 側の制約。ICE 検証は Windows の機能を使う | Windows で検証する。[提案 10](./proposals.md#10-macos--linux-でも-ice-に相当する検査をする) |
| ファイアウォールのポート番号が `inspect` に出ない | Kompou 側の制約 | 処理の名前で気づけるところまでを検査。[提案 6](./proposals.md#6-inspect-と-diff-で危険な設定の中身まで表示する) |
| Tauri の Windows 版がリンクで失敗 | サンプル側の問題。`+crt-static` の指定が Tauri の設定とぶつかった | 指定を外した |
| egui の Windows 版が `File exists` で失敗 | 手順の問題。`cargo-xwin` を 2 つ同時に動かした | 1 つずつ動かす。`build-all.sh` は順番に実行する |
| Java の Windows 用の実行環境が作れない | JDK の配布物に jmods が含まれていない | 別に配布されている jmods を使う |
| 最初の計測で、数秒の処理に約 300 秒かかった | 計測の問題。Mac がスリープしていた | スリープ中は進まない時計に変え、スリープを防いで測り直した |

## 公式で確認されていること

Kompou の開発元が、自分たちの CI などで確かめた内容です（2027-01-02 に確認）。**このリポジトリでは、どれも試していません。**

| 内容 | 公式での確認 | 出典 |
| --- | --- | --- |
| Windows で、MSI と pkg の両方を作る | 成功（2027-01-02）。winget で入れた公開版 1.4.3 で、`kompou init` のひな形から作成 | [CI の実行記録](https://github.com/cocotone/kompou/actions/runs/53273770515) |
| Linux（x64、Arm64）で、MSI と pkg の両方を作る | 成功（2027-01-02）。Homebrew で入れた公開版 1.4.3 で、同じひな形から作成 | 同上 |
| どの OS で作っても、同じ pkg / dmg になる | Windows、macOS、Linux で作ったものを比べる試験があり、2026-12-20 に合格 | [公式の文書](https://github.com/cocotone/kompou/blob/v1.4.3/docs/macos.md#what-has-passed) |
| Windows と Linux から、Mac 用の署名と公証をする | 2026-12-20 に成功。rcodesign で署名し、Apple の公証を受けたものを Mac に入れ、Gatekeeper（macOS の安全確認）に通った | 同上 |

CI の実行記録で確かめられるのは、小さなひな形での作成までです。大きなアプリや、このリポジトリのサンプルで同じ結果になるかは、別に確かめる必要があります。

## 未検証の項目

| 項目 | 必要なもの | 手順 |
| --- | --- | --- |
| Windows でのインストール、アップグレード、アンインストール、ICE 検証 | Windows の検証機か VM。付属の `extras/sandbox-e2e` も使える | [実機での確認](./setup.md#実機での確認) |
| macOS での pkg のインストールとアンインストール | 検証用の Mac か VM。付属の `extras/tart-e2e` も使える | 同上 |
| このリポジトリのサンプルを、Windows、Linux で作ること（特に「Windows で pkg を作る」） | 各 OS と、その OS 用の Kompou 1.4.3 | 各 `example/README.md` |
| GitHub Actions での実行 | GitHub のリポジトリ | [ci-runner-consolidation](../ci-runner-consolidation/example/) |
| 本物の証明書での署名と、Apple の公証 | コード署名証明書、Developer ID、jsign、rcodesign | [split-build-and-packaging](../split-build-and-packaging/example/) |
| Intune、Jamf Pro、Configuration Manager での配布 | 各 MDM のテスト環境 | [it-admin-mdm-packaging](../it-admin-mdm-packaging/example/) |
| Windows と Intel の Mac でのゲームの起動、Godot などほかのゲームエンジン | 各 OS の端末、各エンジン | [game-release](../game-release/example/) |
| 本物のオーディオプラグイン、顧客の環境でのエージェントの動作 | 実際の製品 | 各 `example/README.md` |

## 表を更新するには

```sh
scripts/build-in-tart.sh
```

仮想マシンの中で全部をビルドし、**すべて成功したときだけ**、計測日、環境、全体の時間、結果の表と、HTML を更新します。使い方は[準備の手順](./setup.md#仮想マシンの中でビルドする)にあります。「追加で確かめたこと」などの文章は変わらないので、必要なら手で直してください。

仮想マシンを使わずに、この Mac で測るときは次のようにします。更新されるのは「結果」の表だけで、スキップしたものもそのまま載ります。計測日や環境は手で直し、`node scripts/docs/build.mjs` で HTML を作り直してください。

```sh
caffeinate -s scripts/build-all.sh --update-report
```
