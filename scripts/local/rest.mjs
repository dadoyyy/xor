/**
 * The subset of PostgREST that supabase-js uses in this project:
 * filters, ordering, limits, embedded relations, counts, writes with
 * returning, upserts and RPC. For local development only.
 */
const ident = (s) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new HttpProblem(400, "PGRST100", `Bad identifier: ${s}`);
  return `"${s}"`;
};
const lit = (v) => (v === null || v === undefined ? "null" : `'${String(v).replaceAll("'", "''")}'`);

export class HttpProblem extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export async function loadCatalog(db) {
  const fks = await db.query(`
    select c.conrelid::regclass::text as src, c.confrelid::regclass::text as dst,
           a.attname as src_col, b.attname as dst_col,
           exists (select 1 from pg_constraint u
                   where u.conrelid = c.conrelid and u.contype in ('p','u') and u.conkey = c.conkey) as one_to_one
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_attribute b on b.attrelid = c.confrelid and b.attnum = c.confkey[1]
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1`);
  const pks = await db.query(`
    select c.conrelid::regclass::text as tbl, array_agg(a.attname::text order by a.attnum) as cols
    from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.contype = 'p' and c.connamespace = 'public'::regnamespace group by 1`);
  const fns = await db.query(`
    select p.proname as name, p.proretset as is_set, p.prorettype::regtype::text as ret,
           coalesce(p.proargnames, '{}')::text[] as arg_names,
           array(select t::regtype::text from unnest(p.proargtypes::oid[]) as t) as arg_types
    from pg_proc p where p.pronamespace = 'public'::regnamespace`);
  return {
    fks: fks.rows,
    pks: new Map(pks.rows.map((r) => [r.tbl, r.cols])),
    fns: new Map(fns.rows.map((r) => [r.name, r])),
  };
}

function splitTop(s) {
  const out = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "," && depth === 0) {
      out.push(cur);
      cur = "";
      continue;
    }
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    cur += ch;
  }
  if (cur) out.push(cur);
  return out.map((p) => p.trim()).filter(Boolean);
}

/** Turns a PostgREST select string into a SQL column list for `alias`. */
function buildSelect(cat, table, alias, select, depth = 0) {
  return splitTop(select || "*").map((part) => {
    if (part === "*") return `${alias}.*`;
    const m = part.match(/^(?:(\w+):)?(\w+)(?:!(\w+))?\((.*)\)$/s);
    if (!m) {
      const [a, b] = part.split(":");
      return b ? `${alias}.${ident(b)} as ${ident(a)}` : `${alias}.${ident(a)}`;
    }
    const [, as, target, hint, inner] = m;
    const name = ident(as ?? target);
    const sub = `t${depth + 1}`;
    const toOne = cat.fks.find((f) => f.src === table && f.dst === target && (!hint || f.src_col === hint));
    if (toOne) {
      return `(select row_to_json(x) from (select ${buildSelect(cat, target, sub, inner, depth + 1)}
        from public.${ident(target)} ${sub} where ${sub}.${ident(toOne.dst_col)} = ${alias}.${ident(toOne.src_col)}) x) as ${name}`;
    }
    const toMany = cat.fks.find((f) => f.dst === table && f.src === target);
    if (!toMany) throw new HttpProblem(400, "PGRST200", `Could not find a relationship between '${table}' and '${target}'`);
    const where = `where ${sub}.${ident(toMany.src_col)} = ${alias}.${ident(toMany.dst_col)}`;
    if (inner === "count") {
      return `(select json_build_array(json_build_object('count', count(*))) from public.${ident(target)} ${sub} ${where}) as ${name}`;
    }
    const agg = toMany.one_to_one ? "json_agg(x)->0" : "coalesce(json_agg(x), '[]'::json)";
    return `(select ${agg} from (select ${buildSelect(cat, target, sub, inner, depth + 1)}
      from public.${ident(target)} ${sub} ${where}) x) as ${name}`;
  }).join(", ");
}

const OPS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like", ilike: "ilike" };

function condition(alias, col, expr) {
  let not = "";
  if (expr.startsWith("not.")) {
    not = "not ";
    expr = expr.slice(4);
  }
  const dot = expr.indexOf(".");
  const op = expr.slice(0, dot);
  const val = expr.slice(dot + 1);
  const c = `${alias}.${ident(col)}`;
  if (op === "is") return `${not}(${c} is ${val === "null" ? "null" : val === "true" ? "true" : "false"})`;
  if (op === "in") {
    const items = splitTop(val.slice(1, -1)).map((v) => lit(v.replace(/^"|"$/g, "")));
    return items.length ? `${not}(${c} in (${items.join(",")}))` : "false";
  }
  if (!OPS[op]) throw new HttpProblem(400, "PGRST100", `Unsupported operator: ${op}`);
  return `${not}(${c} ${OPS[op]} ${lit(val)})`;
}

const RESERVED = new Set(["select", "order", "limit", "offset", "columns", "on_conflict"]);

function buildWhere(alias, params) {
  const conds = [];
  for (const [k, v] of params) {
    if (RESERVED.has(k)) continue;
    if (k === "or") {
      const parts = splitTop(v.slice(1, -1)).map((p) => {
        const i = p.indexOf(".");
        return condition(alias, p.slice(0, i), p.slice(i + 1));
      });
      conds.push(`(${parts.join(" or ")})`);
    } else conds.push(condition(alias, k, v));
  }
  return conds.length ? `where ${conds.join(" and ")}` : "";
}

function buildOrder(alias, order) {
  if (!order) return "";
  const parts = order.split(",").map((o) => {
    const [col, ...mods] = o.split(".");
    const dir = mods.includes("desc") ? "desc" : "asc";
    const nulls = mods.includes("nullslast") ? " nulls last" : mods.includes("nullsfirst") ? " nulls first" : "";
    return `${alias}.${ident(col)} ${dir}${nulls}`;
  });
  return `order by ${parts.join(", ")}`;
}

/** Handles one /rest/v1 request inside an open role transaction. */
export async function handleRest(tx, cat, { method, name, params, body, headers }) {
  const prefer = headers.prefer ?? "";
  const single = (headers.accept ?? "").includes("vnd.pgrst.object");
  const wantsRows = method === "GET" || prefer.includes("return=representation");
  const table = ident(name);
  const select = params.get("select") ?? "*";

  const finish = (rows, total) => {
    if (single && rows.length !== 1) {
      throw new HttpProblem(406, "PGRST116", "Cannot coerce the result to a single JSON object", `The result contains ${rows.length} rows`);
    }
    return { status: method === "POST" ? 201 : 200, json: single ? rows[0] : rows, total, returned: rows.length };
  };
  const rowsOf = async (sql) => (await tx.query(sql)).rows.map((r) => (typeof r.j === "string" ? JSON.parse(r.j) : r.j));

  if (method === "GET" || method === "HEAD") {
    const where = buildWhere("t0", params);
    let total = null;
    if (prefer.includes("count=")) {
      total = Number((await tx.query(`select count(*)::int as n from public.${table} t0 ${where}`)).rows[0].n);
    }
    if (method === "HEAD") return { status: 200, json: null, total, returned: 0 };
    const limit = params.get("limit") ? `limit ${parseInt(params.get("limit"), 10)}` : "";
    const offset = params.get("offset") ? `offset ${parseInt(params.get("offset"), 10)}` : "";
    const rows = await rowsOf(
      `select row_to_json(x)::text as j from (select ${buildSelect(cat, name, "t0", select)}
       from public.${table} t0 ${where} ${buildOrder("t0", params.get("order"))} ${limit} ${offset}) x`,
    );
    return finish(rows, total);
  }

  const returning = wantsRows ? `returning ${splitTop(select).map((c) => (c === "*" ? "*" : ident(c))).join(", ")}` : "";
  const run = async (sql) => {
    if (!wantsRows) {
      await tx.query(sql);
      return { status: method === "POST" ? 201 : 204, json: null, total: null, returned: 0 };
    }
    return finish(await rowsOf(`with x as (${sql} ${returning}) select row_to_json(x)::text as j from x`), null);
  };

  if (method === "POST") {
    const list = Array.isArray(body) ? body : [body];
    const cols = [...new Set(list.flatMap((r) => Object.keys(r)))];
    if (!list.length) return finish([], null);
    const names = cols.map(ident).join(", ");
    let sql = `insert into public.${table} (${names}) select ${names}
      from json_populate_recordset(null::public.${table}, ${lit(JSON.stringify(list))}::json)`;
    if (prefer.includes("resolution=")) {
      const target = (params.get("on_conflict")?.split(",") ?? cat.pks.get(name) ?? []).map(ident);
      const updates = cols.map(ident).filter((c) => !target.includes(c));
      sql += ` on conflict (${target.join(", ")}) do ${
        prefer.includes("ignore-duplicates") || !updates.length
          ? "nothing"
          : `update set ${updates.map((c) => `${c} = excluded.${c}`).join(", ")}`
      }`;
    }
    return run(sql);
  }

  const where = buildWhere(table, params).replaceAll(`${table}.`, `public.${table}.`);
  if (method === "PATCH") {
    const cols = Object.keys(body).map(ident).join(", ");
    return run(`update public.${table} set (${cols}) = (select ${cols}
      from json_populate_record(null::public.${table}, ${lit(JSON.stringify(body))}::json)) ${where}`);
  }
  if (method === "DELETE") return run(`delete from public.${table} ${where}`);
  throw new HttpProblem(405, "PGRST105", "Method not allowed");
}

export async function handleRpc(tx, cat, name, args) {
  const fn = cat.fns.get(name);
  if (!fn) throw new HttpProblem(404, "PGRST202", `Could not find the function public.${name}`);
  const parts = Object.entries(args ?? {}).map(([k, v]) => {
    const i = fn.arg_names.indexOf(k);
    if (i < 0) throw new HttpProblem(404, "PGRST202", `Function ${name} has no argument ${k}`);
    const type = fn.arg_types[i];
    if (v === null) return `${ident(k)} => null::${type}`;
    if (type.endsWith("[]")) {
      const items = v.map((x) => `"${String(x).replace(/["\\]/g, "\\$&")}"`).join(",");
      return `${ident(k)} => ${lit(`{${items}}`)}::${type}`;
    }
    return `${ident(k)} => ${lit(typeof v === "object" ? JSON.stringify(v) : v)}::${type}`;
  });
  const call = `public.${ident(name)}(${parts.join(", ")})`;
  if (fn.ret === "void") {
    await tx.query(`select ${call}`);
    return { status: 204, json: null };
  }
  if (fn.ret === "record" || fn.is_set) {
    const { rows } = await tx.query(`select coalesce(json_agg(x), '[]'::json)::text as j from ${call} x`);
    return { status: 200, json: JSON.parse(rows[0].j) };
  }
  const { rows } = await tx.query(`select to_json(${call})::text as j`);
  return { status: 200, json: rows[0].j === null ? null : JSON.parse(rows[0].j) };
}
