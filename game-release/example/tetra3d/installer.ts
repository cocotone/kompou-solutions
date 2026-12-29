// StarTetra（tetra3d）を、Windows 用の MSI と macOS 用の pkg / dmg にする定義。
import { defineProduct, env, importDirectory, shortcutComponent, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

// dist/ の中身を、ファイルの数に関係なくそのまま入れる
const game = importDirectory(mac ? "dist/mac/StarTetra.app" : "dist/windows", { directory: "APP", feature: "Main", prefix: "Game" });

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { APP: { parent: "MacApplicationsFolder", name: "StarTetra.app" } }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "StarTetra" },
      MENU: { parent: "ProgramMenuFolder", name: "StarTetra" },
    };
const components: { [id: string]: ComponentSpec<string, "Main"> } = { ...game.components };
if (!mac) {
  components.Menu = shortcutComponent({
    directory: "MENU",
    feature: "Main",
    registryKey: "Software\\kompou-solutions samples\\StarTetra",
    shortcuts: [{ name: "StarTetra", target: "[APP]StarTetra.exe", workingDirectory: "APP" }],
  });
}

export default defineProduct({
  product: {
    name: "StarTetra",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{0310509E-9BF8-41E1-9CE4-75DC950C5B9E}",
  },
  directories: { ...directories, ...game.directories },
  features: { Main: { title: "StarTetra", allowAbsent: false } },
  components,
  ui: mac ? undefined : { dialogs: "folder", installDirectory: "APP" },
  macos: {
    pkg: { identifier: "com.example.startetra.pkg", minimumSystemVersion: "13.0" },
    dmg: { volumeName: "StarTetra" },
  },
});
