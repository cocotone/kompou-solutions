// 移行元になる「既存の MSI」の代わりを作る定義。移行の手順では、MSI だけがある状態から始める。
import { defineProduct } from "kompou";

export default defineProduct({
  product: {
    name: "Legacy Suite",
    manufacturer: "kompou-solutions samples",
    version: "3.2.0",
    upgradeCode: "{1CF23780-2ABE-4910-9D61-718CA11149B5}",
  },
  directories: { INSTALLFOLDER: { parent: "ProgramFiles64Folder", name: "Legacy Suite" } },
  features: { Main: { title: "Legacy Suite" } },
  components: {
    Readme: { directory: "INSTALLFOLDER", feature: "Main", file: "payload/readme.txt" },
    Settings: { directory: "INSTALLFOLDER", feature: "Main", file: "payload/app.ini", neverOverwrite: true },
    Registry: {
      directory: "INSTALLFOLDER",
      feature: "Main",
      registry: [{ root: "HKLM", key: "Software\\Legacy Suite", name: "InstallDir", value: "[INSTALLFOLDER]" }],
    },
  },
});
