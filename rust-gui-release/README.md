# 純 Rust の GUI アプリを両 OS に配る

> Rust だけで作ったデスクトップアプリに、Windows と Mac のインストーラを付けてリリースできる。

## 対象

- **誰が**：egui や Iced など、Rust だけでデスクトップアプリを作っている開発者
- **どんな状況で**：アプリはできているが、利用者に渡すインストーラがない

## 課題

Tauri には、インストーラを作る機能が付いています。Tauri を使わずに Rust だけで作る場合は、OS ごとに別の道具を自分で組み合わせる必要があります。Windows の MSI を作るには、多くの場合 Windows も必要です。

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | Mac と Windows の両方 |
| 金額 | TODO（要確認）：Windows 機か VM の費用、CI の利用料 |
| 工数 | TODO（要確認）：OS ごとのインストーラの設定を作り、保守する時間 |

## kompou での方法

1 つの定義に、アプリの名前、版、置き場所を書きます。Mac 1 台で、Windows 用の MSI と Mac 用の pkg / dmg がそろいます。

## 効果

| 項目 | 従来 | kompou 導入後 |
| --- | --- | --- |
| 必要な環境 | Mac + Windows 環境 | Mac だけ |
| インストーラの設定 | OS ごとに別の道具 | 1 つの定義 |
| 金額 | 上の表の TODO を調べて記入 | TODO（要確認）：kompou の費用 |
| 工数 | 上の表の TODO を調べて記入 | TODO（要確認）：試作で測る |

## 技術的な検証

egui のサンプルを、Mac だけで MSI / pkg / dmg にできました。ライブラリによって結果が違います。

| ライブラリ | Mac だけで Windows 版を作れるか |
| --- | --- |
| egui、Iced | 作れる |
| GPUI | 配布用のビルドは作れない。Windows での作業が一部必要 |

Windows の実機での起動は未検証です。

- サンプルと手順：[example/](./example/)
- 所要時間とサイズ：[ビルド検証の記録](../docs/build-report.md)

Mac 用（pkg / dmg）の作成は、公開前の kompou 1.3.0 の試験的な機能です。

## 関連資料

- 営業資料の元データ：[sales/one-pager.md](./sales/one-pager.md)
