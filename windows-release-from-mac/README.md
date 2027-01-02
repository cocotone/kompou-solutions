# Mac 中心のチームが Windows 版を出す

> Windows 機も VM もなしで、MSI 付きの Windows 版を作れる。

## 対象

- **誰が**：個人開発者、小規模チーム
- **どんな状況で**：Mac で開発していて、Rust や Go などで Windows 向けのプログラムはすでに作れている

![図：誰が作り、誰が助かるか。特に恩恵が大きいのは、開発者、リリースの担当者。](./images/who.svg)

## 課題

Rust や Go なら、Windows 向けのプログラムを Mac で作れます。しかし、Windows の正式なインストーラー（MSI）を作る定番の道具（WiX や `cargo-wix`）は Windows 用です。インストーラーを作る工程だけが Windows に縛られています。

Mac で MSI を作れる道具はほかにもあります（msitools の `wixl`）。ただし、機能は WiX より限られます。

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | Windows 機、VM、または CI の Windows 環境 |
| 金額 | TODO（要確認）：Windows のライセンスと VM ソフトの費用。CI を使う場合は月間の利用分数 × $0.010 / 分 |
| 工数 | TODO（要確認）：Windows 環境の準備、更新、1 回のリリースの作業にかかる時間 |

## Kompou での方法

Mac でプログラムをビルドし、そのまま Mac で MSI にします。Rust なら `cargo-xwin` と組み合わせて、ビルドから MSI 作成まで Mac だけで完結します。前の版から正しく更新できるかも、作るときに検査します。

- **作る PC**：Mac 1 台
- **いらなくなるもの**：Windows 機や VM、CI の Windows 環境（配る前の動作確認には使います）

![図：Windows 版を出すときの、これまでとこれから。これまでは、インストーラーを作る工程だけが、Windows に縛られている。Kompou を使うと、ビルドから MSI の作成まで、Mac だけで終わる。](./images/before-after.svg)

![図：コードを直してから公開するまで。開発者が「コードを直す」 → Mac 1 台が「Windows 用にビルド」 → Mac 1 台が「MSI を作る」 → Mac 1 台が「前の版と比べる」 → 検証用の Windowsが「動作を確かめる」 → 開発者が「署名して公開する」](./images/workflow.svg)

## 効果

| 項目 | 従来 | Kompou 導入後 |
| --- | --- | --- |
| 必要な環境 | Mac + Windows 環境 | Mac だけ |
| 金額 | 上の表の TODO を調べて記入 | Kompou は無料（MIT ライセンス）。TODO（要確認）：導入の作業にかかる費用 |
| 工数 | 上の表の TODO を調べて記入 | TODO（要確認）：お客様のプロジェクトで試して測る |

**動作確認には Windows が必要です。** 毎回のリリース作業から Windows をなくせますが、出す前に一度は実際の Windows で確かめてください。

## 技術的な検証

Rust のサンプルを、Mac だけで MSI にできました。MSI の作成は 1 秒かかりませんでした。Windows の実機でのインストール、更新、アンインストールは未検証です。

- サンプルと手順：[example/](./example/)
- 所要時間とサイズ：[ビルド検証の記録](../docs/build-report.md)

配るときは、MSI への署名が別に必要です。署名がないと、利用者の PC に警告が出ます。

## 関連資料

- 逆向きの例（Windows だけで Mac 用を作る）：[MDM で配布するパッケージを作る](../it-admin-mdm-packaging/)
- 営業資料：[Mac だけで、Windows 版をインストーラー付きでリリース](./sales/one-pager.md)
- Tauri のアプリの場合：[Tauri アプリを Mac だけで MSI 付きリリース](../tauri-app-release/)
