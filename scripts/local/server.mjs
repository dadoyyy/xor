/**
 * Supabase-compatible HTTP server for local development.
 * With `dataDir` the data is saved there and kept between runs. Without it,
 * data lives in memory and every start gives the same fresh, seeded database.
 */
import http from "node:http";
import { randomUUID } from "node:crypto";
import { asRole } from "./database.mjs";
import { handleRest, handleRpc, HttpProblem, loadCatalog } from "./rest.mjs";
import { checkPassword, hashPassword, sign, verify } from "./jwt.mjs";
import { answer } from "./ai.mjs";
import { openStore } from "./store.mjs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*, authorization, apikey, content-type, prefer, x-client-info, accept-profile, content-profile, x-upsert, x-supabase-api-version",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Expose-Headers": "content-range",
};
const TEN_YEARS = 60 * 60 * 24 * 3650;

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

const pgStatus = (code) => ({ 23505: 409, 23503: 409, 42501: 403, P0002: 404 })[code] ?? 400;

export async function startBackend({ port, dataDir }) {
  // Take the port first: two backends must never write to the same data.
  const server = http.createServer();
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve));
  const { db, files } = await openStore(dataDir);
  const cat = await loadCatalog(db);
  const base = `http://127.0.0.1:${port}`;

  const userJson = (u) => ({
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email,
    email_confirmed_at: u.created_at,
    created_at: u.created_at,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    identities: [],
  });
  const session = async (u) => {
    const refresh = randomUUID();
    await db.query("insert into auth.refresh_tokens values ($1, $2)", [refresh, u.id]);
    return {
      access_token: sign({ sub: u.id, role: "authenticated", aud: "authenticated", email: u.email, session_id: randomUUID() }),
      token_type: "bearer",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: refresh,
      user: userJson(u),
    };
  };
  // A page often sends several requests at once just as a login needs renewing, all with the same old token.
  // They all get the same new login, as with real Supabase. Refusing the late ones would sign the person out.
  const renewed = new Map();
  const renew = async (token) => {
    const row = (await db.query("delete from auth.refresh_tokens where token = $1 returning user_id", [token])).rows[0];
    return row && session(await userBy("id", row.user_id));
  };
  const userBy = async (col, v) => (await db.query(`select * from auth.users where ${col} = $1`, [v])).rows[0];
  const authError = (status, code, msg) => ({ status, json: { code: status, error_code: code, msg } });

  async function auth(path, req, url, claims, body) {
    if (path === "/token") {
      if (url.searchParams.get("grant_type") === "password") {
        const u = await userBy("email", String(body.email).toLowerCase());
        if (!u || !checkPassword(String(body.password), u.password_hash)) return authError(400, "invalid_credentials", "Invalid login credentials");
        return { status: 200, json: await session(u) };
      }
      const token = String(body.refresh_token);
      if (!renewed.has(token)) {
        renewed.set(token, renew(token));
        setTimeout(() => renewed.delete(token), 3600_000).unref();
      }
      const next = await renewed.get(token);
      if (next) return { status: 200, json: next };
      renewed.delete(token);
      return authError(400, "refresh_token_not_found", "Invalid Refresh Token: Refresh Token Not Found");
    }
    if (path === "/signup") {
      const email = String(body.email).toLowerCase();
      if (await userBy("email", email)) return authError(422, "user_already_exists", "User already registered");
      const { rows } = await db.query("insert into auth.users (email, password_hash) values ($1, $2) returning *", [email, hashPassword(String(body.password))]);
      return { status: 200, json: await session(rows[0]) };
    }
    if (path === "/user") {
      const u = claims?.sub && (await userBy("id", claims.sub));
      if (!u) return authError(401, "session_not_found", "Auth session missing!");
      if (req.method === "PUT" && body.password) {
        await db.query("update auth.users set password_hash = $1 where id = $2", [hashPassword(body.password), u.id]);
      }
      return { status: 200, json: userJson(u) };
    }
    if (path === "/logout") {
      if (claims?.sub) {
        await db.query("delete from auth.refresh_tokens where user_id = $1", [claims.sub]);
        for (const [token, next] of renewed) if ((await next)?.user.id === claims.sub) renewed.delete(token);
      }
      return { status: 204 };
    }
    if (path === "/recover") return { status: 200, json: {} };
    if (path === "/authorize") return authError(400, "validation_failed", "Google sign-in is not available on the local backend. Use email instead.");
    return authError(404, "not_found", "Not found");
  }

  async function storage(path, req, url, who, raw) {
    const fail = (status, message) => ({ status, json: { statusCode: String(status), error: message, message } });
    let m;
    if ((m = path.match(/^\/object\/sign\/([^/]+)\/(.+)$/))) {
      const key = `${m[1]}/${decodeURIComponent(m[2])}`;
      if (req.method === "GET") {
        if (verify(url.searchParams.get("token"))?.file !== key || !files.has(key)) return fail(400, "Object not found");
        return { status: 200, raw: files.get(key), type: "application/pdf" };
      }
      const { rows } = await asRole(db, who, (tx) => tx.query("select 1 from storage.objects where bucket_id = $1 and name = $2", [m[1], decodeURIComponent(m[2])]));
      if (!rows.length) return fail(404, "Object not found");
      return { status: 200, json: { signedURL: `/object/sign/${m[1]}/${m[2]}?token=${sign({ file: key }, 600)}` } };
    }
    if (path === "/object/copy" && who.role === "service_role") {
      const b = JSON.parse(raw);
      const src = files.get(`${b.bucketId}/${b.sourceKey}`);
      if (!src) return fail(404, "Object not found");
      files.set(`${b.bucketId}/${b.destinationKey}`, src);
      await db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [b.bucketId, b.destinationKey]);
      return { status: 200, json: { Key: `${b.bucketId}/${b.destinationKey}` } };
    }
    if (req.method === "DELETE" && (m = path.match(/^\/object\/([^/]+)$/))) {
      const { prefixes } = JSON.parse(raw);
      if (who.role !== "service_role") return fail(403, "Not allowed");
      for (const p of prefixes) {
        files.delete(`${m[1]}/${p}`);
        await db.query("delete from storage.objects where bucket_id = $1 and name = $2", [m[1], p]);
      }
      return { status: 200, json: prefixes.map((name) => ({ name })) };
    }
    if ((m = path.match(/^\/object\/(?:authenticated\/)?([^/]+)\/(.+)$/))) {
      const name = decodeURIComponent(m[2]);
      if (req.method === "GET") {
        const { rows } = await asRole(db, who, (tx) => tx.query("select 1 from storage.objects where bucket_id = $1 and name = $2", [m[1], name]));
        const file = files.get(`${m[1]}/${name}`);
        return rows.length && file ? { status: 200, raw: file, type: "application/pdf" } : fail(404, "Object not found");
      }
      const type = req.headers["content-type"] ?? "";
      let file = raw;
      if (type.startsWith("multipart/form-data")) {
        const form = await new Response(raw, { headers: { "content-type": type } }).formData();
        file = Buffer.from(await [...form.values()].find((v) => typeof v !== "string").arrayBuffer());
      }
      await asRole(db, who, (tx) => tx.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [m[1], name]));
      files.set(`${m[1]}/${name}`, file);
      return { status: 200, json: { Key: `${m[1]}/${name}`, Id: randomUUID() } };
    }
    return fail(404, "Not found");
  }

  function gemini(path, req, raw) {
    if (path.startsWith("/upload/")) {
      if (req.headers["x-goog-upload-command"] === "start") {
        return { status: 200, json: {}, headers: { "x-goog-upload-url": `${base}/gemini/upload/session`, "x-goog-upload-status": "active" } };
      }
      const file = { name: "files/local", uri: `${base}/gemini/files/local`, mimeType: "application/pdf", state: "ACTIVE" };
      return { status: 200, json: { file }, headers: { "x-goog-upload-status": "final" } };
    }
    if (path.includes(":generateContent")) {
      return { status: 200, json: { candidates: [{ content: { role: "model", parts: [{ text: answer(JSON.parse(raw)) }] }, finishReason: "STOP" }] } };
    }
    return { status: 200, json: {} };
  }

  async function route(req, url, raw) {
    const path = url.pathname;
    if (path.startsWith("/gemini")) return gemini(path.slice(7), req, raw);

    const bearer = (req.headers.authorization ?? "").replace(/^Bearer /i, "") || req.headers.apikey;
    const claims = verify(bearer);
    if (path.startsWith("/auth/v1")) {
      return auth(path.slice(8), req, url, claims, raw.length ? JSON.parse(raw) : {});
    }
    if (path.startsWith("/storage/v1/object/sign") && req.method === "GET") return storage(path.slice(11), req, url, { role: "anon" }, raw);
    if (!claims) return { status: 401, json: { code: "PGRST301", message: "JWT invalid or expired" } };
    const who = { role: claims.role, sub: claims.sub };
    if (path.startsWith("/storage/v1")) return storage(path.slice(11), req, url, who, raw);

    const name = path.replace("/rest/v1/", "");
    const body = raw.length ? JSON.parse(raw) : null;
    return asRole(db, who, (tx) =>
      name.startsWith("rpc/")
        ? handleRpc(tx, cat, name.slice(4), body ?? Object.fromEntries(url.searchParams))
        : handleRest(tx, cat, { method: req.method, name, params: url.searchParams, body, headers: req.headers }),
    );
  }

  server.on("request", async (req, res) => {
    if (req.method === "OPTIONS") return res.writeHead(204, CORS).end();
    let out;
    try {
      const raw = await readBody(req);
      out = await route(req, new URL(req.url, base), raw);
    } catch (e) {
      const problem = e instanceof HttpProblem;
      if (!problem && !e.code) console.error("[local backend]", req.method, req.url, e);
      out = {
        status: problem ? e.status : e.code ? pgStatus(e.code) : 500,
        json: { code: e.code ?? "XX000", message: e.message, details: e.details ?? e.detail ?? null, hint: e.hint ?? null },
      };
    }
    const headers = { ...CORS, ...out.headers };
    if (out.total !== undefined && out.total !== null) headers["Content-Range"] = `${out.returned ? `0-${out.returned - 1}` : "*"}/${out.total}`;
    if (out.raw) return res.writeHead(out.status, { ...headers, "Content-Type": out.type }).end(out.raw);
    if (out.json === undefined || out.status === 204 || req.method === "HEAD") return res.writeHead(out.status, headers).end();
    res.writeHead(out.status, { ...headers, "Content-Type": "application/json" }).end(JSON.stringify(out.json));
  });

  return {
    url: base,
    anonKey: sign({ role: "anon" }, TEN_YEARS),
    serviceKey: sign({ role: "service_role" }, TEN_YEARS),
    db,
    close: async () => {
      server.close();
      await db.close();
    },
  };
}
