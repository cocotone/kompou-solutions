#!/bin/sh
# プラグインの代わりのダミーを windows/build と macos/build に作る。
# 形だけのファイルで、DAW では読み込めない。本物を使うときは、同じ場所に自分のプラグインを置く。
set -e
cd "$(dirname "$0")"
name="Example Synth"
rm -rf windows/build macos/build
mkdir -p "windows/build/$name.vst3/Contents/x86_64-win" windows/build/presets macos/build/presets
echo "dummy VST3 (Windows)" > "windows/build/$name.vst3/Contents/x86_64-win/$name.vst3"
echo "dummy CLAP (Windows)" > "windows/build/$name.clap"
for b in vst3 component; do
  c="macos/build/$name.$b/Contents"
  mkdir -p "$c/MacOS"
  echo "dummy $b (macOS)" > "$c/MacOS/$name"
  cat > "$c/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.example.synth.$b</string>
<key>CFBundleExecutable</key><string>$name</string>
<key>CFBundlePackageType</key><string>BNDL</string>
<key>CFBundleVersion</key><string>1.0.0</string>
</dict></plist>
P
done
echo "dummy preset" | tee windows/build/presets/Init.vstpreset > macos/build/presets/Init.vstpreset
