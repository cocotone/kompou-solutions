// dist/ に集めたバイナリを、MSI / pkg / dmg にする。どの OS の runner でも同じ定義を使う。
import { defineProduct, env, target, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { BIN: { parent: "MacUsrLocalBinFolder", name: "." } }
  : { BIN: { parent: "ProgramFiles64Folder", name: "Relay" } };

export default defineProduct({
  product: {
    name: "Relay",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION") as Version,
    upgradeCode: "{269A6510-2E9D-4937-8F0B-45769BB391CA}",
  },
  directories,
  features: { Main: { title: "Relay", allowAbsent: false } },
  components: {
    App: {
      directory: "BIN",
      feature: "Main",
      file: mac ? "dist/macos/relay" : "dist/windows/relay.exe",
      environment: mac ? undefined : [{ name: "PATH", value: "[BIN]", part: "last" }],
    },
  },
  macos: { pkg: { identifier: "com.example.relay", minimumSystemVersion: "12.0" } },
});
