// StarLua（LÖVE）を、Windows 用の MSI と macOS 用の pkg / dmg にする定義。
import { defineProduct, env, importDirectory, shortcutComponent, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

// dist/ の中身を、ファイルの数に関係なくそのまま入れる
const game = importDirectory(mac ? "dist/mac/StarLua.app" : "dist/windows", { directory: "APP", feature: "Main", prefix: "Game" });

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { APP: { parent: "MacApplicationsFolder", name: "StarLua.app" } }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "StarLua" },
      MENU: { parent: "ProgramMenuFolder", name: "StarLua" },
    };
const components: { [id: string]: ComponentSpec<string, "Main"> } = { ...game.components };
if (!mac) {
  components.Menu = shortcutComponent({
    directory: "MENU",
    feature: "Main",
    registryKey: "Software\\kompou-solutions samples\\StarLua",
    shortcuts: [{ name: "StarLua", target: "[APP]StarLua.exe", workingDirectory: "APP" }],
  });
}

export default defineProduct({
  product: {
    name: "StarLua",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{F4B7689B-0B2E-49E6-A076-115D5E002D15}",
  },
  directories: { ...directories, ...game.directories },
  features: { Main: { title: "StarLua", allowAbsent: false } },
  components,
  ui: mac ? undefined : { dialogs: "folder", installDirectory: "APP" },
  macos: {
    pkg: { identifier: "com.example.starlua.pkg", minimumSystemVersion: "13.0" },
    dmg: { volumeName: "StarLua" },
  },
});
