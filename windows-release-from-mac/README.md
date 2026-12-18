# Mac 中心のチームが Windows 版を出す

> Windows 機も VM もなしで、MSI 付きの Windows 版をリリースできる。

## 対象

- **誰が**：個人開発者、小規模チーム
- **どんな状況で**：Mac で開発していて、Rust や Go などで Windows 向けのバイナリはすでに作れている

## 課題

Rust（`cargo-xwin`）や Go なら、Mac から Windows 向けのバイナリを作れます。しかし MSI を作るツール（WiX や `cargo-wix`）は Windows でしか動かないため、インストーラを作る工程だけが Windows に縛られています。

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | Windows 機、VM、または CI の Windows runner |
| 金額 | TODO（Windows のライセンス、VM、runner 代） |
| 工数 | TODO（Windows 環境の用意と保守） |

## kompou での方法

Mac でバイナリをビルドし、そのまま Mac で MSI にします。Rust なら `cargo-xwin` と組み合わせて、ビルドから MSI 作成まで Mac だけで完結します。

## 効果

| 項目 | 従来 | kompou 導入後 |
| --- | --- | --- |
| 必要な環境 | Mac + Windows 環境 | Mac だけ |
| 金額 | TODO | TODO |
| 工数 | TODO | TODO |

## 技術的な検証

- サンプルと手順：[example/](./example/)

## 関連資料

- 営業資料の元データ：[sales/one-pager.md](./sales/one-pager.md)
