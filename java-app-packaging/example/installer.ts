// Java アプリ（jar）と、アプリ専用の Java 実行環境を、MSI / pkg / dmg にする。
import { defineProduct, env, importDirectory, target, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const runtime = importDirectory(`dist/${mac ? "macos" : "windows"}/runtime`, { directory: "RUNTIME", feature: "Main", prefix: "Jre" });

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? {
      APP: { parent: "MacApplicationSupportFolder", name: "Ledger" },
      RUNTIME: { parent: "APP", name: "runtime" },
      BIN: { parent: "MacUsrLocalBinFolder", name: "." },
    }
  : {
      APP: { parent: "ProgramFiles64Folder", name: "Ledger" },
      RUNTIME: { parent: "APP", name: "runtime" },
      BIN: { parent: "APP", name: "." },
    };

export default defineProduct({
  product: {
    name: "Ledger",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{E38F3817-09B5-4EEA-950E-19189234191A}",
  },
  directories: { ...directories, ...runtime.directories },
  features: { Main: { title: "Ledger", allowAbsent: false } },
  components: {
    Jar: { directory: "APP", feature: "Main", file: "dist/ledger.jar" },
    Launcher: {
      directory: "BIN",
      feature: "Main",
      file: mac ? "launcher/ledger" : "launcher/ledger.cmd",
      environment: mac ? undefined : [{ name: "PATH", value: "[APP]", part: "last" }],
    },
    ...runtime.components,
  },
  macos: {
    pkg: {
      identifier: "com.example.ledger",
      minimumSystemVersion: "12.0",
      hostArchitectures: ["arm64"], // 同梱する Java が Apple シリコン用のため
    },
  },
});
