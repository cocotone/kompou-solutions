# Tauri アプリを Mac だけで MSI 付きリリース

> Tauri で作ったデスクトップアプリの Windows 版を、企業で配りやすい MSI 形式で、Mac だけで用意できる。

## 対象

- **誰が**：Tauri でデスクトップアプリを作っている個人・小規模チーム
- **どんな状況で**：Mac で開発していて、企業のお客様から MSI での提供を求められている

## 課題

Tauri は Mac からでも、setup.exe 形式のインストーラなら作れます。しかし、企業の一括配布でよく使われる MSI は、Windows でしか作れません。

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | Mac に加えて、Windows 機、VM、または CI の Windows 環境 |
| 金額 | TODO（要確認）：Windows 機か VM の費用、CI の月間の利用分数 |
| 工数 | TODO（要確認）：1 回のリリースで Windows 側の作業にかかる時間 |

## kompou での方法

アプリのビルドは Tauri に任せ、インストーラを作る部分だけを kompou に置き換えます。Mac 1 台で、Windows 用の MSI と Mac 用の pkg / dmg がそろいます。

## 効果

| 項目 | 従来 | kompou 導入後 |
| --- | --- | --- |
| 必要な環境 | Mac + Windows 環境 | Mac だけ |
| 作れる Windows 版の形式（Mac だけの場合） | setup.exe | setup.exe と MSI |
| 金額 | 上の表の TODO を調べて記入 | TODO（要確認）：kompou の費用 |
| 工数 | 上の表の TODO を調べて記入 | TODO（要確認）：試作で測る |

setup.exe で足りているなら、kompou を使わずに Tauri の機能だけで済みます。MSI が必要な場合に効果があります。

## 技術的な検証

サンプルのアプリを、Mac だけで MSI / pkg / dmg にできました。Windows の実機での起動は未検証です。また、Mac から Windows 版を作る方法は、Tauri が「最後の手段」としているものです。お客様のアプリで試してから決めてください。

- サンプルと手順：[example/](./example/)
- 所要時間とサイズ：[ビルド検証の記録](../docs/build-report.md)

Mac 用（pkg / dmg）の作成は、公開前の kompou 1.3.0 の試験的な機能です。

## 関連資料

- 営業資料の元データ：[sales/one-pager.md](./sales/one-pager.md)
