// StarGo（Ebitengine）を、Windows 用の MSI と macOS 用の pkg / dmg にする定義。
import { defineProduct, env, importDirectory, shortcutComponent, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

// dist/ の中身を、ファイルの数に関係なくそのまま入れる
const game = importDirectory(mac ? "dist/mac/StarGo.app" : "dist/windows", { directory: "APP", feature: "Main", prefix: "Game" });

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { APP: { parent: "MacApplicationsFolder", name: "StarGo.app" } }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "StarGo" },
      MENU: { parent: "ProgramMenuFolder", name: "StarGo" },
    };
const components: { [id: string]: ComponentSpec<string, "Main"> } = { ...game.components };
if (!mac) {
  components.Menu = shortcutComponent({
    directory: "MENU",
    feature: "Main",
    registryKey: "Software\\kompou-solutions samples\\StarGo",
    shortcuts: [{ name: "StarGo", target: "[APP]StarGo.exe", workingDirectory: "APP" }],
  });
}

export default defineProduct({
  product: {
    name: "StarGo",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{68CC0B0B-F131-4350-B1D7-F67A46F84680}",
  },
  directories: { ...directories, ...game.directories },
  features: { Main: { title: "StarGo", allowAbsent: false } },
  components,
  ui: mac ? undefined : { dialogs: "folder", installDirectory: "APP" },
  macos: {
    pkg: { identifier: "com.example.stargo.pkg", minimumSystemVersion: "13.0" },
    dmg: { volumeName: "StarGo" },
  },
});
