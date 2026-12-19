import { defineProduct, importDirectory } from "kompou";

// Example Synth を、プラクティス「audio-plugin-macos」に沿ってインストールする: macOS 向けオーディオプラグイン（VST
// 3・Audio Unit・CLAP・AAX・LV2）。
// Kompou が audio-plugin-macos.json（確認日 2026-12-15）から作った。各部分に、従っている事実とその出典を添えた。リ
// リースの前に読み直すこと。
//
// 答え: vendor=Example Audio; plugin=Example Synth; identifier=com.example.synth; formats=vst3,au; scope=perMachine
//
// ビルドで作ったものを下のパス（このファイルからの相対パス）に置いてから:
//   kompou build installer.ts --target pkg   （インストーラーパッケージ installer.pkg）
//   kompou build installer.ts --target dmg   （パッケージを入れたディスクイメージ installer.dmg）
// 署名と公証は --signing で行う（docs/signing.md#macos-packages）。この定義は macOS 用で、フォルダーは macOS のフォ
// ルダーなので、.msi はビルドできない。
//
// マシン全体:
// - /Library のプラグインフォルダーは、コンピューターの全ユーザー用。全ユーザー向けのパッケージはそこに入れる。
//   (https://developer.apple.com/library/archive/documentation/MusicAudio/Conceptual/AudioUnitProgrammingGuide/AudioUnitDevelopmentFundamentals/AudioUnitDevelopmentFundamentals.html)

// ---- ビルドで作るもの
/** VST3: バンドル（フォルダー）Example Synth.vst3。 */
const VST3_BUNDLE = "build/Example Synth.vst3";
/** Audio Unit: バンドル（フォルダー）Example Synth.component。 */
const AU_BUNDLE = "build/Example Synth.component";
/** ファクトリープリセット: それを入れたフォルダー。そのまま入る。undefined なら入れない。 */
const FACTORY_PRESETS: string | undefined = "build/presets";

// ---- VST3: /Library/Audio/Plug-Ins/VST3/Example Synth.vst3
// - macOS では、ホストは VST3 プラグインを ~/Library/Audio/Plug-ins/VST3（このユーザー、最初）、/Library/Audio/Plug
//   -ins/VST3（全ユーザー）、/Network/Library/Audio/Plug-ins/VST3、アプリケーションの Contents/VST3 で、それぞれ再
//   帰的に探す。同じプロセッサー UID では最初に見つけたものを使う。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Plugin+Locations.html)
// - macOS では VST3 プラグインは標準のバンドル MyPlugin.vst3。Contents/MacOS にユニバーサルバイナリ（Mach-O）、Cont
//   ents/Info.plist にプロパティリスト、Contents/Resources にリソース、Contents/PkgInfo（任意）にタイプとクリエータ
//   ーのコードがある。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Plugin+Format.html)
// - moduleinfo.json（JSON5）はモジュールのクラスを説明する。macOS のコード署名に従うため、VST SDK 3.7.8 から
//   Contents/Resources にある。3.7.5〜3.7.7 では Contents にあった。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/VST+Module+Architecture/ModuleInfo-JSON.html)
const vst3 = importDirectory(VST3_BUNDLE, { directory: "Vst3Bundle", feature: "Vst3", prefix: "Vst3" });

// ---- Audio Unit: /Library/Audio/Plug-Ins/Components/Example Synth.component
// - Audio Unit は .component のバンドルで、/Library/Audio/Plug-Ins/Components（コンピューターの全ユーザー用）か ~/L
//   ibrary/Audio/Plug-Ins/Components（ホームフォルダーの持ち主だけ用）に置く。/System/Library/Components は Apple
//   用。
//   (https://developer.apple.com/library/archive/documentation/MusicAudio/Conceptual/AudioUnitProgrammingGuide/AudioUnitDevelopmentFundamentals/AudioUnitDevelopmentFundamentals.html)
// - Audio Unit のバンドルは、実行ファイルを Contents/MacOS に、Info.plist を Contents に持つ。Info.plist にはバンド
//   ル識別子（逆 DNS 形式）と実行ファイルの名前がある。カスタムビューは Contents/Resources に入れる。
//   (https://developer.apple.com/library/archive/documentation/MusicAudio/Conceptual/AudioUnitProgrammingGuide/AudioUnitDevelopmentFundamentals/AudioUnitDevelopmentFundamentals.html)
// - システムはこれらのフォルダーの Audio Unit の登録をキャッシュし、起動時、ログイン時、Components フォルダーの更新
//   日時が変わったときに更新する。フォルダーに入れれば足りる。
//   (https://developer.apple.com/library/archive/documentation/MusicAudio/Conceptual/AudioUnitProgrammingGuide/AudioUnitDevelopmentFundamentals/AudioUnitDevelopmentFundamentals.html)
const au = importDirectory(AU_BUNDLE, { directory: "AuBundle", feature: "Au", prefix: "Au" });

// ---- ファクトリープリセット: /Library/Audio/Presets/Example Audio/Example Synth
// - macOS のプリセットのフォルダー（優先順）: ~/Library/Audio/Presets/<会社>/<プラグイン>（ユーザー自身のもの、書き
//   込み可）、/Library/Audio/Presets/<会社>/<プラグイン>（ファクトリー、コンピューターで共有）、/Network の下の同じ
//   フォルダー、ホストのフォルダー。プラグインのインストーラーが入れるファクトリープリセットは共有のフォルダーに入
//   れる。1 人のユーザー向けのファクトリープリセットのフォルダーはないので、ユーザーごとのパッケージでは入れない。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Preset+Locations.html)
// - 会社とプラグインのフォルダー名では、"\*?/:<>| の各文字を _ にする。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Preset+Locations.html)
const factoryPresets = FACTORY_PRESETS === undefined ? { directories: {}, components: {} }
  : importDirectory(FACTORY_PRESETS, { directory: "FactoryPresetsFolder", feature: "Vst3", prefix: "FactoryPresets" });

// ---- 出荷の前に
// - バンドルの Contents に Info.plist がある。
// - moduleinfo.json は、macOS のコード署名に従うため VST SDK 3.7.8 から Contents/Resources にある。Contents には置
//   かない。
// - コードはユニバーサルバイナリ（arm64 と x86_64）にビルドする。ファイルのアーキテクチャは lipo -archs で確かめら
//   れる。
// - バンドルとパッケージを Developer ID で署名し、公証する。kompou build --target pkg --signing signing.json で行え
//   る（docs/signing.md#macos-packages）。

export default defineProduct({
  product: {
    name: "Example Synth",
    manufacturer: "Example Audio",
    version: "1.0.0",
    upgradeCode: "{FD0AFAC9-DF03-4637-957B-1C369C13EB31}", // 製品の .msi が使う。.pkg は使わない
    scope: "perMachine",
  },
  directories: {
    Vst3Bundle: { parent: "MacVST3Folder", name: "Example Synth.vst3" },
    AuBundle: { parent: "MacComponentsFolder", name: "Example Synth.component" },
    ExampleAudioFolder: { parent: "MacAudioPresetsFolder", name: "Example Audio" },
    FactoryPresetsFolder: { parent: "ExampleAudioFolder", name: "Example Synth" },
    ...vst3.directories,
    ...au.directories,
    ...factoryPresets.directories,
  },
  features: {
    Vst3: { title: "VST3" },
    Au: { title: "Audio Unit" },
  },
  components: {
    ...vst3.components,
    ...au.components,
    ...factoryPresets.components,
  },
  macos: {
    pkg: { identifier: "com.example.synth" }, // リリース後は変えない: macOS はこの名前でレシートを残す
  },
});
