// Memo を、Windows 用の MSI と macOS 用の pkg / dmg にする定義。
import { defineProduct, env, importDirectory, shortcutComponent, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { APP: { parent: "MacApplicationsFolder", name: "Memo.app" } }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "Memo" },
      MENU: { parent: "ProgramMenuFolder", name: "Memo" },
    };

const bundle = mac ? importDirectory("dist/Memo.app", { directory: "APP", feature: "Main", prefix: "App" }) : undefined;
const components: { [id: string]: ComponentSpec<string, "Main"> } = bundle
  ? bundle.components
  : {
      App: { directory: "APP", feature: "Main", file: { source: "dist/Memo.exe", id: "AppExe" } },
      Menu: shortcutComponent({
        directory: "MENU",
        feature: "Main",
        registryKey: "Software\\kompou-solutions samples\\Memo",
        shortcuts: [{ name: "Memo", target: { file: "AppExe" }, workingDirectory: "APP" }],
      }),
    };

export default defineProduct({
  product: {
    name: "Memo",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{4D469557-25E6-4E26-B162-48778DC5E38A}",
  },
  directories: { ...directories, ...bundle?.directories },
  features: { Main: { title: "Memo", allowAbsent: false } },
  components,
  icons: mac ? undefined : { "memo.ico": "src-tauri/icons/icon.ico" },
  arp: mac ? undefined : { icon: "memo.ico" }, // 「アプリと機能」に出るアイコン
  // 最後の画面に「起動する」のチェックを出す（MSI のみ）
  ui: mac ? undefined : { dialogs: "folder", installDirectory: "APP", launch: { file: "AppExe" } },
  macos: {
    pkg: { identifier: "com.example.memo-sample.pkg", minimumSystemVersion: "12.0" },
    dmg: { volumeName: "Memo" },
  },
});
