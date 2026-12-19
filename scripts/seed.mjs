import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { buildSync } = require("esbuild");
const bundle = buildSync({
  entryPoints: ["frontend/src/data/site.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { initial, opportunities, pages } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
const file = "backend/src/database/defaults.json";
const content =
  JSON.stringify({ initial, opportunities, pages }, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== content)
    throw Error("Run npm run seed after changing default content");
} else fs.writeFileSync(file, content);
