// どの CLI ツールにも使える共通の定義。製品ごとの値は to-installer.sh が環境変数で渡す。
import { defineProduct, env, target, type DirectorySpec, type Guid } from "kompou";

type Version = `${number}.${number}.${number}`;
const mac = target() !== "msi";
// 値が渡されていなければ、分かりやすいエラーで止める
const required = (key: string): string => {
  const value = env(key);
  if (!value) throw new Error(`環境変数 ${key} がない。to-installer.sh から実行する`);
  return value;
};
const name = required("TOOL_NAME");

const directories: { [id: string]: DirectorySpec<string> } = mac
  ? { BIN: { parent: "MacUsrLocalBinFolder", name: "." } }
  : { BIN: { parent: "ProgramFiles64Folder", name } };

export default defineProduct({
  product: {
    name,
    manufacturer: required("TOOL_MANUFACTURER"),
    version: required("TOOL_VERSION") as Version,
    description: env("TOOL_DESCRIPTION", name),
    upgradeCode: required("TOOL_UPGRADE_CODE") as Guid,
  },
  directories,
  features: { Main: { title: name, allowAbsent: false } },
  components: {
    Tool: {
      directory: "BIN",
      feature: "Main",
      file: required("TOOL_BINARY"),
      environment: mac ? undefined : [{ name: "PATH", value: "[BIN]", part: "last" }],
    },
  },
  macos: { pkg: { identifier: required("TOOL_IDENTIFIER"), minimumSystemVersion: "12.0" } },
});
