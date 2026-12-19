import { defineProduct, importDirectory } from "kompou";

// Example Synth を、プラクティス「audio-plugin」に沿ってインストールする: Windows 向けオーディオプラグイン（VST3・C
// LAP・AAX・LV2）。
// Kompou が audio-plugin.json（確認日 2026-12-11）から作った。各部分に、従っている事実とその出典を添えた。リリース
// の前に読み直すこと。
//
// 答え: vendor=Example Audio; plugin=Example Synth; formats=vst3,clap; archs=x64; scope=perMachine
//
// ビルドで作ったものを下のパス（このファイルからの相対パス）に置いてから:
//   kompou build installer.ts --validate
//
// マシン全体:
// - per-machine のパッケージは PC の全ユーザーのために入る。標準ユーザーは、許可（管理者の同意）なしにはインストー
//   ルを止められることがある。 (https://learn.microsoft.com/en-us/windows/win32/msi/installation-context)

// ---- ビルドで作るもの
/** VST3: バンドル（フォルダー）Example Synth.vst3。中に Contents/x86_64-win/Example Synth.vst3 (x64)。 */
const VST3_BUNDLE = "build/Example Synth.vst3";
/** CLAP: ファイル Example Synth.clap。 */
const CLAP_FILE = "build/Example Synth.clap";
/** ファクトリープリセット: それを入れたフォルダー。そのまま入る。undefined なら入れない。 */
const FACTORY_PRESETS: string | undefined = "build/presets";

// ---- VST3: CommonFiles64Folder\VST3\Example Synth.vst3
// - ホストは VST3 プラグインを %LOCALAPPDATA%\Programs\Common\VST3（このユーザー、最初）、C:\Program Files\Common
//   Files\VST3（全ユーザー。64 ビット Windows の 32 ビットプラグインは C:\Program Files (x86)\Common Files\VST3）と
//   自分のフォルダーで、サブフォルダーも含めて探す。同じプロセッサー UID では最初に見つけたものを使う。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Plugin+Locations.html)
// - VST3 プラグインはフォルダー MyPlugin.vst3 で、DLL は Contents\<アーキテクチャ>-win\MyPlugin.vst3 にある。フォル
//   ダーと DLL は同じ名前。.vst3 という名前の DLL 1 つだけの形は VST 3.6.10 から非推奨。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Plugin+Format.html)
// - アーキテクチャのフォルダー: x86_64-win（x64）、arm64x-win（Arm64 と Arm64EC のコードを 1 つの DLL に持ち、Arm64
//   ・Arm64EC・x64 のホストが読み込む。Windows on Arm に推奨）、arm64ec-win（Arm64EC と x64 のホスト）、arm64-win（
//   Arm64 のホストのみ）、x86-win（32 ビット）。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Plugin+Format.html)
// - moduleinfo.json（JSON5）は、読み込まずにプラグインを説明する。VST SDK 3.7.8 から Contents\Resources にある。3.7
//   .5〜3.7.7 では Contents にあった。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/VST+Module+Architecture/ModuleInfo-JSON.html)
// - バンドルの最上位の desktop.ini と Plugin.ico で、エクスプローラーでのフォルダーのアイコンが付く。desktop.ini は
//   システム・読み取り専用・隠し、Plugin.ico は読み取り専用・隠しのファイル。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Plugin+Format.html)
const vst3 = importDirectory(VST3_BUNDLE, { directory: "Vst3Bundle", feature: "Vst3", prefix: "Vst3", exclude: ["desktop.ini", "Plugin.ico"] });
// desktop.ini（バンドルにあれば）: system, readOnly, hidden
const vst3File1 = importDirectory(VST3_BUNDLE, { directory: "Vst3Bundle", feature: "Vst3", prefix: "Vst3File1", include: ["desktop.ini"], file: { system: true, readOnly: true, hidden: true } });
// Plugin.ico（バンドルにあれば）: readOnly, hidden
const vst3File2 = importDirectory(VST3_BUNDLE, { directory: "Vst3Bundle", feature: "Vst3", prefix: "Vst3File2", include: ["Plugin.ico"], file: { readOnly: true, hidden: true } });

// ---- CLAP: CommonFiles64Folder\CLAP\Example Synth.clap
// - ホストは CLAP プラグインを %COMMONPROGRAMFILES%\CLAP と %LOCALAPPDATA%\Programs\Common\CLAP で（サブフォルダー
//   も含めて）探し、環境変数 CLAP_PATH のフォルダー（; 区切り）も探す。
//   (https://github.com/free-audio/clap/blob/main/include/clap/entry.h)
// - Windows では .clap は DLL そのもの。ホストは DLL のパスをプラグインに渡す（macOS ではバンドルのパス）。
//   (https://github.com/free-audio/clap/blob/main/include/clap/entry.h)

// ---- ファクトリープリセット: CommonAppDataFolder\VST3 Presets\Example Audio\Example Synth
// - プリセットのフォルダー（優先順）: Documents\VST3 Presets\<会社>\<プラグイン>（ユーザー自身のもの、書き込み可）
//   、%APPDATA%\VST3 Presets\...（ファクトリー、このユーザー）、%PROGRAMDATA%\VST3 Presets\...（ファクトリー、全ユ
//   ーザー）、ホストのフォルダー。インストーラーはファクトリープリセットをファクトリーのフォルダーに入れ、Documents
//   はユーザーに任せる。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Preset+Locations.html)
// - 会社とプラグインのフォルダー名では、"\*?/:<>| の各文字を _ にする。
//   (https://steinbergmedia.github.io/vst3_dev_portal/pages/Technical+Documentation/Locations+Format/Preset+Locations.html)
const factoryPresets = FACTORY_PRESETS === undefined ? { directories: {}, components: {} }
  : importDirectory(FACTORY_PRESETS, { directory: "FactoryPresetsFolder", feature: "Vst3", prefix: "FactoryPresets" });

// ---- vcruntime (extras/vcredist/knowledge/vcredist.json)
// - プラグインがインポートする DLL を、Windows は名前だけで読み込むときと同じように探す。ホストがプラグインをフルパ
//   スで読み込んでも同じで、探すのはホストのフォルダー、システムのフォルダー、PATH で、プラグインのフォルダーではな
//   い（ホストが LOAD_WITH_ALTERED_SEARCH_PATH か LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR で読み込めば別だが、ホストはそれ
//   を約束しない）。プラグインの隣に置いた DLL はふつう見つからない。
//   (https://learn.microsoft.com/en-us/windows/win32/dlls/dynamic-link-library-search-order)
// - そのため、プラグインでは VC++ ランタイムをアプリローカルにできない。静的リンク（/MT）するか、再頒布パッケージを
//   前提条件として確かめる（per-machine のパッケージ）。自分のほかの DLL は、静的リンクするか、プラグインのフォルダ
//   ーから自分で読み込む（フルパスで LoadLibraryEx、または AddDllDirectory の後で遅延読み込み）。
//   (https://learn.microsoft.com/en-us/windows/win32/dlls/dynamic-link-library-search-order)
// 使う: static, prerequisite-check
// 避ける: app-local

// ---- 出荷の前に
// - VST3 バンドルに、パッケージの各アーキテクチャの DLL がバンドルと同じ名前である。
// - フォルダーではなくファイルの .vst3 は非推奨の形。バンドルをビルドする。
// - moduleinfo.json は VST SDK 3.7.8 から Contents\Resources にあり、Contents ではない。
// - 各 DLL は、そのフォルダーとパッケージのアーキテクチャ向けにビルドされている（x86_64-win には x64 の DLL、arm64x
//   -win には Arm64X の DLL）。
// - VC++ ランタイムの DLL をインポートするプラグインは、PC に再頒布パッケージが要る。ランタイムを静的リンクするか、
//   前提条件チェックを入れる（extras/vcredist）。
// - パッケージの（Windows のではない）DLL をインポートするプラグインは、ふつうそれを見つけられない。自分で読み込む
//   か、静的リンクする。

export default defineProduct({
  product: {
    name: "Example Synth",
    manufacturer: "Example Audio",
    version: "1.0.0",
    upgradeCode: "{A346A02F-24F6-4A02-881F-1CA089712D20}", // この GUID は変えない: 版どうしをつなぐもの
    scope: "perMachine",
  },
  directories: {
    Vst3Folder: { parent: "CommonFiles64Folder", name: "VST3" },
    Vst3Bundle: { parent: "Vst3Folder", name: "Example Synth.vst3" },
    ClapFolder: { parent: "CommonFiles64Folder", name: "CLAP" },
    VST3PresetsFolder: { parent: "CommonAppDataFolder", name: "VST3 Presets" },
    ExampleAudioFolder: { parent: "VST3PresetsFolder", name: "Example Audio" },
    FactoryPresetsFolder: { parent: "ExampleAudioFolder", name: "Example Synth" },
    ...vst3.directories,
    ...vst3File1.directories,
    ...vst3File2.directories,
    ...factoryPresets.directories,
  },
  features: {
    Vst3: { title: "VST3" },
    Clap: { title: "CLAP" },
  },
  components: {
    ...vst3.components,
    ...vst3File1.components,
    ...vst3File2.components,
    Clap: { directory: "ClapFolder", feature: "Clap", file: { source: CLAP_FILE, name: "Example Synth.clap" } },
    ...factoryPresets.components,
  },
});
