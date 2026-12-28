#!/usr/bin/env bash
# 同じゲームを Ebitengine（Go）と LÖVE（Lua）で作り、それぞれ MSI / pkg / dmg にする。
. "$(dirname "$0")/../../scripts/lib.sh"
begin game-release
need go "https://go.dev/dl/"
need curl "LÖVE の配布物の取得に使う"
need zip "ゲームを 1 つのファイルにまとめるのに使う"
need unzip "LÖVE の配布物の展開に使う"
export APP_VERSION=1.0.0
LOVE_CACHE=${LOVE_CACHE_DIR:-$ROOT/.tools/love}

# ---- Ebitengine：exe 1 つにまとまる ----
ebitengine_build() {
  local a f=ebitengine
  rm -rf $f/dist $f/build; mkdir -p $f/build $f/dist/windows $f/dist/mac/StarGo.app/Contents/{MacOS,Resources}
  # -H=windowsgui：起動したときに、黒い画面（コンソール）を出さない
  go_build $f windows amd64 $f/dist/windows/StarGo.exe "-H=windowsgui -X main.version=$APP_VERSION"
  for a in amd64 arm64; do go_build $f darwin $a $f/build/$a "-X main.version=$APP_VERSION"; done
  make_universal $f/dist/mac/StarGo.app/Contents/MacOS/StarGo $f/build/amd64 $f/build/arm64
  cp $f/Info.plist $f/dist/mac/StarGo.app/Contents/
  # 使っているライブラリの使用許諾を集める（配布するときに必要）
  (cd $f && for a in windows darwin; do CGO_ENABLED=0 GOOS=$a go list -deps -f '{{with .Module}}{{if not .Main}}{{.Path}}	{{.Dir}}{{end}}{{end}}' .; done) | sort -u |
    while IFS=$'\t' read -r path dir; do printf '==== %s ====\n\n' "$path"; cat "$dir"/LICENSE*; echo; done > $f/build/licenses.txt
  cp $f/build/licenses.txt $f/dist/windows/
  cp $f/build/licenses.txt $f/dist/mac/StarGo.app/Contents/Resources/
}

# ---- LÖVE：公式の配布物に、ゲームを組み込む。コンパイルはしない ----
love_assemble() {
  local f=love app=love/dist/mac/StarLua.app win=love/build/love-11.5-win64
  rm -rf $f/dist $f/build; mkdir -p $f/build $f/dist/windows $f/dist/mac
  unzip -q "$LOVE_CACHE/love-11.5-win64.zip" -d $f/build
  unzip -q "$LOVE_CACHE/love-11.5-macos.zip" -d $f/build
  (cd $f/game && zip -qrX ../build/game.love .)
  # Windows：love.exe の後ろにゲームをつなげる。DLL は隣に置く
  cat $win/love.exe $f/build/game.love > $f/dist/windows/StarLua.exe
  cp $win/*.dll $win/license.txt $f/dist/windows/
  # Mac：.app の中にゲームを入れ、名前と識別子を自分のものに変える
  mv $f/build/love.app $app
  mv $app/Contents/MacOS/love $app/Contents/MacOS/StarLua
  cp $f/build/game.love $app/Contents/Resources/
  cp $f/Info.plist $app/Contents/
}

step "StarGo をビルド（go build：Windows、macOS の Intel と Apple シリコン）" ebitengine_build
step "LÖVE の配布物を用意（初回はダウンロード）" ./love/fetch-love.sh "$LOVE_CACHE"
step "StarLua を組み立てる" love_assemble

for g in ebitengine:StarGo love:StarLua; do
  dir=${g%:*} name=${g#*:}
  for t in msi pkg dmg; do pack $t out/$name-$APP_VERSION.$t $dir/installer.ts; done
  expect_path out/$name-$APP_VERSION.msi "C:\\Program Files\\$name\\$name.exe"
  expect_path out/$name-$APP_VERSION.pkg "/Applications/$name.app/Contents/MacOS/$name"
done
for d in love.dll SDL2.dll lua51.dll; do expect_path out/StarLua-$APP_VERSION.msi "C:\\Program Files\\StarLua\\$d"; done
expect_path out/StarLua-$APP_VERSION.pkg /Applications/StarLua.app/Contents/Resources/game.love

[ "$HOST_OS" = macOS ] || exit 0
# pkg から取り出したゲームが元と同じで、実際に画面を出せるかを確かめる（短い間、画面が開く）
for g in ebitengine:StarGo love:StarLua; do
  dir=${g%:*} name=${g#*:}
  extract_pkg out/$name-$APP_VERSION.pkg out/root-$name
  app=out/root-$name/Applications/$name.app
  [ "$(cd $dir/dist/mac/$name.app && find . -type l | sort)" = "$(cd $app && find . -type l | sort)" ] || die "$name.app の中のリンクが、元と違う"
  lipo -archs $app/Contents/MacOS/$name
  said=$($app/Contents/MacOS/$name --selftest) || die "$name が起動しない"
  echo "$said"
  grep -q "^${name} ${APP_VERSION}：" <<<"$said" || die "$name の自己診断の結果が、想定と違う"
done
