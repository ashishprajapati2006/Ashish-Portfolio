import { Pool } from "pg";
import fs from "node:fs";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL first");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(fs.readFileSync("migrations/001.sql", "utf8"));
  console.log("Schema ready");
} finally {
  await pool.end();
}
