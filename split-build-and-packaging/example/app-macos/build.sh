#!/bin/sh
# macOS の runner で動かす。dist/macos/Signboard.app を作る。
set -e
cd "$(dirname "$0")"
app=../dist/macos/Signboard.app/Contents
rm -rf ../dist/macos; mkdir -p "$app/MacOS"
for arch in arm64 x86_64; do
  swiftc -O -target "$arch-apple-macos12.0" main.swift -o "$app/MacOS/Signboard-$arch"
done
lipo -create "$app"/MacOS/Signboard-* -output "$app/MacOS/Signboard"
rm "$app"/MacOS/Signboard-*
cp Info.plist "$app/Info.plist"
