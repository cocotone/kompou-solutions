# 調査結果：Kompou の実際の仕様と、企画書との食い違い

調査日：2026-12-19 ／ 対象：Kompou 1.3.0（macOS universal 版の配布物。調査時は公開前） ／ 追記：2026-12-29、2027-01-02（Kompou 1.4.3）

## 現状の追記

調査の後、Kompou 1.3.0 から 1.4.3 までが公開されました。下の本文は調査時点の記録として残し、変わった点をここにまとめます。本文にも「追記」と書いて印を付けました。

| 調査時点の記述 | 2026-12-29 の状況 | 確かめ方 |
| --- | --- | --- |
| v1.3.0 は公開前で、最新は v1.2.0 | v1.3.0 は 2026-12-20 に公開された。最新は v1.4.3（2026-12-27 公開） | GitHub のリリース一覧 |
| pkg / dmg は実験的で、互換性の約束の対象外 | 1.3.0 から約束の対象。パッケージの ID、インストール先、アンインストーラーの名前などは 1.x の間変わらない | 文書（`docs/compatibility.md`） |
| 実験的なものの範囲 | 残っているのは、Mac 用の署名ツールの選択肢 `quill` だけ | 文書（`docs/compatibility.md`） |
| pkg を入れられる macOS の版（記載なし） | macOS 13 以降。古い版は、動く可能性はあるが確かめられていない。サンプルの `minimumSystemVersion` も 13.0 にそろえた | 文書（`docs/macos.md`） |
| 署名と公証は 2026-12-17 に開発元の CI で成功 | 2026-12-20 に、Windows、macOS、Linux のそれぞれで署名して公証まで成功。このリポジトリでは引き続き未検証 | 文書（`docs/macos.md`） |
| 1.3.0 で動かした結果 | 15 件のサンプルを 1.4.3 で作り直した。結果は [build-report.md](./build-report.md) | 実行 |

### 1.4.3 までに加わったこと（2027-01-02 に追記）

調査時の 1.3.0 にはなかったもののうち、ユースケースに関わるものです。

| 内容 | 加わった版 | 関係するユースケース | 確かめ方 |
| --- | --- | --- | --- |
| winget と Homebrew で入れられる。Fedora 用の rpm もある | winget は 1.4.3 から、rpm は 1.4.0 から | すべて | Homebrew は実行、ほかは文書 |
| `kompou-gui` で、プロジェクトの作成から MSI / pkg / dmg の作成までできる。入力の補完もある。署名はコマンドで行う | 1.4.0、1.4.1、1.4.3 | 社内設定、MDM、AI で作ったツール | 文書 |
| 1 つの pkg に複数の言語を入れられる（`macos.pkg.cultures`）。MSI は、いまも言語ごとに 1 つ | 1.4.0 | pkg を使うものすべて | 文書 |
| `kompou init` が作る定義は、そのまま MSI / pkg / dmg のどれにもなる | 1.4.0 | すべて | 実行 |
| 知らないオプションや引数は、エラーになる（終了コード 2）。以前は多くが無視されていた | 1.4.0 | CI の集約、分業型のリリース | 実行 |
| pkg / dmg は、日本語の製品名でも既定のまま作れる。MSI は、いまも指定が要る | 1.4.0 | 国内向けのものすべて | 実行 |
| 利用者に書き込みを許すレジストリの範囲が広すぎると、警告する（`KOMPOU1172`〜`KOMPOU1174`） | 1.4.0 | 社内設定、エージェント | 文書 |
| pkg / dmg を仮想マシンで試すツール（`extras/tart-e2e`）が付属する | 1.4.0 | pkg を使うものすべて | 文書 |

### セキュリティの修正

1.3.5 と 1.4.0 には、Kompou 本体と、作ったパッケージの両方に関わるセキュリティの修正があります（[GHSA-mwqw-fqm4-p5wj](https://github.com/cocotone/kompou/security/advisories/GHSA-mwqw-fqm4-p5wj)、[GHSA-9wjc-mq92-wjph](https://github.com/cocotone/kompou/security/advisories/GHSA-9wjc-mq92-wjph)）。**どの使い方でも、1.4.0 以降に上げてください。** 特に関わるのは次の場合です。

- **他社から届いた MSI を調べる、変換する**：古い版では、細工された MSI を開くと、ファイルを決めた場所の外に書き込まれるなどの問題がありました。
- **署名を別のジョブに分けている**：古い版では、受け取ったものによって、作業フォルダーの外のファイルを書き換えられるおそれがありました。署名するジョブの Kompou を先に上げます。
- **古い版で作ったパッケージを配っている**：Kompou を上げても、配布済みのパッケージは直りません。MSI でタスク、設定ファイルの編集、ファイアウォールの規則を使う場合と、利用者が書き込めるフォルダーに入れる pkg / dmg の場合は、[リリースノート](https://github.com/cocotone/kompou/releases)で、作り直しが必要かを確かめてください。

### まだ公開されていないもの

Kompou のリポジトリの main には、1.4.3 より後の変更として、Linux 用パッケージ（deb / rpm）の作成と、pkg / dmg / deb / rpm の取り込みや比較が入っています（2027-01-02 に確認）。公開版の 1.4.3 では使えないので、この資料では、できることに数えていません。

## 確かめ方

3 つに分けて書いています。

- **実行**：この Mac（macOS 27.3、Apple M4）で実際に動かして確かめた
- **文書**：Kompou 付属の文書、または出典に挙げた公式ページで確かめた。実行はしていない
- **未検証**：確かめられていない

## 結論

- 企画書の中心の主張「Mac だけで MSI を作れる」「1 つの定義から両 OS 向けに作れる」は、実際の Kompou で成り立ちます（実行）。
- 6 つのユースケースに、成り立たなくなるものはありません。そのため、判断を待たずに実装へ進みました。
- ただし、そのまま営業資料に書くと誤りになる前提が複数あります。影響が大きいのは次の 4 つです。
  1. **pkg / dmg に対応した v1.3.0 は、まだ公開されていません。** 公開中の最新版は v1.2.0 です。**追記（2026-12-29）：** 公開されました。最新は v1.4.3 です。
  2. **pkg / dmg は「実験的」扱い**で、マイナーバージョンで仕様が変わることがあります。**追記（2026-12-29）：** 1.3.0 から正式な機能になり、互換性の約束の対象です。
  3. **「そのまま MDM で配布できる」には条件があります。** 署名、アプリの有無、MDM の登録方法で変わります。
  4. **「既存ツールは対象 OS が必須」は言い過ぎです。** Mac や Linux で MSI を作れる既存ツールがあります。

## 1. Kompou の実際の仕様

### 対応ターゲットとホスト OS

| ホスト OS | MSI | pkg | dmg | 確かめ方 |
| --- | --- | --- | --- | --- |
| macOS 11 以降（Apple シリコン、Intel） | ○ | ○（実験的） | ○（実験的） | 実行（Apple シリコンのみ） |
| Windows 10 / 11（x64、x86、Arm64） | ○ | ○（実験的） | ○（実験的） | 文書 |
| Linux（x64、Arm64） | ○ | ○（実験的） | ○（実験的） | 文書 |

- MSI は x64、x86、ARM64 向けに作れます（文書）。
- 同じ定義とファイルから作った pkg / dmg は、どのホスト OS でもバイト単位で同じになると説明されています（文書）。この Mac では、2 回作ったもの、Apple シリコン版と Intel 版の Kompou で作ったものが、それぞれ一致しました（[build-report.md](./build-report.md)）。ほかの OS との一致は未検証です。
- Kompou は主に Windows 向けのツールで、macOS と Linux は「二次的なプラットフォーム」と位置づけられています（文書）。

**追記（2026-12-29）：** 表の「実験的」は調査時点の扱いです。いまは、どのホスト OS の pkg / dmg も互換性の約束の対象です（文書）。

**追記（2027-01-02）：** 公開版の 1.4.3 で、Windows と Linux から MSI と pkg の両方を作れることが、公式の CI で確認されています。Windows と Linux からの Mac 用の署名と公証も、公式の文書に成功の記録があります（[build-report.md](./build-report.md#公式で確認されていること)）。

macOS / Linux で MSI を作るときの制限は次のとおりです。1.4.3 でも変わっていません。

| 制限 | 影響 |
| --- | --- |
| ICE 検証（`--validate`）ができない（`KOMPOU5003`、実行） | MSI の標準的な検査だけは Windows が必要。CI なら Windows の runner で 1 ジョブ動かす |
| LZX 圧縮が使えない（文書） | 既定の MSZIP を使う。ファイルは大きめになる |
| signtool が使えない（文書） | jsign などを使う |

### 使い方と必要なもの

| 項目 | 内容 |
| --- | --- |
| 定義 | TypeScript の `installer.ts`（`.js`、`.json` も可）。`defineProduct({...})` を export する |
| 操作 | CLI（`kompou build installer.ts --target msi\|pkg\|dmg`）。デスクトップアプリ `kompou-gui` もある |
| 必要なランタイム | なし。Node.js も不要で、TypeScript の変換に使う esbuild は同梱 |
| OS の違いの書き分け | 定義の中で `target()` を呼び、フォルダーなどを切り替える |
| ほかの機能 | `inspect`（インストールせずに中身を調べる）、`diff`（前の版と比べる）、`import`（既存の MSI を定義に変換）、`preview`（画面を SVG で出力） |

### 署名と公証

Kompou 自身は署名せず、「何を、どの順で署名するか」を管理して外部ツールを呼びます（文書）。

| 対象 | 使えるツール | macOS / Linux で |
| --- | --- | --- |
| MSI と中の exe など | jsign、signtool、任意のコマンド | jsign と任意のコマンドは可、signtool は不可 |
| pkg、dmg と中のプログラム | rcodesign、Apple 標準ツール、quill、任意のコマンド | rcodesign は Windows、macOS、Linux で動き、公証もできる。**追記（2026-12-29）：** quill だけは実験的な扱い |

- 鍵を持つジョブを分ける仕組み（`kompou stage` → `kompou sign`）もあります（文書）。
- Kompou の文書によると、Developer ID での署名と Apple の公証は 2026-12-17 に開発元の CI で通っています。このリポジトリでは本物の証明書を使わないため**未検証**です。

### 対応していないもの

- pkg / dmg では、レジストリ、サービス、ショートカット、環境変数、権限、条件分岐、カスタムアクションなどはエラーになります（`KOMPOU1705`）。Mac 側で必要な処理は `postinstall` スクリプトに書きます。
- 複数の製品をまとめるインストーラー（ブートストラッパー）、パッチ（`.msp`）、トランスフォーム（`.mst`）、マージモジュール、MSIX、Linux 用のパッケージ（deb / rpm）は作れません。
- macOS には pkg をアンインストールする仕組みがありません。Kompou は `Uninstall <名前>.pkg` を一緒に作ります。

## 2. 企画書・スライドとの食い違いと修正案

### 影響が大きいもの

| # | 企画書の前提 | 実際 | 修正案 |
| --- | --- | --- | --- |
| 1 | pkg を作れる版が使える | 公開中の最新は v1.2.0。v1.3.0 のタグも配布ファイルも 404（2026-12-19 に確認）。1.2.0 は `--target pkg` を `KOMPOU0005` で拒否する（実行） | v1.3.0 の公開を、営業開始の前提条件としてロードマップの先頭に置く。**追記（2026-12-29）：** 公開済みなので、この条件は満たした |
| 2 | pkg も MSI と同じ完成度 | pkg / dmg は実験的。互換性の約束の対象外 | 「Mac 向けは試験提供」と明記する。正式対応の時期を決める。**追記（2026-12-29）：** 正式対応になったので、試験提供とは書かない。「対象は macOS 13 以降」と書く |
| 3 | `cargo kompou` で `Cargo.toml` から作れる | 存在しない。定義は `installer.ts` に書く | 「構想」と明記する。代わりの方法は [ai-built-tools](../ai-built-tools/) のサンプル、提案は [proposals.md](./proposals.md) |
| 4 | Mac で作った MSI を Intune / SCCM で、Windows で作った pkg を Jamf / Intune で配布できる | 条件つき。下の「MDM の条件」を参照 | 「MDM の登録条件に合わせて作れる」に改める。MDM ごとの配布は未検証と書く |
| 5 | 既存ツールはどれも対象 OS が必要 | 誤り。msitools の `wixl` は Linux と macOS で MSI を作れる（Homebrew でも入る）。ただし WiX より機能が少ない | 「1 つの定義から MSI と pkg の両方を作り、署名の順序とアップグレードの検査まで持つ」を差別化の軸にする |
| 6 | 署名・公証は今後の課題（フェーズ 2） | 連携機能はすでにある（jsign、rcodesign など） | フェーズ 2 を「連携の実装」から「本番の証明書での検証と手順書の公開」に変える |
| 7 | ルート証明書をインストーラーで配れる | ファイルを置くことはできる。OS に「信頼させる」処理は別。macOS では、スクリプトから無人で信頼させる方法を Apple がサポートしていない。MDM の証明書プロファイルを使う | 「証明書ファイルの配布」と「信頼の設定」を分けて説明する。信頼の設定は MDM やグループポリシーを案内する |

### そのほか

| # | 企画書の前提 | 実際 | 修正案 |
| --- | --- | --- | --- |
| 8 | Authenticode 署名がないと SmartScreen に止められる | 署名しても、実績がたまるまで警告が出ることがある。EV 証明書の優遇もなくなっている | 「署名は必要だが、警告が必ず消えるわけではない」に改める |
| 9 | Tauri のインストーラーは Windows が必要 | MSI はそのとおり。ただし setup.exe 形式（NSIS）なら Mac や Linux でも作れる。Tauri は「最後の手段」としている | 「MSI が必要なとき（企業の一括配布など）に Kompou」と絞る |
| 10 | Java の jpackage をそのまま置き換えられる | インストーラー作成は置き換えられる。jpackage が作る起動用の exe / app は Kompou の範囲外 | 「そのまま」を外す。起動方法の用意が必要と書く（[java-app-packaging](../java-app-packaging/)） |
| 11 | 1 つの定義で同じ設定を管理できる | 製品名、バージョン、機能の構成は共通化できる。インストール先と OS 固有の機能は `target()` で書き分ける | 「定義ファイルは 1 つ。OS ごとの違いもその中に書く」と説明する |
| 12 | macOS の runner は Linux の約 10 倍 | 正しい。$0.062 / 分 と $0.006 / 分 で約 10.3 倍 | 出典を付ける。Windows は $0.010 / 分 で約 1.7 倍 |
| 13 | パッケージングを安い runner に寄せればコストが下がる | 方向は正しいが、Kompou が減らすのはパッケージング用のジョブだけ。Mac 用バイナリのビルドに macOS の runner を使っているなら、それは残る | 削減額は、お客様のジョブ構成から計算する。計算式は [ci-runner-consolidation](../ci-runner-consolidation/) |
| 14 | ホスト OS は Windows と Mac が中心 | Linux でも動く。runner が最も安いので、CI では Linux が第一候補 | 「Linux の CI で両方作れる」を前面に出す |
| 15 | SCCM を Mac 向けの配布先にも含む書き方 | Configuration Manager の macOS クライアントは 2022-12-31 でサポート終了 | SCCM は MSI の配布先としてだけ挙げる |
| 16 | `llms.txt` はこれから用意する（フェーズ 5） | 同梱済み。エージェント向けの署名の手引きもある。**追記（2027-01-02）：** 公式サイトに [AI 統合ガイド](https://cocotone.github.io/kompou/ai-integration.md)もある | 「用意済み。スキルと定型手順が次の課題」に改める |
| 17 | dmg に触れていない | dmg も作れる | 提供価値に追加する |

### 依頼文との違い

- 参照先の `.ref/kompou/` はなく、実体は `.ref/kompou-1.3.0-macos-universal/` でした。
- 中身はソースではなく、ビルド済みのプログラムと文書です。そのため、本体への変更案はパッチではなく提案として書きます。

### MDM の条件

公式文書の記載です。実際の MDM での配布は、すべて**未検証**です。

| 配布先 | 条件 |
| --- | --- |
| Intune（Windows、基幹業務アプリ） | `.msi` をそのまま登録できる。追加できるコマンドライン引数は 1 つだけ |
| Intune（macOS、基幹業務アプリ） | Developer ID Installer 証明書での署名が必須。ファイルを含むこと。2 GB まで。「管理対象」として入れるには、入れ子のパッケージがない単一のアプリで、`/Applications` に入ること |
| Intune（macOS、アンマネージド PKG） | 未署名でもよい。`/Applications` 以外に入れるものも可。8 GB 未満。インストール済みかどうかはアプリのバンドル ID で判定する。「アンインストール」の割り当てはない |
| Jamf Pro | 公式文書で条件を確認できなかった。**要確認** |
| Configuration Manager（SCCM） | MSI のみ |

Kompou の pkg は、機能ごとのパッケージを束ねた形式です。Intune の「単一のアプリで入れ子なし」という条件に合うかは未検証です。

## 3. ユースケースごとの判断

| ユースケース | 判断 | 理由 |
| --- | --- | --- |
| Mac 中心のチームが Windows 版を出す | 進める | Mac での MSI 作成を実行で確認 |
| 社内ツールや設定を配る | 進める（修正あり） | 証明書を「信頼させる」部分は対象から外す |
| MDM で配布するパッケージを作る | 進める（修正あり） | 「そのまま配布」を条件つきに改める |
| CI の runner をまとめる | 進める | v1.3.0 の公開が前提。**追記（2026-12-29）：** 公開済み |
| ビルドとパッケージングを分ける | 進める | 同上。署名は手順まで |
| エージェントを顧客に配布する | 進める | 顧客ごとの差し込みと一括生成は実現できる |

## 4. 作業計画

1. ひな形を展開し、共通のスクリプト（Kompou の検出、成果物の検査、一括ビルド）を作る。
2. 依頼の優先順位どおりに、6 つのサンプルを実装してビルドする。
3. 企画書から考えられるユースケースを追加する。
   - 企画書の追加候補：Tauri、純 Rust の GUI、Java、AI で作ったツール
   - 企画書の記述から派生：JS / TS 製 CLI（Deno）、オーディオプラグイン
   - Kompou の機能から派生：届いた MSI の検査、既存 MSI の作成環境の移行
4. 計測し、`docs/build-report.md` と各 README、営業資料に反映する。
5. 足りない機能を `docs/proposals.md` にまとめる。

## 5. 実装して分かったこと

サンプルを作る中で、企画書の前提について追加で分かったことです。すべてこの Mac で実行して確かめました。

| # | 企画書の記述 | 分かったこと | 修正案 |
| --- | --- | --- | --- |
| 18 | GPUI を Mac からビルドできるかは要検証。Iced や egui の方が通りやすい見込み | 見込みどおり。egui と Iced は成功。GPUI はデバッグビルドだけ成功し、配布用のリリースビルドは Windows 専用の `fxc.exe` が必要なため失敗 | 対応する GUI は「egui、Iced」と書く。GPUI は「Windows での作業が一部必要」とする |
| 19 | Tauri を Mac だけで MSI 付きリリース | Windows 版のビルドから MSI の作成まで成功。LLVM の `llvm-rc` が別に必要 | 追加候補から「サンプルあり」に変える |
| 20 | Java の jpackage を置き換える | MSI / pkg / dmg を作れた。ただし、Windows 用の jmods を別に入手する必要があり、起動用の exe は作れない | 「コマンドで使うツールから始める」と対象を絞る |
| 21 | AI で作ったツールをコマンド 1 つで | 約 60 行のスクリプトで再現できた。ただし、製品を見分ける番号（`upgradeCode`）は、製品ごとに作って保存する必要がある | 「設定なし」ではなく「最初の 1 回だけ準備が必要」と書く |
| 22 | 記載なし | `cargo-xwin` は、Microsoft の CRT と Windows SDK をダウンロードする。Microsoft のライセンスが適用される | Rust の説明に、ライセンスの確認が必要と加える |
| 23 | 記載なし | 日本語の製品名は、既定のままでは失敗する。`--culture ja-JP` などの指定で成功する。**追記（2027-01-02）：** 1.4.3 では、失敗するのは MSI だけ。pkg / dmg は既定のまま成功する | 国内向けの手順書に、MSI ではこの指定が要ると加える |
| 24 | 顧客ごとのエージェントをまとめて生成できる | できた。100 社分（200 個）で約 14 秒（**追記（2026-12-29）：** 1.4.3 では約 15 秒）。ただし、パッケージの中の設定は誰でも取り出せ、署名も顧客ごとに必要 | 「秘密の情報は入れない」「署名の回数が顧客の数だけ増える」を加える |
| 25 | 記載なし | 前の版との比較（`--baseline`）は、版の下がりや `upgradeCode` の変更を見つけても警告だけで、MSI は作られる。終了コードも 0（部品の番号の衝突 `KOMPOU6010` はエラー） | 「自動で止まる」とは書かない。公開の前に警告を確かめるか、CI で警告を失敗として扱う（[提案 13](./proposals.md#13---baseline-の警告でビルドを失敗にできるようにする)） |
| 26 | 費用の比較 | Kompou 本体は MIT ライセンスで無料。かかるのは、導入の作業、署名用の証明書、動作確認の費用 | 年間コストの表に「Kompou は無料」と書く |

### 企画書の「次のアクション」への回答

| 次のアクション | 状況 |
| --- | --- |
| `cargo-xwin` でビルドし、Kompou で MSI にする | 済み：[windows-release-from-mac](../windows-release-from-mac/example/) |
| Windows の実機でインストールなどを確認する | 未検証。手順は[実機での確認](./setup.md#実機での確認) |
| rcodesign と jsign で署名・公証を検証する | 未検証。手順と設定の例は [split-build-and-packaging](../split-build-and-packaging/example/) |
| IT 管理者へのヒアリング | 未実施。[MDM の営業資料](../it-admin-mdm-packaging/sales/one-pager.md)をたたき台に使える |
| GPUI、Iced、egui を Mac からビルドし、MSI にする | egui は MSI まで、Iced はビルドまで成功。GPUI のリリースビルドは不可 |
| Tauri アプリを Mac だけで MSI 付きリリース | 済み：[tauri-app-release](../tauri-app-release/example/)。実機での動作は未検証 |

## 出典

- Kompou 1.3.0 付属の文書：`README.md`、`docs/platforms.md`、`docs/macos.md`、`docs/signing.md`、`docs/compatibility.md`、`docs/uninstall.md`
- 追記分：Kompou 1.4.3 付属の `docs/compatibility.md`、`docs/macos.md`、`docs/signing.md`、`docs/platforms.md`、`docs/gui.md`、`extras/README.md` と、[Kompou のリリース一覧](https://github.com/cocotone/kompou/releases)
- 導入方法：[Kompou の docs/install.md](https://github.com/cocotone/kompou/blob/main/docs/install.md)（winget と Homebrew の説明は、1.4.3 の公開後に加わった）
- [GitHub：Actions runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing)
- [Microsoft：macOS の基幹業務アプリを Intune に追加](https://learn.microsoft.com/en-us/intune/intune-service/apps/lob-apps-macos)
- [Microsoft：アンマネージド macOS PKG アプリを Intune に追加](https://learn.microsoft.com/en-us/intune/intune-service/apps/macos-unmanaged-pkg)
- [Microsoft：Windows の基幹業務アプリを Intune に追加](https://learn.microsoft.com/en-us/intune/intune-service/apps/lob-apps-windows)
- [Microsoft：Configuration Manager で廃止されたクライアント](https://learn.microsoft.com/en-us/intune/configmgr/core/plan-design/changes/deprecated/removed-and-deprecated-client)
- [Microsoft：SmartScreen の評価](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation)
- [Apple Developer Forums：スクリプトでのルート証明書の信頼](https://developer.apple.com/forums/thread/671582)
- [Tauri：Windows Installer](https://v2.tauri.app/distribute/windows-installer/)
- [GNOME：msitools](https://wiki.gnome.org/msitools)、[Homebrew：msitools](https://formulae.brew.sh/formula/msitools)
- [Oracle：jpackage コマンド](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jpackage.html)
