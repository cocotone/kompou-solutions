# CI の runner をまとめる

> インストーラを作るためだけの macOS・Windows の runner を減らす。

## 対象

- **誰が**：開発チーム
- **どんな状況で**：GitHub Actions などの CI で、Windows 版と macOS 版のインストーラを作ってリリースしている

## 課題

バイナリはクロスコンパイルなどで 1 つの OS で用意できても、MSI は Windows、pkg は macOS の runner でしか作れません。macOS の runner は料金が高く、台数も限られています。

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | OS ごとの runner（Windows、macOS） |
| 金額 | TODO（runner の月額。macOS は Linux の約 10 倍：要確認） |
| 工数 | TODO（OS ごとのワークフローの保守） |

## kompou での方法

パッケージングの工程を 1 種類の runner にまとめ、MSI と pkg を両方そこで作ります。ワークフローも 1 つで済みます。

## 効果

| 項目 | 従来 | kompou 導入後 |
| --- | --- | --- |
| 必要な環境 | OS ごとの runner | 1 種類の runner |
| 金額 | TODO | TODO |
| 工数 | TODO | TODO |

## 技術的な検証

- サンプルと手順：[example/](./example/)

## 関連資料

- 営業資料の元データ：[sales/one-pager.md](./sales/one-pager.md)
