# AI エージェント向けの手順：このツールをインストーラにする

利用者に「インストーラも作って」と頼まれたら、次のとおりに進める。

1. プロジェクトに次の値があるか確かめる。Rust は `Cargo.toml` の `[package.metadata.kompou]`、Go は `kompou.json`。
   - `upgrade-code`（Go は `upgradeCode`）：なければ `kompou guid` で 1 つ作って書き込む。**すでにあるなら、絶対に変えない。**
   - `identifier`：`com.会社名.製品名` の形。利用者に確認する。公開後は変えない。
   - `manufacturer`：利用者に確認する。
2. `./to-installer.sh <プロジェクト> out` を実行する。
3. エラーが出たら、`fix:` の行に書かれたとおりに直す。
4. `kompou inspect out/<名前>.msi` で、置かれる場所を確かめて利用者に伝える。

守ること：

- 署名の鍵やパスワードを読んだり、表示したりしない。署名は `kompou build --signing signing.json --dry-run` で計画を見せ、利用者の承認を得てから行う。
- 署名していないインストーラは、配布用の完成品だと言わない。警告が出ることを伝える。
- Windows や Mac の実機で試していないなら、そのことを伝える。

kompou の使い方の要約は、配布物の `docs/llms.txt` にある。
