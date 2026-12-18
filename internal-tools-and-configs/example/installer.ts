// VPN 設定、証明書、フォント、社内ツールを、1 つの定義から MSI / pkg / dmg にする。
//
// 配るものと機能の分け方は共通。違うのはインストール先と、Windows だけの仕組み（PATH、フォントの登録）。
import { defineProduct, env, importDirectory, target, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

// インストール先。大もとの 2 つだけが OS ごとに違う
const roots: { [id: string]: DirectorySpec<string> } = mac
  ? {
      DATA: { parent: "MacApplicationSupportFolder", name: "Example Corp" }, // /Library/Application Support/Example Corp
      TOOLS: { parent: "MacUsrLocalBinFolder", name: "." }, // /usr/local/bin
    }
  : {
      DATA: { parent: "CommonAppDataFolder", name: "Example Corp" }, // C:\ProgramData\Example Corp
      TOOLS: { parent: "ProgramFiles64Folder", name: "Example Corp Tools" },
    };
const directories: { [id: string]: DirectorySpec<string> } = {
  ...roots,
  VPN: { parent: "DATA", name: "vpn" },
  CERTS: { parent: "DATA", name: "certs" },
};

const tools = importDirectory(`payload/tools/${mac ? "macos" : "windows"}`, { directory: "TOOLS", feature: "Tools", prefix: "Tool" });

export default defineProduct({
  product: {
    name: "Example Corp IT Settings",
    manufacturer: "Example Corp",
    version: env("SETTINGS_VERSION", "1.0.0") as Version,
    upgradeCode: "{541CDA2D-4184-4271-9857-6DECC699488C}",
    scope: "perMachine",
  },
  directories,
  features: {
    Settings: { title: "VPN settings and certificate", allowAbsent: false },
    Fonts: { title: "Corporate font" },
    Tools: { title: "it-check command" },
  },
  components: {
    VpnProfile: { directory: "VPN", feature: "Settings", file: "payload/vpn/example-vpn.ovpn" },
    Proxy: { directory: "VPN", feature: "Settings", file: "payload/vpn/proxy.json" },
    // 証明書ファイルを置くだけで、OS に信頼させることはしない（README の「証明書について」を参照）
    RootCa: { directory: "CERTS", feature: "Settings", file: "payload/certs/example-root-ca.crt" },
    Font: {
      directory: mac ? "MacFontsFolder" : "FontsFolder",
      feature: "Fonts",
      // Windows では、フォントとして登録する指定が要る。macOS は置くだけでよい
      file: mac ? "payload/fonts/kompou-sample.ttf" : { source: "payload/fonts/kompou-sample.ttf", font: true },
    },
    ...tools.components,
    ...(mac
      ? {}
      : {
          ToolsPath: {
            directory: "TOOLS",
            feature: "Tools",
            registry: [{ root: "HKMU" as const, key: "Software\\Example Corp\\IT Settings", name: "ToolsDir", value: "[TOOLS]" }],
            environment: [{ name: "PATH", value: "[TOOLS]", part: "last" as const }],
          },
        }),
  },
  macos: {
    pkg: { identifier: "com.example.it-settings", minimumSystemVersion: "11.0" },
    dmg: { volumeName: "Example Corp IT Settings" },
  },
});
