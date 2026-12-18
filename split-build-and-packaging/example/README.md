# サンプル：各 OS のビルド結果を集めて 1 か所で包む

## このサンプルで確かめられること

- 各 OS の CI でビルドしたバイナリを、1 つのジョブに集められること
- そのジョブで、MSI と pkg の作成と署名をまとめて行えること

## 必要なもの

- TODO（例：GitHub Actions、kompou ○.○ 以降）
- TODO（例：署名ツール。MSI は jsign や osslsigncode、pkg は rcodesign：対応状況を要検証）

## 手順

```yaml
# TODO: ビルドジョブ（OS ごと）→ artifact を集める → パッケージング・署名ジョブ（1 つ）
```

## 確認方法

- TODO（例：署名済みの MSI と pkg が、各 OS で警告なくインストールできること）
