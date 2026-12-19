// ビルド済みのアプリと会社の設定を、MDM で配る MSI / pkg / dmg に包み直す。
// アプリ（vendor/）には手を加えない。
import { defineProduct, env, importDirectory, shortcutComponent, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const app = mac
  ? importDirectory("vendor/macos/Vendor Viewer.app", { directory: "APP", feature: "Main", prefix: "App" })
  : importDirectory("vendor/windows", { directory: "APP", feature: "Main", prefix: "App" });

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? {
      APP: { parent: "MacApplicationsFolder", name: "Vendor Viewer.app" },
      CONFIG: { parent: "MacApplicationSupportFolder", name: "Vendor Viewer" },
    }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "Vendor Viewer" },
      CONFIG: { parent: "CommonAppDataFolder", name: "Vendor Viewer" },
      MENU: { parent: "ProgramMenuFolder", name: "Vendor Viewer" },
    };

// Windows だけのもの：スタートメニューと、MDM の検出規則に使えるレジストリ値
const windowsOnly: { [id: string]: ComponentSpec<string, string> } = mac
  ? {}
  : {
      Menu: shortcutComponent({
        directory: "MENU",
        feature: "Main",
        registryKey: "Software\\Example Corp\\Vendor Viewer",
        shortcuts: [{ name: "Vendor Viewer", target: { file: "App_VendorViewer.exe" } }],
      }),
      Detection: {
        directory: "APP",
        feature: "Main",
        registry: [{ root: "HKLM", key: "Software\\Example Corp\\Packages\\Vendor Viewer", name: "Version", value: "[ProductVersion]" }],
      },
    };

export default defineProduct({
  product: {
    name: "Vendor Viewer (Example Corp)",
    manufacturer: "Example Corp IT",
    version: env("PACKAGE_VERSION", "4.2.0") as Version,
    upgradeCode: "{D90B19C2-DAF8-48E7-BFB5-CF08335C7F24}",
    scope: "perMachine", // MDM は管理者権限で端末全体に入れる
  },
  directories: { ...directories, ...app.directories },
  features: { Main: { title: "Vendor Viewer", allowAbsent: false } },
  components: {
    ...app.components,
    Config: { directory: "CONFIG", feature: "Main", file: "config/config.json" },
    ...windowsOnly,
  },
  macos: {
    pkg: { identifier: "com.example.it.vendorviewer", minimumSystemVersion: "12.0" },
    dmg: { volumeName: "Vendor Viewer" },
  },
});
