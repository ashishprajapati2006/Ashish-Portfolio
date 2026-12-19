import { spawn } from "node:child_process";
const start = (cwd, args) =>
  spawn(process.execPath, args, { cwd, stdio: "inherit" });
const api = start("backend", [
  "--env-file-if-exists=.env",
  "--env-file-if-exists=.env.local",
  "--watch",
  "--experimental-strip-types",
  "src/server.ts",
]);
const web = start("frontend", [
  "node_modules/next/dist/bin/next",
  "dev",
  "--webpack",
  "-p",
  "3000",
]);
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const p of [api, web]) if (p.exitCode === null) p.kill("SIGTERM");
}
for (const p of [api, web]) p.on("exit", (code) => stop(code ?? 1));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
