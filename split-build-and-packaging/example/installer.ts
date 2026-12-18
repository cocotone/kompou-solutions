// 各 OS でビルドしたもの（dist/）を受け取り、MSI / pkg / dmg にする。
import { defineProduct, env, importDirectory, target, type DirectorySpec } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";

const app = mac
  ? importDirectory("dist/macos/Signboard.app", { directory: "APP", feature: "Main", prefix: "App" })
  : importDirectory("dist/windows", { directory: "APP", feature: "Main", prefix: "App" });

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { APP: { parent: "MacApplicationsFolder", name: "Signboard.app" } }
  : { APP: { parent: "ProgramFiles64Folder", name: "Signboard" } };

export default defineProduct({
  product: {
    name: "Signboard",
    manufacturer: "kompou-solutions samples",
    version: env("APP_VERSION", "1.0.0") as Version,
    upgradeCode: "{C4DB8855-6EB1-49E1-9E68-F1DBC07214D4}",
  },
  directories: { ...directories, ...app.directories },
  features: { Main: { title: "Signboard", allowAbsent: false } },
  components: app.components,
  // 何に署名するか。誰の鍵で署名するかは signing/ の JSON に書く
  signing: { description: "Signboard", url: "https://example.com/signboard" },
  macos: { pkg: { identifier: "com.example.signboard.pkg", minimumSystemVersion: "12.0" } },
});
