// Rust の CLI を、Windows 用の MSI にする定義。
import { defineProduct, env } from "kompou";

type Version = `${number}.${number}.${number}`;

export default defineProduct({
  product: {
    name: "Greet CLI",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION") as Version, // build.sh が Cargo.toml から渡す
    // 製品を見分ける番号。最初に `kompou guid` で作り、以後は変えない
    upgradeCode: "{D802908B-AA95-4512-8C2E-DFCB6837C243}",
  },
  majorUpgrade: { downgradeErrorMessage: "A newer version of [ProductName] is already installed." },
  directories: {
    INSTALLFOLDER: { parent: "ProgramFiles64Folder", name: "Greet CLI" },
  },
  features: { Main: { title: "Greet CLI", allowAbsent: false } },
  components: {
    App: {
      directory: "INSTALLFOLDER",
      feature: "Main",
      file: env("APP_EXE"),
      // インストール先を PATH に追加する。アンインストールすると元に戻る
      environment: [{ name: "PATH", value: "[INSTALLFOLDER]", part: "last" }],
    },
  },
  ui: { dialogs: "folder", license: "assets/license.txt", installDirectory: "INSTALLFOLDER" },
});
