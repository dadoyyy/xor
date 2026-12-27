import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { startBackend } from "./server.mjs";
import { DEMO } from "./seed.mjs";

const b = await startBackend({ port: 54399 });
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const c = createClient(b.url, b.anonKey, opts);
const ok = (r) => (assert.equal(r.error, null, JSON.stringify(r.error)), r.data);

assert.equal(ok(await c.from("library_entries").select("role")).length, 0, "anon sees nothing");
ok(await c.auth.signInWithPassword(DEMO));
const lib = ok(await c.from("library_entries").select("role, pinned, subjects(id, name, owner_id)").order("added_at", { ascending: false }));
assert.equal(new Set(lib.map((l) => l.subjects.id)).size, 5);
const sid = lib[0].subjects.id;
assert.equal(ok(await c.from("decks").select("id, profiles(username), cards(count)").eq("subject_id", sid))[0].cards[0].count > 3, true);
assert.equal(ok(await c.from("quiz_answer_keys").select("*").limit(1).then((r) => (r.error ? { data: [], error: null } : r))).length, 0, "answers stay hidden");
assert.ok((await c.from("materials").select("id", { count: "exact", head: true })).count >= 7);
assert.ok(ok(await c.rpc("subject_leaderboard", { p_subject: sid })).length > 1);
assert.equal(ok(await c.from("attempts").select("id").eq("id", crypto.randomUUID()).maybeSingle()), null);
const newId = ok(await c.rpc("create_subject", { p_name: "Local test" }));
assert.ok(newId);
const pdf = new Blob(["%PDF-1.4 test"], { type: "application/pdf" });
ok(await c.storage.from("materials").upload(`${typeof newId === "string" ? newId : newId.id ?? newId[0]?.id}/a.pdf`, pdf));

// Invites: a signed-out classmate can preview a key, and a wrong key finds nothing.
const newSubject = typeof newId === "string" ? newId : newId.id ?? newId[0]?.id;
const key = ok(await c.rpc("get_subject_share_key", { p_subject: newSubject }));
const guest = createClient(b.url, b.anonKey, opts);
const [invite] = ok(await guest.rpc("preview_subject_by_key", { p_key: key }));
assert.equal(invite.name, "Local test");
assert.equal(invite.owner_username, "mika_reyes");
assert.equal(ok(await guest.rpc("preview_subject_by_key", { p_key: "XOR-ZZZZ-ZZZZ" })).length, 0);
ok(await c.rpc("set_subject_sharing", { p_subject: newSubject, p_share_enabled: false, p_allow_fork: false }));
const [paused] = ok(await guest.rpc("preview_subject_by_key", { p_key: key }));
assert.deepEqual([paused.share_enabled, paused.name], [false, null], "a paused invite hides the subject");

// A page sends several requests at once when a login needs renewing: all of them must stay signed in.
const { refresh_token } = ok(await c.auth.getSession()).session;
const renew = () => createClient(b.url, b.anonKey, opts).auth.refreshSession({ refresh_token });
const renewed = (await Promise.all([renew(), renew(), renew(), renew()])).map((r) => ok(r).session.refresh_token);
assert.equal(new Set(renewed).size, 1, "all get the same new login");
assert.equal(ok(await renew()).session.refresh_token, renewed[0], "so does a late one");
ok(await c.auth.setSession(ok(await renew()).session));
await c.auth.signOut();
assert.ok((await renew()).error, "signing out ends the old login");
assert.ok((await createClient(b.url, b.anonKey, opts).auth.refreshSession({ refresh_token: renewed[0] })).error, "and the renewed one");
console.log("Local backend works.");
b.close();
process.exit(0);
