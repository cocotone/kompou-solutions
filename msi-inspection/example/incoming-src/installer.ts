// 「社外から届いた MSI」の代わりを作る定義。審査で気づきたい点を、わざと入れてある。
import { defineProduct, env } from "kompou";

type Version = `${number}.${number}.${number}`;
const version = env("V", "1.0.0") as Version;
const second = version !== "1.0.0";

export default defineProduct({
  product: {
    name: "Incoming Tool",
    manufacturer: "Some Vendor",
    version,
    upgradeCode: "{D86B14F4-39F6-42D7-879B-4CCBB2EF702C}",
  },
  directories: { INSTALLFOLDER: { parent: "ProgramFiles64Folder", name: "Incoming Tool" } },
  features: { Main: {} },
  components: {
    Readme: {
      directory: "INSTALLFOLDER",
      feature: "Main",
      file: { source: "payload/readme.txt", id: "Readme" },
      // 2.0.0 で、届いた側が知りたい変更が 3 つ増える：自動起動、ファイアウォールの規則、定期実行
      registry: [
        { root: "HKLM", key: "Software\\Some Vendor\\Incoming Tool", name: "Telemetry", type: "integer", value: 1 },
        ...(second
          ? [{ root: "HKLM" as const, key: "Software\\Microsoft\\Windows\\CurrentVersion\\Run", name: "Incoming Tool", value: "[SystemFolder]cmd.exe /c exit 0" }]
          : []),
      ],
      firewall: second ? [{ name: "Incoming Tool", port: 8443, protocol: "tcp" }] : undefined,
      scheduledTasks: second
        ? [{ name: "Incoming Tool Update", program: "[SystemFolder]cmd.exe", arguments: "/c exit 0", runAs: "system", triggers: [{ daily: { at: "03:00" } }] }]
        : undefined,
    },
  },
});
