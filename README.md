# kompou solutions

kompou は、**どの OS からでも Windows（MSI）と macOS（pkg）のネイティブインストーラを作れる**ツールです。
このリポジトリは、kompou で解決できる課題をユースケースごとにまとめたものです。

## ユースケース一覧

| ユースケース | 誰の | どんな困りごとが解決するか |
| --- | --- | --- |
| [MDM で配布するパッケージを作る](./it-admin-mdm-packaging/) | IT 管理者（情シス） | 普段と違う OS 向けのインストーラを、端末を用意せずに作れる |
| [CI の runner をまとめる](./ci-runner-consolidation/) | 開発チーム | インストーラ作成のためだけの macOS / Windows runner を減らせる |
| [Mac 中心のチームが Windows 版を出す](./windows-release-from-mac/) | 個人・小規模チーム | Windows 機や VM なしで、MSI 付きの Windows 版をリリースできる |
| [社内ツールや設定を配る](./internal-tools-and-configs/) | 情シス・社内開発チーム | VPN 設定や証明書、社内 CLI を 1 つの定義から両 OS 向けに配れる |
| [エージェントを顧客に配布する](./saas-agent-distribution/) | SaaS 事業者 | 顧客の MDM にそのまま載る形でエージェントを提供できる |
| [ビルドとパッケージングを分ける](./split-build-and-packaging/) | リリースエンジニア | パッケージングと署名を 1 か所に集められる |

## 読み方

- **導入を検討している方（営業・調達・管理職）**：各ユースケースの `README.md` だけ読めば、課題・効果・コストの違いが分かります。お客様向けの資料は `sales/` にあります。
- **技術的に検証したい方（エンジニア）**：各ユースケースの `example/` に、実際に動くサンプルがあります。

## ディレクトリ構成

```
kompou-solutions/
├── README.md                  # この一覧
├── templates/usecase/         # 新しいユースケースを追加するときのひな形
└── <ユースケース名>/
    ├── README.md              # 要約：課題 → 解決 → 効果
    ├── sales/one-pager.md     # 営業資料の元データ（Markdown）
    └── example/               # 動くサンプルと手順
```

## ユースケースを追加するには

1. `templates/usecase/` をコピーし、ユースケース名のディレクトリを作ります（英小文字とハイフン）。
2. `README.md` と `sales/one-pager.md` の `TODO` を埋めます。
3. `example/` に動くサンプルを置きます。
4. このファイルの「ユースケース一覧」に 1 行追加します。
