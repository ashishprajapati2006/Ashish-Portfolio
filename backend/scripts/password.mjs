import { randomBytes, scryptSync } from "node:crypto";
const password = randomBytes(24).toString("base64url"),
  salt = randomBytes(16).toString("hex");
console.log("Save this password privately:", password);
console.log(
  "ADMIN_HASH=" + salt + ":" + scryptSync(password, salt, 64).toString("hex"),
);
