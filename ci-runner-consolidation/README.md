# CI の runner をまとめる

> インストーラーを作るためだけの macOS・Windows の runner を減らす。

CI は、プログラムのビルドやテストを自動で行う仕組みです。runner は、その作業を行うコンピューターで、使った時間に応じて料金がかかります。

## 対象

- **誰が**：開発チーム
- **どんな状況で**：GitHub Actions などの CI で、Windows 版と macOS 版のインストーラーを作ってリリースしている

![図：誰が作り、誰が助かるか。特に恩恵が大きいのは、開発チーム、CI の管理者。](./images/who.svg)

## 課題

プログラムは 1 つの OS で用意できても、多くの道具では、MSI は Windows、pkg は macOS の runner で作ります。macOS の runner は、1 分あたりの料金が Linux の約 10 倍です。

| runner（標準の構成） | 1 分あたり | Linux との比 |
| --- | ---: | ---: |
| Linux | $0.006 | 1 倍 |
| Windows | $0.010 | 約 1.7 倍 |
| macOS | $0.062 | 約 10.3 倍 |

出典：[GitHub の公式の料金表](https://docs.github.com/en/billing/reference/actions-runner-pricing)（2026-12-19 に確認）

![図：1 分あたりの料金（GitHub Actions の標準の環境）](./images/cost.svg)

## 従来の方法とコスト

| 項目 | 従来 |
| --- | --- |
| 必要な環境 | OS ごとの runner（Windows、macOS） |
| 金額 | TODO（要確認）：インストーラー作成だけに使っているジョブの月間の分数 × 上の単価。無料枠の範囲内かも確認する |
| 工数 | TODO（要確認）：OS ごとのワークフローの修正にかかる時間 |

## Kompou での方法

インストーラーの作成を 1 種類の runner にまとめ、MSI と pkg を両方そこで作ります。最も安い Linux を使えます。

- **作る PC**：Linux の runner 1 種類
- **いらなくなるもの**：インストーラーを作るためだけの、Windows と macOS の runner（プログラムのビルドに使う分は残ります）

![図：リリースの、これまでとこれから。これまでは、インストーラーを作るためだけに、OS ごとの環境を動かしている。Kompou を使うと、1 つのジョブで、両 OS のインストーラーがそろう。](./images/before-after.svg)

![図：タグを打ってから公開するまで。開発者が「タグを打つ」 → Linux の CI 1 台が「プログラムを作る」 → Linux の CI 1 台が「インストーラーを作る」 → 検証用の Windows / Macが「実機で確かめる」 → 開発者が「署名して公開する」](./images/workflow.svg)

## 効果

| 項目 | 従来 | Kompou 導入後 |
| --- | --- | --- |
| インストーラー作成の環境 | OS ごとの runner | 1 種類の runner |
| 1 分あたりの料金 | Windows $0.010、macOS $0.062 | Linux $0.006 |
| 金額 | 上の表の TODO を調べて記入 | Kompou は無料（MIT ライセンス）。TODO（要確認）：[計算式](./example/README.md#ci-の費用を見積もる)で試算する |
| 工数 | 上の表の TODO を調べて記入 | TODO（要確認）：移行後に測る |

**減らせるのは、インストーラーを作るためだけの分です。** プログラムのビルドやテストに macOS の runner を使っている場合、その分は残ります。もともと無料枠に収まっている場合、請求額は変わりません。

## 技術的な検証

Windows 用と macOS 用のプログラムのビルドから、MSI / pkg / dmg の作成までを、Mac 1 台で通しました。GitHub Actions 用の設定も用意しましたが、**GitHub 上と Linux での実行は未検証**です。必要な版の Kompou は、すでに公開されています。

- サンプルと手順：[example/](./example/)
- 所要時間とサイズ：[ビルド検証の記録](../docs/build-report.md)

作った pkg / dmg の動作対象は、macOS 13 以降です（Kompou 1.4.3 の文書による）。

## 関連資料

- 営業資料：[インストーラー作成のための CI コストを減らす](./sales/one-pager.md)
- ビルドに macOS の runner が必要な場合：[ビルドとパッケージングを分ける](../split-build-and-packaging/)
