#!/usr/bin/env node
/**
 * npm run dev:local
 * Starts the local backend and the web app together. Environment variables set
 * here win over apps/web/.env.local, so the hosted project is never touched.
 *
 * Accounts, subjects, scores and files are saved in .local-data (one folder per
 * backend port) and are still there after a restart.
 *
 *   --reset     go back to the sample data; the old data is kept next to it as "…-old"
 *   --real-ai   use GEMINI_API_KEY from .env.local instead of the offline AI
 *   --start     build for production against the local backend (into .next-local), then run it.
 *               This is for testing, so its data stays in memory.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { startBackend } from "./server.mjs";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../apps/web");
const apiPort = Number(process.env.LOCAL_API_PORT ?? 54321);
const webPort = process.env.PORT ?? "3000";

const prod = process.argv.includes("--start");
const dataDir = prod ? undefined : path.resolve(web, "../../.local-data", String(apiPort));
if (dataDir && process.argv.includes("--reset") && fs.existsSync(dataDir)) {
  fs.rmSync(`${dataDir}-old`, { recursive: true, force: true });
  fs.renameSync(dataDir, `${dataDir}-old`);
}

const backend = await startBackend({ port: apiPort, dataDir });
console.log(`Local backend ready at ${backend.url} (sign-in details: scripts/local/seed.mjs)`);

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: backend.url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: backend.anonKey,
  SUPABASE_SERVICE_ROLE_KEY: backend.serviceKey,
  NEXT_PUBLIC_SITE_URL: `http://localhost:${webPort}`,
};
if (!process.argv.includes("--real-ai")) {
  env.GEMINI_API_KEY = "local";
  env.GOOGLE_GEMINI_BASE_URL = `${backend.url}/gemini`;
}

const next = createRequire(path.join(web, "package.json")).resolve("next/dist/bin/next");
if (prod) {
  env.XOR_DIST_DIR = ".next-local";
  const code = await new Promise((done) => spawn(process.execPath, [next, "build"], { cwd: web, env, stdio: "inherit" }).on("exit", done));
  if (code) process.exit(code);
}
const child = spawn(process.execPath, [next, prod ? "start" : "dev", "-p", webPort], { cwd: web, env, stdio: "inherit" });
child.on("exit", async (code) => {
  await backend.close().catch(() => {});
  process.exit(code ?? 0);
});
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
