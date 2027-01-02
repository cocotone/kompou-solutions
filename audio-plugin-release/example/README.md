# サンプル：オーディオプラグインを両 OS に配る

## このサンプルで確かめられること

- VST3、CLAP、Audio Unit のプラグインを、OS ごとに決まった場所へ入れるインストーラーを作れること
- Kompou 付属の「プラクティス」（定番の入れ方の定義集）から、定義を作れること

プラグインは形だけのダミーで、音楽制作ソフト（DAW）では読み込めません。

![図：サンプルの中で起きること](./images/build.svg)

## 入れる場所

| 中身 | Windows | macOS |
| --- | --- | --- |
| VST3 | `C:\Program Files\Common Files\VST3` | `/Library/Audio/Plug-Ins/VST3` |
| CLAP | `C:\Program Files\Common Files\CLAP` | `/Library/Audio/Plug-Ins/CLAP`（定義集は対応。このサンプルには含まない） |
| Audio Unit | （macOS だけの形式） | `/Library/Audio/Plug-Ins/Components` |
| プリセット | `C:\ProgramData\VST3 Presets\...` | `/Library/Audio/Presets/...` |

![図：プラグインが入る場所](./images/locations.svg)

## 必要なもの

- macOS、Linux、Windows（Git Bash）のどれか（実行して確かめたのは macOS だけ）
- Kompou、`jq`（[共通の準備](../../docs/setup.md)）

## 手順

```sh
./build.sh
```

1. ダミーのプラグインを `windows/build/` と `macos/build/` に作る
2. Windows 用の定義から MSI を、macOS 用の定義から pkg / dmg を作る

自分のプラグインを使うときは、ダミーと同じ場所に置き、`build.sh` の「ダミーのプラグインを用意」の行を外します。定義の会社名、製品名、`upgradeCode`（`kompou guid` で新しく作る）も変えてください。

自分のプラグイン用の定義を、一から作ることもできます。`upgradeCode` も新しく作られます。

```sh
kompou init my-plugin/windows --practice audio-plugin --lang ja \
  --set "vendor=会社名" --set "plugin=製品名" --set formats=vst3,clap
kompou init my-plugin/macos --practice audio-plugin-macos --lang ja \
  --set "vendor=会社名" --set "plugin=製品名" --set identifier=com.example.product --set formats=vst3,au,clap
```

選べる形式は、Windows が VST3、CLAP、AAX、LV2、macOS はそれに Audio Unit を加えた 5 つです。サンプルの 2 つの定義も同じ方法で作り、プリセットの場所を書き足しました。

## 確認方法

この Mac で確かめたこと：プラグインとプリセットが、上の表の場所に入っている。

**未検証：** 本物のプラグインでの動作。手順は [実機での確認](../../docs/setup.md#実機での確認) のとおりで、あわせて次を見ます。

- DAW がプラグインを見つけ、読み込める
- macOS では、署名と公証を済ませたプラグインが警告なしで読み込める
- アンインストールすると、プラグインが DAW の一覧から消える
