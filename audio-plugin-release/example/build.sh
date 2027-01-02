#!/usr/bin/env bash
# プラクティス（定番の入れ方の定義集）から作った定義で、プラグインのインストーラーを作る。
. "$(dirname "$0")/../../scripts/lib.sh"
begin audio-plugin-release
step "ダミーのプラグインを用意" ./make-dummy-plugins.sh

pack msi out/example-synth.msi windows/installer.ts
for t in pkg dmg; do pack "$t" out/example-synth.$t macos/installer.ts; done
common='C:\Program Files\Common Files'
expect_path out/example-synth.msi "$common\\VST3\\Example Synth.vst3\\Contents\\x86_64-win\\Example Synth.vst3"
expect_path out/example-synth.msi "$common\\CLAP\\Example Synth.clap"
expect_path out/example-synth.msi 'C:\ProgramData\VST3 Presets\Example Audio\Example Synth\Init.vstpreset'
expect_path out/example-synth.pkg '/Library/Audio/Plug-Ins/VST3/Example Synth.vst3/Contents/Info.plist'
expect_path out/example-synth.pkg '/Library/Audio/Plug-Ins/Components/Example Synth.component/Contents/Info.plist'
expect_path out/example-synth.pkg '/Library/Audio/Presets/Example Audio/Example Synth/Init.vstpreset'
