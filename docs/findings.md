# 調査結果：kompou の実際の仕様と、企画書との食い違い

調査日：2026-12-19 ／ 対象：kompou 1.3.0（macOS universal 版の配布物）

確かめ方を 3 つに分けて書いています。

- **実行**：この Mac（macOS 27.3、Apple M4）で実際に動かして確かめた
- **文書**：kompou 付属の文書、または出典に挙げた公式ページで確かめた。実行はしていない
- **未検証**：確かめられていない

## 結論

- 企画書の中心の主張「Mac だけで MSI を作れる」「1 つの定義から両 OS 向けに作れる」は、実際の kompou で成り立ちます（実行）。
- 6 つのユースケースに、成り立たなくなるものはありません。そのため、判断を待たずに実装へ進みました。
- ただし、そのまま営業資料に書くと誤りになる前提が複数あります。影響が大きいのは次の 4 つです。
  1. **pkg / dmg に対応した v1.3.0 は、まだ公開されていません。** 公開中の最新版は v1.2.0 です。
  2. **pkg / dmg は「実験的」扱い**で、マイナーバージョンで仕様が変わることがあります。
  3. **「そのまま MDM で配布できる」には条件があります。** 署名、アプリの有無、MDM の登録方法で変わります。
  4. **「既存ツールは対象 OS が必須」は言い過ぎです。** Mac や Linux で MSI を作れる既存ツールがあります。

## 1. kompou の実際の仕様

### 対応ターゲットとホスト OS

| ホスト OS | MSI | pkg | dmg | 確かめ方 |
| --- | --- | --- | --- | --- |
| macOS 11 以降（Apple シリコン、Intel） | ○ | ○（実験的） | ○（実験的） | 実行（Apple シリコンのみ） |
| Windows 10 / 11（x64、x86、Arm64） | ○ | ○（実験的） | ○（実験的） | 文書 |
| Linux（x64、Arm64） | ○ | ○（実験的） | ○（実験的） | 文書 |

- MSI は x64、x86、ARM64 向けに作れます（文書）。
- 同じ定義とファイルから作った pkg / dmg は、どのホスト OS でもバイト単位で同じになると説明されています（文書）。この Mac で 2 回作って一致するかは、[build-report.md](./build-report.md) で確かめています。
- kompou は主に Windows 向けのツールで、macOS と Linux は「二次的なプラットフォーム」と位置づけられています（文書）。

macOS / Linux で MSI を作るときの制限は次のとおりです。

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
| OS の違いの書き分け | 定義の中で `target()` を呼び、フォルダなどを切り替える |
| ほかの機能 | `inspect`（インストールせずに中身を調べる）、`diff`（前の版と比べる）、`import`（既存の MSI を定義に変換）、`preview`（画面を SVG で出力） |

### 署名と公証

kompou 自身は署名せず、「何を、どの順で署名するか」を管理して外部ツールを呼びます（文書）。

| 対象 | 使えるツール | macOS / Linux で |
| --- | --- | --- |
| MSI と中の exe など | jsign、signtool、任意のコマンド | jsign と任意のコマンドは可、signtool は不可 |
| pkg、dmg と中のプログラム | rcodesign、Apple 標準ツール、quill、任意のコマンド | rcodesign は Windows、macOS、Linux で動き、公証もできる |

- 鍵を持つジョブを分ける仕組み（`kompou stage` → `kompou sign`）もあります（文書）。
- kompou の文書によると、Developer ID での署名と Apple の公証は 2026-12-17 に開発元の CI で通っています。このリポジトリでは本物の証明書を使わないため**未検証**です。

### 対応していないもの

- pkg / dmg では、レジストリ、サービス、ショートカット、環境変数、権限、条件分岐、カスタムアクションなどはエラーになります（`KOMPOU1705`）。Mac 側で必要な処理は `postinstall` スクリプトに書きます。
- 複数の製品をまとめるインストーラ（ブートストラッパー）、パッチ（`.msp`）、トランスフォーム（`.mst`）、マージモジュール、MSIX は作れません。
- macOS には pkg をアンインストールする仕組みがありません。kompou は `Uninstall <名前>.pkg` を一緒に作ります。

## 2. 企画書・スライドとの食い違いと修正案

### 影響が大きいもの

| # | 企画書の前提 | 実際 | 修正案 |
| --- | --- | --- | --- |
| 1 | pkg を作れる版が使える | 公開中の最新は v1.2.0。v1.3.0 のタグも配布ファイルも 404（2026-12-19 に確認）。文書によると、v1.3.0 より前の版は `--target pkg` を拒否する | v1.3.0 の公開を、営業開始の前提条件としてロードマップの先頭に置く |
| 2 | pkg も MSI と同じ完成度 | pkg / dmg は実験的。互換性の約束の対象外 | 「Mac 向けは試験提供」と明記する。正式対応の時期を決める |
| 3 | `cargo kompou` で `Cargo.toml` から作れる | 存在しない。定義は `installer.ts` に書く | 「構想」と明記する。代わりの方法は [ai-built-tools](../ai-built-tools/) のサンプル、提案は [proposals.md](./proposals.md) |
| 4 | Mac で作った MSI を Intune / SCCM で、Windows で作った pkg を Jamf / Intune で配布できる | 条件つき。下の「MDM の条件」を参照 | 「MDM の登録条件に合わせて作れる」に改める。MDM ごとの配布は未検証と書く |
| 5 | 既存ツールはどれも対象 OS が必要 | 誤り。msitools の `wixl` は Linux と macOS で MSI を作れる（Homebrew でも入る）。ただし WiX より機能が少ない | 「1 つの定義から MSI と pkg の両方を作り、署名の順序とアップグレードの検査まで持つ」を差別化の軸にする |
| 6 | 署名・公証は今後の課題（フェーズ 2） | 連携機能はすでにある（jsign、rcodesign など） | フェーズ 2 を「連携の実装」から「本番の証明書での検証と手順書の公開」に変える |
| 7 | ルート証明書をインストーラで配れる | ファイルを置くことはできる。OS に「信頼させる」処理は別。macOS では、スクリプトから無人で信頼させる方法を Apple がサポートしていない。MDM の証明書プロファイルを使う | 「証明書ファイルの配布」と「信頼の設定」を分けて説明する。信頼の設定は MDM やグループポリシーを案内する |

### そのほか

| # | 企画書の前提 | 実際 | 修正案 |
| --- | --- | --- | --- |
| 8 | Authenticode 署名がないと SmartScreen に止められる | 署名しても、実績がたまるまで警告が出ることがある。EV 証明書の優遇もなくなっている | 「署名は必要だが、警告が必ず消えるわけではない」に改める |
| 9 | Tauri のインストーラは Windows が必要 | MSI はそのとおり。ただし setup.exe 形式（NSIS）なら Mac や Linux でも作れる。Tauri は「最後の手段」としている | 「MSI が必要なとき（企業の一括配布など）に kompou」と絞る |
| 10 | Java の jpackage をそのまま置き換えられる | インストーラ作成は置き換えられる。jpackage が作る起動用の exe / app は kompou の範囲外 | 「そのまま」を外す。起動方法の用意が必要と書く（[java-app-packaging](../java-app-packaging/)） |
| 11 | 1 つの定義で同じ設定を管理できる | 製品名、バージョン、機能の構成は共通化できる。インストール先と OS 固有の機能は `target()` で書き分ける | 「定義ファイルは 1 つ。OS ごとの違いもその中に書く」と説明する |
| 12 | macOS の runner は Linux の約 10 倍 | 正しい。$0.062 / 分 と $0.006 / 分 で約 10.3 倍 | 出典を付ける。Windows は $0.010 / 分 で約 1.7 倍 |
| 13 | パッケージングを安い runner に寄せればコストが下がる | 方向は正しいが、kompou が減らすのはパッケージング用のジョブだけ。Mac 用バイナリのビルドに macOS の runner を使っているなら、それは残る | 削減額は、お客様のジョブ構成から計算する。計算式は [ci-runner-consolidation](../ci-runner-consolidation/) |
| 14 | ホスト OS は Windows と Mac が中心 | Linux でも動く。runner が最も安いので、CI では Linux が第一候補 | 「Linux の CI で両方作れる」を前面に出す |
| 15 | SCCM を Mac 向けの配布先にも含む書き方 | Configuration Manager の macOS クライアントは 2022-12-31 でサポート終了 | SCCM は MSI の配布先としてだけ挙げる |
| 16 | `llms.txt` はこれから用意する（フェーズ 5） | 同梱済み。エージェント向けの署名の手引きもある | 「用意済み。スキルと定型手順が次の課題」に改める |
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

kompou の pkg は、機能ごとのパッケージを束ねた形式です。Intune の「単一のアプリで入れ子なし」という条件に合うかは未検証です。

## 3. ユースケースごとの判断

| ユースケース | 判断 | 理由 |
| --- | --- | --- |
| Mac 中心のチームが Windows 版を出す | 進める | Mac での MSI 作成を実行で確認 |
| 社内ツールや設定を配る | 進める（修正あり） | 証明書を「信頼させる」部分は対象から外す |
| MDM で配布するパッケージを作る | 進める（修正あり） | 「そのまま配布」を条件つきに改める |
| CI の runner をまとめる | 進める | v1.3.0 の公開が前提 |
| ビルドとパッケージングを分ける | 進める | 同上。署名は手順まで |
| エージェントを顧客に配布する | 進める | 顧客ごとの差し込みと一括生成は実現できる |

## 4. 作業計画

1. ひな形を展開し、共通のスクリプト（kompou の検出、成果物の検査、一括ビルド）を作る。
2. 依頼の優先順位どおりに、6 つのサンプルを実装してビルドする。
3. 企画書から考えられるユースケースを追加する。
   - 企画書の追加候補：Tauri、純 Rust の GUI、Java、AI で作ったツール
   - 企画書の記述から派生：JS / TS 製 CLI（Deno）、オーディオプラグイン
   - kompou の機能から派生：届いた MSI の検査、既存 MSI の作成環境の移行
4. 計測し、`docs/build-report.md` と各 README、営業資料に反映する。
5. 足りない機能を `docs/proposals.md` にまとめる。

## 出典

- kompou 1.3.0 付属の文書：`README.md`、`docs/platforms.md`、`docs/macos.md`、`docs/signing.md`、`docs/compatibility.md`、`docs/uninstall.md`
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
