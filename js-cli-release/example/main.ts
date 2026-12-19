// CSV の行数と列数を数える小さな CLI。
const VERSION = "1.0.0";

export function summarize(csv: string): { rows: number; columns: number } {
  const lines = csv.split(/\r?\n/).filter((l) => l !== "");
  return { rows: Math.max(lines.length - 1, 0), columns: lines[0]?.split(",").length ?? 0 };
}

if (import.meta.main) {
  const [arg] = Deno.args;
  if (!arg || arg === "--version") {
    console.log(`csvstat ${VERSION} (${Deno.build.target})`);
  } else {
    const { rows, columns } = summarize(await Deno.readTextFile(arg));
    console.log(`${arg}: ${rows} rows, ${columns} columns`);
  }
}
