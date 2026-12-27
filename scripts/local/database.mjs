/**
 * An in-process Postgres (PGlite) loaded with supabase/schema.sql, so the local
 * backend enforces the same tables, functions and row-level security as production.
 */
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** The pieces Supabase itself provides (auth and storage schemas, API roles). */
const PLATFORM_SQL = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique not null,
    password_hash text not null,
    created_at timestamptz not null default now()
  );
  create table auth.refresh_tokens (
    token text primary key,
    user_id uuid not null references auth.users (id) on delete cascade
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create function auth.role() returns text language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon')
  $$;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text, owner uuid,
    created_at timestamptz default now(),
    unique (bucket_id, name)
  );
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;

  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant select, insert on storage.objects to authenticated;
  grant all on all tables in schema storage to service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to service_role;
`;

export const readSchema = () => fs.readFileSync(path.join(repoRoot, "supabase/schema.sql"), "utf8");

/** Without `dir` the database lives in memory. `isNew` is false when `dir` already holds one. */
export async function openDatabase({ dir, isNew = true } = {}) {
  const db = new PGlite({ dataDir: dir, extensions: { pgcrypto } });
  if (isNew) {
    await db.exec(PLATFORM_SQL);
    await db.exec(readSchema());
  }
  return db;
}

/** Runs `fn` in a transaction as an API role, the way PostgREST does. */
export function asRole(db, { role, sub }, fn) {
  return db.transaction(async (tx) => {
    await tx.query(
      `select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', $2, true)`,
      [sub ?? "", role],
    );
    await tx.exec(`set local role ${role}`);
    return fn(tx);
  });
}
