import { app } from "./app.ts";
import { persistent, production } from "./config.ts";
import { close, query } from "./database/store.ts";
if (persistent)
  try {
    await query("SELECT version FROM ap_site WHERE id=1");
  } catch {
    throw Error(
      "Database unavailable. Check DATABASE_URL and run npm run migrate.",
    );
  }
const port = Number(process.env.PORT || 5000);
const server = app.listen(port, production ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("Portfolio API listening on " + port),
);
server.requestTimeout = 30000;
function shutdown() {
  server.close(async () => {
    await close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 12000).unref();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
