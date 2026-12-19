import type { Pool } from "pg";
import { persistent } from "../config.ts";
import type { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import defaults from "./defaults.json" with { type: "json" };
import { dirname } from "node:path";
const { initial } = defaults;
type Site = typeof initial;
const state = globalThis as typeof globalThis & {
  apPool?: Pool;
  apLocal?: DatabaseSync;
};
export async function close() {
  await state.apPool?.end();
  state.apLocal?.close();
}
export async function query<T = Record<string, string>>(
  sql: string,
  args: (string | number | Buffer)[] = [],
): Promise<T[]> {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    state.apPool ??= new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      connectionTimeoutMillis: 5000,
    });
    return (await state.apPool.query(sql, args)).rows;
  }
  if (!persistent) throw Error("Storage disabled");
  const { DatabaseSync } = await import("node:sqlite");
  if (!state.apLocal) {
    const path = process.env.SQLITE_PATH || ".local/site.sqlite";
    fs.mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(path);
    db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;" +
        fs.readFileSync("migrations/001.sql", "utf8"),
    );
    state.apLocal = db;
  }
  return state.apLocal.prepare(sql.replace(/\$\d+/g, "?")).all(...args) as T[];
}
export async function readSite(): Promise<{ site: Site; version: number }> {
  if (!persistent) return { site: initial, version: 0 };
  const [row] = await query("SELECT * FROM ap_site WHERE id=1");
  return row
    ? { site: JSON.parse(row.body), version: Number(row.version) }
    : { site: initial, version: 0 };
}
