# Tauri アプリを Mac だけで MSI 付きリリース

> Tauri で作ったデスクトップアプリの Windows 版を、企業で配りやすい MSI 形式で、Mac だけで用意できる。

## 対象

- **誰が**：Tauri でデスクトップアプリを作っている個人・小規模チーム
- **どんな状況で**：Mac で開発していて、企業のお客様から MSI での提供を求められている

![図：誰が作り、誰が助かるか。特に恩恵が大きいのは、開発者、営業の担当者。](./images/who.svg)

## 課題

Tauri は Mac からでも、setup.exe 形式のインストーラーなら作れます。しかし、企業の一括配布でよく使われる MSI は、Windows でしか作れません。

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | Mac に加えて、Windows 機、VM、または CI の Windows 環境 |
| 金額 | TODO（要確認）：Windows 機か VM の費用、CI の月間の利用分数 |
| 工数 | TODO（要確認）：1 回のリリースで Windows 側の作業にかかる時間 |

## Kompou での方法

アプリのビルドは Tauri に任せ、インストーラーを作る部分だけを Kompou に置き換えます。Mac 1 台で、Windows 用の MSI と Mac 用の pkg / dmg がそろいます。

- **作る PC**：Mac 1 台
- **いらなくなるもの**：MSI を作るための Windows 機や VM、CI の Windows 環境（配る前の動作確認には使います）

![図：企業向けの Windows 版の、これまでとこれから。これまでは、MSI のためだけに、Windows の環境が必要になる。Kompou を使うと、アプリの作り方は変えずに、最後の工程だけを置き換える。](./images/before-after.svg)

![図：アプリを直してから企業に届くまで。開発者が「アプリを直す」 → Mac 1 台が「Windows 版を作る」 → Mac 1 台が「Mac 版を作る」 → Mac 1 台が「インストーラーを作る」 → 検証用の Windowsが「動作を確かめる」 → 開発者が「署名して渡す」](./images/workflow.svg)

## 効果

| 項目 | 従来 | Kompou 導入後 |
| --- | --- | --- |
| 必要な環境 | Mac + Windows 環境 | Mac だけ |
| 作れる Windows 版の形式（Mac だけの場合） | setup.exe | setup.exe と MSI |
| 金額 | 上の表の TODO を調べて記入 | Kompou は無料（MIT ライセンス）。TODO（要確認）：導入の作業にかかる費用 |
| 工数 | 上の表の TODO を調べて記入 | TODO（要確認）：試作で測る |

setup.exe で足りているなら、Kompou を使わずに Tauri の機能だけで済みます。MSI が必要な場合に効果があります。

![図：Mac だけで作れる形式](./images/formats.svg)

## 技術的な検証

サンプルのアプリを、Mac だけで MSI / pkg / dmg にできました。Windows の実機での起動は未検証です。また、Mac から Windows 版を作る方法は、Tauri が「最後の手段」としているものです。お客様のアプリで試してから決めてください。

- サンプルと手順：[example/](./example/)
- 所要時間とサイズ：[ビルド検証の記録](../docs/build-report.md)

作った pkg / dmg の動作対象は、macOS 13 以降です（Kompou 1.4.3 の文書による）。

## 関連資料

- 営業資料：[Tauri アプリの Windows 版を、Mac だけで企業向けの形式に](./sales/one-pager.md)
