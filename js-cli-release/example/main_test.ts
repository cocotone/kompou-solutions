import { summarize } from "./main.ts";

Deno.test("見出し行を除いて数える", () => {
  const r = summarize("a,b\n1,2\n3,4\n");
  if (r.rows !== 2 || r.columns !== 2) throw new Error(JSON.stringify(r));
});
