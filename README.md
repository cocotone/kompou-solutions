# Kompou solutions

**Windows だけで Mac 用を、Mac だけで Windows 用を。** 相手の OS の実機も VM もなしで、インストーラーを作れます。

Kompou は、Windows（MSI）と macOS（pkg / dmg）のネイティブインストーラーを、どの OS からでも作れるツールです。何をどこに入れるかを TypeScript の定義に書き、コードと同じように管理します（Installer as Code）。無料で使えます（MIT ライセンスのオープンソース）。
このリポジトリは、Kompou で解決できる課題をユースケースごとにまとめたものです。

## Windows からも、Mac からも

![図：どの PC からでも、Windows 用と Mac 用の両方を作れる。Windows だけなら Mac が、Mac だけなら Windows が、Linux だけならどちらもいらない](./images/both-ways.svg)

| 作る PC | 作れるもの | いらなくなるもの | 代表的なユースケース |
| --- | --- | --- | --- |
| Windows だけ | Mac 用の pkg / dmg と、Windows 用の MSI | Mac の実機や VM | [MDM で配布するパッケージを作る](./it-admin-mdm-packaging/)、[社内ツールや設定を配る](./internal-tools-and-configs/) |
| Mac だけ | Windows 用の MSI と、Mac 用の pkg / dmg | Windows の実機や VM | [Mac 中心のチームが Windows 版を出す](./windows-release-from-mac/)、[Tauri アプリを Mac だけで MSI 付きリリース](./tauri-app-release/) |
| Linux だけ | 両方 | 両方の実機や VM | [CI の runner をまとめる](./ci-runner-consolidation/) |

**公式で確認されていること：** 公開版の 1.4.3 で、Windows、Mac、Linux のそれぞれから MSI と pkg の両方を作れています。Mac 用の署名と Apple の公証も、Windows と Linux から通っています（[詳細と出典](./docs/build-report.md#公式で確認されていること)）。

**実機などが必要なところ：**

- 配る前の動作確認。配る先の OS の実機か VM、CI を使います。
- アプリ本体のビルド。Go のように別の OS 用も作りやすい言語と、Tauri の Mac 版のように Mac が必要なものがあります。設定ファイルや、受け取ったビルド済みのアプリを配るだけなら、ビルドは要りません。

## ユースケース一覧

> **いまの状況（2027-01-02）**
>
> - 公開中の最新版は Kompou 1.4.3（2026-12-27 公開）です。Windows 向け（MSI）と Mac 向け（pkg / dmg）の両方を作れます。
> - Mac 向けの機能は、1.3.0 から互換性の約束の対象です。作った pkg の動作対象は macOS 13 以降です。
> - 公式のスクリプトのほか、Windows では winget、macOS と Linux では Homebrew でも入れられます（[準備の手順](./docs/setup.md#共通の準備)）。
> - コマンドのほかに、デスクトップアプリ（`kompou-gui`、画面は英語）でも MSI / pkg / dmg を作れます。
> - setup.exe（前提のソフトをまとめて入れる形式）、パッチ、MSIX、Linux 用のパッケージ（deb / rpm）は作れません。
> - 試験扱いで残っているのは、Mac 用の署名ツールの選択肢の 1 つ（quill）だけです。サンプルでは使っていません。
> - サンプルは、すべて Mac 1 台で作成できることを確かめました。**サンプルを Windows や Linux で作ることと、実機へのインストールは、まだ確かめていません。**
> - 金額や工数の `TODO（要確認）` は、根拠のある数字がないものです。何を調べれば埋まるかを書いてあります。

![図：Kompou が引き受けるところ。配りたいものを 1 つの定義にまとめると、1 台の PC で両 OS のインストーラーができる](./images/overview.svg)

![図：立場ごとの、役に立つユースケース。企業の情シス、ソフトの提供企業、個人・小規模チームの 3 つに分けている](./images/who.svg)

### 企業の IT 管理者（情シス）向け

| ユースケース | どんな困りごとが解決するか |
| --- | --- |
| [MDM で配布するパッケージを作る](./it-admin-mdm-packaging/) | Windows だけで Mac 用の pkg を、Mac だけで Windows 用の MSI を作れる |
| [社内ツールや設定を配る](./internal-tools-and-configs/) | Mac がなくても、VPN 設定や社内ツールを両 OS 向けに配れる |
| [届いた MSI を、入れる前に調べる](./msi-inspection/) | 他社のインストーラーが何をするかを、入れずに一覧にできる |

### ソフトウェアを提供する企業向け

| ユースケース | どんな困りごとが解決するか |
| --- | --- |
| [エージェントを顧客に配布する](./saas-agent-distribution/) | 顧客ごとの設定を入れたインストーラーを、まとめて作れる |
| [CI の runner をまとめる](./ci-runner-consolidation/) | インストーラー作成のためだけの macOS / Windows の CI 環境を減らせる |
| [ビルドとパッケージングを分ける](./split-build-and-packaging/) | インストーラー作りと署名を 1 か所に集められる |
| [いまの MSI の作り方を移行する](./installer-migration/) | 配布中の MSI を、編集できる定義に変換して引き継げる |
| [Java アプリを 1 台で両 OS に配る](./java-app-packaging/) | OS ごとの PC を用意せずに、Java 込みのインストーラーを作れる |
| [オーディオプラグインを両 OS に配る](./audio-plugin-release/) | 決まった場所に正しく入るインストーラーを、1 台で作れる |

### 個人・小規模チーム向け

| ユースケース | どんな困りごとが解決するか |
| --- | --- |
| [Mac 中心のチームが Windows 版を出す](./windows-release-from-mac/) | Windows 機や VM なしで、MSI 付きの Windows 版を作れる |
| [Tauri アプリを Mac だけで MSI 付きリリース](./tauri-app-release/) | 企業向けの MSI を、Mac だけで用意できる |
| [純 Rust の GUI アプリを両 OS に配る](./rust-gui-release/) | インストーラー作成機能のない環境でも、両 OS 分を用意できる |
| [ゲームを両 OS のインストーラーで配る](./game-release/) | ファイルの多いゲームも、開くだけで入る形で届けられる |
| [JavaScript / TypeScript の CLI を両 OS に配る](./js-cli-release/) | Node.js が入っていない PC にもツールを配れる |
| [AI で作ったツールを配れる形にする](./ai-built-tools/)（試作） | ツールのフォルダーを渡すだけで、インストーラーまで作れる |

## 読み方

- **導入を検討している方（営業・調達・管理職）**：各ユースケースの `README.md` だけ読めば、課題・効果・コストの違いが分かります。お客様向けの資料は `sales/` にあります。ブラウザで読むときは、各 Markdown の隣にある、同じ名前の HTML を開いてください（内容は同じです）。
- **技術的に検証したい方（エンジニア）**：各ユースケースの `example/` に、実際にビルドできるサンプルがあります。先に [docs/setup.md](./docs/setup.md) を読んでください。

| 文書 | 内容 |
| --- | --- |
| [docs/build-report.md](./docs/build-report.md) | 何を確かめ、何が未検証か。所要時間とサイズ |
| [docs/findings.md](./docs/findings.md) | Kompou の実際の仕様と、企画書との食い違い |
| [docs/proposals.md](./docs/proposals.md) | Kompou 本体への改善の提案 |
| [docs/setup.md](./docs/setup.md) | サンプルの準備、まとめてビルドする方法、実機での確認の手順 |

## ディレクトリ構成

```
kompou-solutions/
├── README.md                  # この一覧（README.html はブラウザ用で、内容は同じ）
├── docs/                      # 調査結果、検証の記録、提案、準備の手順
├── scripts/build-all.sh       # 全サンプルをまとめてビルドする
├── scripts/build-in-tart.sh   # 仮想マシンの中で全部ビルドし、検証の記録を更新する
├── scripts/docs/              # 図（SVG）と HTML を作る
├── templates/usecase/         # 新しいユースケースを追加するときのひな形
└── <ユースケース名>/
    ├── README.md / .html      # 要約：課題 → 解決 → 効果
    ├── images/                # README の図（SVG）
    ├── sales/one-pager.md     # 営業資料（隣に HTML）
    └── example/               # 動くサンプルと手順（build.sh、installer.ts）
```

## ユースケースを追加するには

1. `templates/usecase/` をコピーし、ユースケース名のディレクトリを作ります（英小文字とハイフン）。
2. `README.md` と `sales/one-pager.md` の `TODO` を埋めます。根拠のない数字は書かず、`TODO（要確認）` と、調べる内容を残します。
3. `example/` に、動くサンプルと `build.sh` を置きます。`build.sh` は `scripts/lib.sh` の関数を使います。
4. `scripts/build-all.sh` の一覧と、このファイルの「ユースケース一覧」に 1 行ずつ追加します。
5. `scripts/build-in-tart.sh` で、検証の記録を更新します。
6. `scripts/docs/cases.mjs` に図の内容を書き、`README.md` に `![説明](./images/who.svg)` の形で入れます。
7. `node scripts/docs/build.mjs` で、図と HTML を作ります。

図と HTML は自動で作るファイルなので、直接編集しません。`README.md`、営業資料、`docs/` の文書、`cases.mjs` を直したら、7 をやり直します。
