import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const types = {
  svg: "image/svg+xml",
  wav: "audio/wav",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
  mjs: "text/javascript",
};
const assets = {};
for (const f of fs.readdirSync("public", { recursive: true })) {
  const file = "public/" + f;
  if (fs.statSync(file).isFile())
    assets["/" + f.replaceAll("\\", "/")] = [
      types[f.split(".").pop()],
      fs.readFileSync(file).toString("base64"),
    ];
}
const bundle = await build({
  entryPoints: ["preview/entry.jsx"],
  define: {
    "process.env.NEXT_PUBLIC_AVATAR_GLB": "undefined",
    "process.env.NODE_ENV": '"production"',
  },
  alias: {
    "next/link": path.resolve("preview/link.jsx"),
    "offline/jsx-runtime": path.resolve("preview/runtime.js"),
  },
  bundle: true,
  jsx: "automatic",
  jsxImportSource: "offline",
  write: false,
  format: "esm",
  minify: true,
  plugins: [
    {
      name: "local",
      setup(b) {
        b.onLoad({ filter: /soundManager\.ts$/ }, ({ path: p }) => ({
          contents: fs
            .readFileSync(p, "utf8")
            .replace("fetch(src)", "fetch(asset(src))"),
          loader: "ts",
        }));
        b.onLoad({ filter: /components[/\\].*tsx$/ }, async ({ path: p }) => {
          let s = fs.readFileSync(p, "utf8");
          s = s
            .replace(
              /['"]\/images\/avatar.webp['"](?=,?\s*\))/g,
              "asset('/images/avatar.webp')",
            )
            .replace(
              /['"]\/pdf.worker.min.mjs['"]/g,
              "asset('/pdf.worker.min.mjs')",
            )
            .replace(
              /getDocument\(\{\s*url:\s*src,?\s*\}\)/g,
              "getDocument({url:asset(src)})",
            );
          s = s.replace(/location.protocol\s*!==\s*['"]file:['"]/g, "false");
          return { contents: s, loader: "tsx" };
        });
      },
    },
  ],
});
const css = fs
  .readdirSync(".next/static/css")
  .filter((x) => x.endsWith(".css"))
  .map((f) => fs.readFileSync(".next/static/css/" + f, "utf8"))
  .join("")
  .replace(
    /url\(\/?_next\/static\/media\/([^)]+)\)/g,
    (_, f) =>
      "url(data:font/woff2;base64," +
      fs.readFileSync(".next/static/media/" + f).toString("base64") +
      ")",
  );
const html =
  '<!doctype html><html lang="en"><head><title>Ashish Prajapati • Portfolio preview</title><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
  css +
  '</style></head><body><div id="root"></div><script>const files=' +
  JSON.stringify(assets) +
  ';const urls={};function asset(k){if(!files[k])return k;const [type,data]=files[k];return urls[k]??=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type}))}</script><script type="module">' +
  bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
fs.writeFileSync("Ashish-Portfolio.html", html);
