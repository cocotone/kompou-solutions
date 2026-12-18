// deno compile で作った単体の実行ファイルを、MSI / pkg / dmg にする。
import { defineProduct, env, target, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { BIN: { parent: "MacUsrLocalBinFolder", name: "." } }
  : { BIN: { parent: "ProgramFiles64Folder", name: "csvstat" } };

export default defineProduct({
  product: {
    name: "csvstat",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{F2345AC0-4EF2-4C9E-B5E0-BDB4568B5F33}",
  },
  directories,
  features: { Main: { title: "csvstat", allowAbsent: false } },
  components: {
    App: {
      directory: "BIN",
      feature: "Main",
      file: mac ? "dist/macos/csvstat" : "dist/windows/csvstat.exe",
      environment: mac ? undefined : [{ name: "PATH", value: "[BIN]", part: "last" }],
    },
  },
  macos: {
    pkg: { identifier: "com.example.csvstat", minimumSystemVersion: "12.0", hostArchitectures: ["arm64"] },
  },
});
