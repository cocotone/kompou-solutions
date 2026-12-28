# ビルド検証の記録

計測日：2026-12-19

## 結論

- 15 件のサンプルは、この Mac ですべてビルドできました。失敗とスキップは 0 件です。
- `game-release` だけは後から追加し、2026-12-29 に kompou 1.4.3 で計測しました。ほかの 14 件は、1.4.3 では測り直していません。
- インストーラ 1 つの作成は、最も長いもので約 4 秒でした。多くは 1 秒かかっていません。
- 確かめたのは「作れること」と「中身が想定どおりであること」です。**Windows と Mac の実機へのインストールは、1 件も行っていません。**

## 環境

| 項目 | 内容 |
| --- | --- |
| ホスト | macOS 27.3、Apple M4、メモリ 32 GB |
| kompou | 1.3.0（macOS universal 版。公開前の配布物） |
| Rust | 1.100.1、cargo-xwin 0.25.0、tauri-cli 2.10.0 |
| そのほか | Go 1.27.5、JDK 25.0.5.1（Temurin）、Deno 2.9.9、Swift 6.4.4 |

## 結果

`scripts/build-all` の出力です。`game-release` を除く 14 件は、全体で 3 分 6 秒かかりました。

**数値の見方**

- 1 回だけ計測した値です。サンプルの生成物を消してから始めました。
- ライブラリや Windows SDK のダウンロードは、含まれていません。Go は、前のビルドの結果を一部使い回しています。
- 「結果」の成功は、作成できて、備考の検査にも合格したことを示します。
- 所要時間が「-」のものは、まとめて作る工程の中で作ったため、個別の時間がありません。下の「パッケージング以外の工程」に合計があります。

<!-- build-all:begin -->

### パッケージング

| ユースケース | ターゲット | ホスト OS | 結果 | 所要時間（秒） | 成果物のサイズ | 成果物 | 備考 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| windows-release-from-mac | MSI | macOS | 成功 | 0.13 | 708 KB | `greet-1.0.0-x64.msi` | inspect で読めた（1 ファイル） |
| windows-release-from-mac | MSI | macOS | 成功 | 0.12 | 708 KB | `greet-1.1.0-x64.msi` | inspect で読めた（1 ファイル） |
| internal-tools-and-configs | MSI | macOS | 成功 | 0.02 | 28 KB | `it-settings-1.0.0.msi` | inspect で読めた（6 ファイル） |
| internal-tools-and-configs | pkg | macOS | 成功 | 0.02 | 15 KB | `it-settings-1.0.0.pkg` | pkgutil で展開できた（5 ファイル） |
| internal-tools-and-configs | dmg | macOS | 成功 | 0.02 | 18 KB | `it-settings-1.0.0.dmg` | hdiutil の検証に合格 |
| it-admin-mdm-packaging | MSI | macOS | 成功 | 0.12 | 804 KB | `VendorViewer-4.2.0.msi` | inspect で読めた（2 ファイル） |
| it-admin-mdm-packaging | pkg | macOS | 成功 | 0.22 | 1.4 MB | `VendorViewer-4.2.0.pkg` | pkgutil で展開できた（3 ファイル） |
| it-admin-mdm-packaging | dmg | macOS | 成功 | 0.25 | 1.4 MB | `VendorViewer-4.2.0.dmg` | hdiutil の検証に合格 |
| ci-runner-consolidation | MSI | macOS | 成功 | 0.11 | 748 KB | `relay-1.0.0.msi` | inspect で読めた（1 ファイル） |
| ci-runner-consolidation | pkg | macOS | 成功 | 0.21 | 1.4 MB | `relay-1.0.0.pkg` | pkgutil で展開できた（1 ファイル） |
| ci-runner-consolidation | dmg | macOS | 成功 | 0.25 | 1.4 MB | `relay-1.0.0.dmg` | hdiutil の検証に合格 |
| split-build-and-packaging | MSI | macOS | 成功 | 0.04 | 140 KB | `signboard.msi` | inspect で読めた（1 ファイル） |
| split-build-and-packaging | pkg | macOS | 成功 | 0.02 | 26 KB | `signboard.pkg` | pkgutil で展開できた（3 ファイル） |
| split-build-and-packaging | dmg | macOS | 成功 | 0.03 | 29 KB | `signboard.dmg` | hdiutil の検証に合格 |
| saas-agent-distribution | MSI | macOS | 成功 | - | 1.2 MB | `example-agent-1.0.0-acme.msi` | 中の設定が顧客と一致 |
| saas-agent-distribution | pkg | macOS | 成功 | - | 2.2 MB | `example-agent-1.0.0-acme.pkg` | 取り出したエージェントが顧客の設定を読んだ |
| saas-agent-distribution | MSI | macOS | 成功 | - | 1.2 MB | `example-agent-1.0.0-globex.msi` | 中の設定が顧客と一致 |
| saas-agent-distribution | pkg | macOS | 成功 | - | 2.2 MB | `example-agent-1.0.0-globex.pkg` | 取り出したエージェントが顧客の設定を読んだ |
| saas-agent-distribution | MSI | macOS | 成功 | - | 1.2 MB | `example-agent-1.0.0-initech.msi` | 中の設定が顧客と一致 |
| saas-agent-distribution | pkg | macOS | 成功 | - | 2.2 MB | `example-agent-1.0.0-initech.pkg` | 取り出したエージェントが顧客の設定を読んだ |
| tauri-app-release | MSI | macOS | 成功 | 0.40 | 2.5 MB | `memo.msi` | inspect で読めた（1 ファイル） |
| tauri-app-release | pkg | macOS | 成功 | 0.52 | 3.9 MB | `memo.pkg` | pkgutil で展開できた（3 ファイル） |
| tauri-app-release | dmg | macOS | 成功 | 0.62 | 3.9 MB | `memo.dmg` | hdiutil の検証に合格 |
| rust-gui-release | MSI | macOS | 成功 | 0.38 | 2.9 MB | `palette.msi` | inspect で読めた（1 ファイル） |
| rust-gui-release | pkg | macOS | 成功 | 0.52 | 4.6 MB | `palette.pkg` | pkgutil で展開できた（2 ファイル） |
| rust-gui-release | dmg | macOS | 成功 | 0.64 | 4.6 MB | `palette.dmg` | hdiutil の検証に合格 |
| java-app-packaging | MSI | macOS | 成功 | 0.83 | 18.2 MB | `ledger.msi` | inspect で読めた（94 ファイル） |
| java-app-packaging | pkg | macOS | 成功 | 1.14 | 16.8 MB | `ledger.pkg` | pkgutil で展開できた（45 ファイル） |
| java-app-packaging | dmg | macOS | 成功 | 1.57 | 16.7 MB | `ledger.dmg` | hdiutil の検証に合格 |
| js-cli-release | MSI | macOS | 成功 | 4.17 | 31.8 MB | `csvstat.msi` | inspect で読めた（1 ファイル） |
| js-cli-release | pkg | macOS | 成功 | 2.74 | 28.5 MB | `csvstat.pkg` | pkgutil で展開できた（1 ファイル） |
| js-cli-release | dmg | macOS | 成功 | 3.47 | 28.4 MB | `csvstat.dmg` | hdiutil の検証に合格 |
| ai-built-tools | MSI | macOS | 成功 | - | 156 KB | `todo-count-1.0.0.msi` | inspect で読めた（1 ファイル） |
| ai-built-tools | pkg | macOS | 成功 | - | 319 KB | `todo-count-1.0.0.pkg` | pkgutil で展開できた（1 ファイル） |
| ai-built-tools | dmg | macOS | 成功 | - | 324 KB | `todo-count-1.0.0.dmg` | hdiutil の検証に合格 |
| ai-built-tools | MSI | macOS | 成功 | - | 876 KB | `slugify-1.0.0.msi` | inspect で読めた（1 ファイル） |
| ai-built-tools | pkg | macOS | 成功 | - | 1.6 MB | `slugify-1.0.0.pkg` | pkgutil で展開できた（1 ファイル） |
| ai-built-tools | dmg | macOS | 成功 | - | 1.6 MB | `slugify-1.0.0.dmg` | hdiutil の検証に合格 |
| audio-plugin-release | MSI | macOS | 成功 | 0.02 | 24 KB | `example-synth.msi` | inspect で読めた（3 ファイル） |
| audio-plugin-release | pkg | macOS | 成功 | 0.02 | 12 KB | `example-synth.pkg` | pkgutil で展開できた（5 ファイル） |
| audio-plugin-release | dmg | macOS | 成功 | 0.02 | 17 KB | `example-synth.dmg` | hdiutil の検証に合格 |
| msi-inspection | MSI | macOS | 成功 | 0.02 | 24 KB | `incoming-1.0.0.msi` | inspect で読めた（1 ファイル） |
| msi-inspection | MSI | macOS | 成功 | 0.03 | 1.3 MB | `incoming-2.0.0.msi` | inspect で読めた（1 ファイル） |
| installer-migration | MSI | macOS | 成功 | 0.02 | 24 KB | `legacy-3.2.0.msi` | inspect で読めた（2 ファイル） |
| installer-migration | MSI | macOS | 成功 | - | 24 KB | `rebuilt.msi` | 元の MSI と違いなし |
| installer-migration | MSI | macOS | 成功 | 0.02 | 24 KB | `legacy-3.3.0.msi` | inspect で読めた（2 ファイル） |
| game-release | MSI | macOS | 成功 | 0.66 | 4.7 MB | `StarGo-1.0.0.msi` | inspect で読めた（2 ファイル） |
| game-release | pkg | macOS | 成功 | 1.15 | 7.8 MB | `StarGo-1.0.0.pkg` | pkgutil で展開できた（3 ファイル） |
| game-release | dmg | macOS | 成功 | 1.35 | 7.8 MB | `StarGo-1.0.0.dmg` | hdiutil の検証に合格 |
| game-release | MSI | macOS | 成功 | 0.56 | 4.8 MB | `StarLua-1.0.0.msi` | inspect で読めた（9 ファイル） |
| game-release | pkg | macOS | 成功 | 1.12 | 9.9 MB | `StarLua-1.0.0.pkg` | pkgutil で展開できた（174 ファイル） |
| game-release | dmg | macOS | 成功 | 1.37 | 9.9 MB | `StarLua-1.0.0.dmg` | hdiutil の検証に合格 |

### ビルドなど、パッケージング以外の工程

| ユースケース | 工程 | ホスト OS | 結果 | 所要時間（秒） |
| --- | --- | --- | --- | ---: |
| windows-release-from-mac | cargo xwin build（x86_64-pc-windows-msvc） | macOS | 成功 | 0.50 |
| it-admin-mdm-packaging | ダミーのアプリを用意 | macOS | 成功 | 0.45 |
| ci-runner-consolidation | go build（Windows、macOS の Intel と Apple シリコン） | macOS | 成功 | 0.35 |
| split-build-and-packaging | Windows 版をビルド（CI では Windows の runner） | macOS | 成功 | 0.26 |
| split-build-and-packaging | macOS 版をビルド（CI では macOS の runner） | macOS | 成功 | 1.13 |
| saas-agent-distribution | エージェントをビルド | macOS | 成功 | 0.68 |
| saas-agent-distribution | 顧客 3 社分の MSI と pkg をまとめて生成 | macOS | 成功 | 0.59 |
| tauri-app-release | Windows 版をビルド（cargo-xwin） | macOS | 成功 | 39.42 |
| tauri-app-release | macOS 版をビルド（ユニバーサル） | macOS | 成功 | 44.45 |
| tauri-app-release | ビルド結果を集める | macOS | 成功 | 0.03 |
| rust-gui-release | Windows 版をビルド（cargo-xwin） | macOS | 成功 | 22.42 |
| rust-gui-release | macOS 版をビルド（Intel と Apple シリコン） | macOS | 成功 | 40.69 |
| rust-gui-release | .app を組み立てる | macOS | 成功 | 0.06 |
| java-app-packaging | javac と jar | macOS | 成功 | 0.40 |
| java-app-packaging | jlink：macOS 用の実行環境 | macOS | 成功 | 1.22 |
| java-app-packaging | jlink：Windows 用の実行環境 | macOS | 成功 | 1.26 |
| js-cli-release | deno compile（Windows x64、macOS Apple シリコン） | macOS | 成功 | 0.85 |
| ai-built-tools | to-installer.sh rust-tool（ビルドから 3 形式の作成まで） | macOS | 成功 | 1.02 |
| ai-built-tools | to-installer.sh go-tool（ビルドから 3 形式の作成まで） | macOS | 成功 | 1.43 |
| audio-plugin-release | ダミーのプラグインを用意 | macOS | 成功 | 0.03 |
| msi-inspection | 2.0.0 を審査（1.0.0 と比較） | macOS | 成功 | 0.02 |
| installer-migration | 変換して作り直し、元と比べる | macOS | 成功 | 0.03 |
| installer-migration | 次の版の定義を作る | macOS | 成功 | 0.01 |
| game-release | StarGo をビルド（go build：Windows、macOS の Intel と Apple シリコン） | macOS | 成功 | 0.78 |
| game-release | LÖVE の配布物を用意（初回はダウンロード） | macOS | 成功 | 0.02 |
| game-release | StarLua を組み立てる | macOS | 成功 | 0.26 |

<!-- build-all:end -->

## 追加で確かめたこと

| 内容 | 結果 |
| --- | --- |
| 顧客 100 社分のエージェント（MSI と pkg、計 200 個）の一括生成 | 4 つ同時で 14.4 秒、1 つずつで 54.7 秒 |
| kompou とは別の道具（pymsi）で MSI を読む | 21 個すべて読めた |
| 同じ入力から 2 回作った pkg / dmg の比較（`SOURCE_DATE_EPOCH` を固定） | バイト単位で一致 |
| Apple シリコン版と Intel 版（Rosetta）の kompou で作った pkg の比較 | バイト単位で一致 |
| WiX で作られた公開中の MSI（GitHub CLI）の変換と作り直し | 成功。違いは、kompou の文書が動作に影響しないとしている種類だけ |
| 日本語の製品名 | 既定のままでは失敗し、`--culture ja-JP` を付けるか、エラーの案内どおりに文字コードと言語を指定すると成功 |
| kompou 1.2.0 で pkg を作る | `KOMPOU0005` で失敗（未対応のため） |
| GitHub Actions のワークフロー 3 つの構文検査（actionlint） | 指摘なし |

GUI ライブラリを、Mac から Windows 向けにビルドした結果です。

| ライブラリ | 結果 |
| --- | --- |
| Tauri 2、egui / eframe 0.38 | 成功。MSI まで作成 |
| Iced 0.14 | 成功（ビルドだけ） |
| GPUI 0.3 | デバッグビルドは成功、**リリースビルドは失敗** |

## 失敗の原因と切り分け

| 起きたこと | 原因 | 対応 |
| --- | --- | --- |
| GPUI のリリースビルドが止まる | GPUI 側の制約。シェーダーの変換に、Windows 専用の `fxc.exe` を使う | Windows で変換したファイルを渡す方法がある（未検証） |
| Mac で `--validate` が失敗する（`KOMPOU5003`） | kompou 側の制約。ICE 検証は Windows の機能を使う | Windows で検証する。[提案 10](./proposals.md#10-macos--linux-でも-ice-に相当する検査をする) |
| ファイアウォールのポート番号が `inspect` に出ない | kompou 側の制約 | 処理の名前で気づけるところまでを検査。[提案 6](./proposals.md#6-inspect-と-diff-で危険な設定の中身まで表示する) |
| Tauri の Windows 版がリンクで失敗 | サンプル側の問題。`+crt-static` の指定が Tauri の設定とぶつかった | 指定を外した |
| egui の Windows 版が `File exists` で失敗 | 手順の問題。`cargo-xwin` を 2 つ同時に動かした | 1 つずつ動かす。`build-all` は順番に実行する |
| Java の Windows 用の実行環境が作れない | JDK の配布物に jmods が含まれていない | 別に配布されている jmods を使う |
| 最初の計測で、数秒の処理に約 300 秒かかった | 計測の問題。Mac がスリープしていた | スリープ中は進まない時計に変え、スリープを防いで測り直した |

## 未検証の項目

| 項目 | 必要なもの | 手順 |
| --- | --- | --- |
| Windows でのインストール、アップグレード、アンインストール、ICE 検証 | Windows の検証機か VM | [実機での確認](./setup.md#実機での確認) |
| macOS での pkg のインストールとアンインストール | 検証用の Mac か VM | 同上 |
| Windows、Linux 上での作成（特に「Windows で pkg を作る」） | 各 OS と、その OS 用の kompou 1.3.0 | 各 `example/README.md` |
| GitHub Actions での実行 | kompou 1.3.0 の公開、GitHub のリポジトリ | [ci-runner-consolidation](../ci-runner-consolidation/example/) |
| 本物の証明書での署名と、Apple の公証 | コード署名証明書、Developer ID、jsign、rcodesign | [split-build-and-packaging](../split-build-and-packaging/example/) |
| Intune、Jamf Pro、Configuration Manager での配布 | 各 MDM のテスト環境 | [it-admin-mdm-packaging](../it-admin-mdm-packaging/example/) |
| Windows と Intel の Mac でのゲームの起動、Godot などほかのゲームエンジン | 各 OS の端末、各エンジン | [game-release](../game-release/example/) |
| 本物のオーディオプラグイン、顧客の環境でのエージェントの動作 | 実際の製品 | 各 `example/README.md` |

## 表を更新するには

```sh
caffeinate -s scripts/build-all --update-report
```

更新されるのは「結果」の表だけです。環境や結論は手で直してください。そのあと `node scripts/docs/build.mjs` で、この文書の HTML と各ページの「作成の記録」を作り直します。
