// 顧客ごとの設定（CUSTOMER_CONFIG）を差し込んで、エージェントの MSI / pkg を作る定義。
import { defineProduct, env, target, type ComponentSpec, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";
const config = env("CUSTOMER_CONFIG");
if (!config) throw new Error("環境変数 CUSTOMER_CONFIG がない。generate.sh から実行する");

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? {
      APP: { parent: "MacApplicationSupportFolder", name: "Example Agent" },
      DATA: { parent: "MacApplicationSupportFolder", name: "Example Agent" },
      DAEMONS: { parent: "MacLaunchDaemonsFolder", name: "." },
    }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "Example Agent" },
      DATA: { parent: "CommonAppDataFolder", name: "Example Agent" },
    };

const agent: { [id: string]: ComponentSpec<string, string> } = mac
  ? {
      Agent: { directory: "APP", feature: "Agent", file: "dist/macos/example-agent" },
      Daemon: { directory: "DAEMONS", feature: "Agent", file: "macos/com.example.agent.plist" },
    }
  : {
      Agent: {
        directory: "APP",
        feature: "Agent",
        file: "dist/windows/example-agent.exe",
        services: [
          {
            name: "ExampleAgent",
            displayName: "Example Agent",
            description: "Sample agent of kompou-solutions",
            start: "auto",
            account: "NT AUTHORITY\\LocalService", // 必要最小限の権限で動かす
          },
        ],
      },
      // 設定のフォルダー：管理者とエージェントだけが読める
      DataFolder: {
        directory: "DATA",
        feature: "Agent",
        createFolders: [{ directory: "DATA", permissions: "D:PAI(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1200a9;;;LS)" }],
      },
    };

export default defineProduct({
  product: {
    name: "Example Agent",
    manufacturer: "kompou-solutions samples",
    version: env("AGENT_VERSION", "1.0.0") as Version,
    // 全顧客で共通。顧客ごとに変えると、共通の手順でアップグレードできなくなる
    upgradeCode: "{713E2AB7-C4B7-4613-84AE-FC3B9E0CEA86}",
    scope: "perMachine",
  },
  directories,
  features: { Agent: { title: "Example Agent", allowAbsent: false } },
  components: {
    ...agent,
    Config: { directory: "DATA", feature: "Agent", file: { source: config, name: "agent.json" } },
  },
  macos: {
    pkg: {
      identifier: "com.example.agent",
      minimumSystemVersion: "13.0",
      postinstall: "macos/scripts/postinstall",
      uninstaller: { script: "macos/scripts/uninstall" },
    },
  },
});
