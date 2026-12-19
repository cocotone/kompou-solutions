// Palette を、Windows 用の MSI と macOS 用の pkg / dmg にする定義。
import { defineProduct, env, importDirectory, shortcutComponent, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { APP: { parent: "MacApplicationsFolder", name: "Palette.app" } }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "Palette" },
      MENU: { parent: "ProgramMenuFolder", name: "Palette" },
    };

const bundle = mac ? importDirectory("dist/Palette.app", { directory: "APP", feature: "Main", prefix: "App" }) : undefined;
const components: { [id: string]: ComponentSpec<string, "Main"> } = bundle
  ? bundle.components
  : {
      App: { directory: "APP", feature: "Main", file: { source: "dist/Palette.exe", id: "AppExe" } },
      Menu: shortcutComponent({
        directory: "MENU",
        feature: "Main",
        registryKey: "Software\\kompou-solutions samples\\Palette",
        shortcuts: [{ name: "Palette", target: { file: "AppExe" }, workingDirectory: "APP" }],
      }),
    };

export default defineProduct({
  product: {
    name: "Palette",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{82191503-10C3-490D-95F7-C5F0ACEF6DA9}",
  },
  directories: { ...directories, ...bundle?.directories },
  features: { Main: { title: "Palette", allowAbsent: false } },
  components,
  // 最後の画面に「起動する」のチェックを出す（MSI のみ）
  ui: mac ? undefined : { dialogs: "folder", installDirectory: "APP", launch: { file: "AppExe" } },
  macos: {
    pkg: { identifier: "com.example.palette.pkg", minimumSystemVersion: "12.0" },
    dmg: { volumeName: "Palette" },
  },
});
