import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// These keys only ever sign tokens for the local backend. A saved backend keeps its key
// (see store.mjs), so a restart does not log anyone out.
let SECRET = randomBytes(32);
export const newSecret = () => randomBytes(32);
export function useSecret(key) {
  SECRET = key;
}
const b64 = (v) => Buffer.from(v).toString("base64url");

export function sign(claims, seconds = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64(JSON.stringify({ iat: now, exp: now + seconds, ...claims }));
  const sig = createHmac("sha256", SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}

export function verify(token) {
  const [head, body, sig] = (token ?? "").split(".");
  if (!sig) return null;
  const want = createHmac("sha256", SECRET).update(`${head}.${body}`).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  return claims.exp > Date.now() / 1000 ? claims : null;
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function checkPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(password, salt, 32), Buffer.from(hash, "hex"));
}
