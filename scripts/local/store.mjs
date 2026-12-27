/**
 * Where the local backend keeps its data between runs: the database, uploaded
 * files and the key that signs logins. The folder is ignored by git.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { openDatabase, readSchema } from "./database.mjs";
import { hashPassword, newSecret, useSecret } from "./jwt.mjs";
import { seed } from "./seed.mjs";

const hash = (text) => createHash("sha256").update(text).digest("hex");

/** Same calls as the Map used in memory, but each file is on disk under a safe name. */
function diskFiles(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const at = (key) => path.join(dir, hash(key));
  return {
    has: (key) => fs.existsSync(at(key)),
    get: (key) => (fs.existsSync(at(key)) ? fs.readFileSync(at(key)) : undefined),
    set: (key, data) => fs.writeFileSync(at(key), data),
    delete: (key) => fs.rmSync(at(key), { force: true }),
  };
}

export async function openStore(dir) {
  if (!dir) {
    const db = await openDatabase();
    await seed(db, { hashPassword });
    return { db, files: new Map() };
  }

  // The note is written last, so a first start that was cut short is simply done again.
  const note = path.join(dir, "ready.json");
  const isNew = !fs.existsSync(note);
  if (isNew) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  const db = await openDatabase({ dir: path.join(dir, "db"), isNew });
  const files = diskFiles(path.join(dir, "files"));
  const schema = hash(readSchema().replace(/\r\n/g, "\n"));
  if (isNew) {
    await seed(db, { hashPassword });
    const secret = newSecret();
    useSecret(secret);
    fs.writeFileSync(note, JSON.stringify({ schema, secret: secret.toString("hex") }));
  } else {
    const saved = JSON.parse(fs.readFileSync(note, "utf8"));
    useSecret(Buffer.from(saved.secret, "hex"));
    if (saved.schema !== schema) {
      console.warn("supabase/schema.sql has changed since this local data was made. To start over with the new tables: npm run dev:local -- --reset");
    }
  }
  return { db, files };
}
