// "Server" in the settings of the app, for the test phase (Jo, 2026-12-31): how much of the free plan a day uses and what happens. Only sums, no codes, names or addresses.
// A day is a day of Cloudflare: it begins at 00:00 UTC, in Germany at 1:00 (summer 2:00), then the limits start again.
// Two sources: Cloudflare itself (exact, needs the secret CF_TOKEN) and an own count in the object "stat". The own one must cost next to nothing:
// of the calls only every 20th is written down, with the weight 20; what happens to a challenge is counted exactly
export const DAYS = 30, FREE = { req: 1e5, wrk: 1e5, gbs: 13e3, rr: 5e6, rw: 1e5, store: 5e9 };
const DAY = 864e5, STEP = 3e5, SLOTS = 288;
export const dayOf = t => new Date(t).toISOString().slice(0, 10);
const slotOf = t => Math.floor(t % DAY / STEP), isDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));

const send = (env, ctx, o, who) => ctx.waitUntil((async () => { try { await env.CH.get(env.CH.idFromName("stat")).tally(o, who); } catch { /* the limit is reached: the game must not suffer from the count */ } })());
// who: [{p player ID, n name, o what counts for this player}], see users()
export const note = (env, ctx, o, who) => send(env, ctx, o, who);
// The calls of one request to the Worker are sent together at its end, then it is known who asked
export const flush = (env, ctx, kind, got, u) => { if (got.n) send(env, ctx, { ["r:" + kind]: got.n }, u && u.p ? [{ ...u, o: { r: got.n } }] : null); };
// One call of an object: kind = what for
export function hit(env, ctx, kind) { const n = +env.SAMPLE || 20; if (Math.random() * n < 1) send(env, ctx, { ["r:" + kind]: n }); }
// The same bindings, but every call of an object is counted
export function counted(env, ctx, kind, got) {
  const CH = env.CH;
  return { ...env, CH: { idFromName: n => CH.idFromName(n), get: id => { if (env.FAIL) throw Error(env.FAIL); /* only in the tests */ if (!got) hit(env, ctx, kind); else { const n = +env.SAMPLE || 20; if (Math.random() * n < 1) got.n += n; } return CH.get(id); } } };
}

// ---- In the object "stat": d = sums of a day, s = five-minute steps (q calls, c challenges made, m messages sent) ----
export function tally(q, o, who, now = Date.now()) {
  q("CREATE TABLE IF NOT EXISTS d(day TEXT, k TEXT, n INTEGER, PRIMARY KEY(day,k)) WITHOUT ROWID"); q("CREATE TABLE IF NOT EXISTS s(day TEXT, k TEXT, i INTEGER, n INTEGER, PRIMARY KEY(day,k,i)) WITHOUT ROWID");
  const day = dayOf(now), i = slotOf(now), S = {};
  if (!q("SELECT 1 FROM d WHERE day=? LIMIT 1", day).length) { q("DELETE FROM d WHERE day<?", dayOf(now - 400 * DAY)); q("DELETE FROM s WHERE day<?", dayOf(now - 35 * DAY)); if (peopled(q)) { q("DELETE FROM ud WHERE day<?", dayOf(now - 35 * DAY)); q("DELETE FROM u WHERE seen<?", now - 35 * DAY); } }
  for (const [k, n] of Object.entries({ ...o, "r:stat": 1 })) {
    if (!(n > 0)) continue;
    q("INSERT INTO d VALUES(?,?,?) ON CONFLICT(day,k) DO UPDATE SET n=n+excluded.n", day, k, n);
    const t = k[0] === "r" ? "q" : k === "new" ? "c" : k[0] === "m" && k !== "m:x" ? "m" : ""; if (t) S[t] = (S[t] || 0) + n;
  }
  for (const t in S) q("INSERT INTO s VALUES(?,?,?,?) ON CONFLICT(day,k,i) DO UPDATE SET n=n+excluded.n", day, t, i, S[t]);
  if (!Array.isArray(who) || !who.length) return;
  q("CREATE TABLE IF NOT EXISTS u(pid TEXT PRIMARY KEY, name TEXT, seen INTEGER) WITHOUT ROWID"); q("CREATE TABLE IF NOT EXISTS ud(day TEXT, pid TEXT, k TEXT, n INTEGER, PRIMARY KEY(day,pid,k)) WITHOUT ROWID");
  for (const w of who) {
    if (!w.p) continue;
    if (!w.to) q("INSERT INTO u VALUES(?,?,?) ON CONFLICT(pid) DO UPDATE SET name=CASE WHEN excluded.name='' THEN name ELSE excluded.name END,seen=excluded.seen", w.p, w.n || "", now);
    for (const [k, n] of Object.entries(w.o)) if (n > 0) q("INSERT INTO ud VALUES(?,?,?,?) ON CONFLICT(day,pid,k) DO UPDATE SET n=n+excluded.n", day, w.p, k, n);
  }
}
const peopled = q => q("SELECT 1 FROM sqlite_master WHERE name='ud'").length > 0;
// By player (Jo, 2026-12-31), only for those named in OWNER: a day or, without one, all 30. No IDs in the answer
export function users(q, day, now = Date.now()) {
  if (!peopled(q)) return [];
  const M = new Map(); for (const r of q("SELECT pid,k,SUM(n) n FROM ud WHERE day>=? AND day<=? GROUP BY pid,k", day || dayOf(now - (DAYS - 1) * DAY), day || dayOf(now))) { if (!M.has(r.pid)) M.set(r.pid, {}); M.get(r.pid)[r.k] = r.n; }
  const N = new Map(q("SELECT pid,name,seen FROM u").map(r => [r.pid, r]));
  return [...M].map(([p, o]) => ({ name: N.get(p)?.name || "", seen: N.get(p)?.seen || 0, ...o }));
}
const there = q => q("SELECT 1 FROM sqlite_master WHERE name='d'").length > 0;
export function sums(q, now = Date.now()) {
  const days = {}; if (!there(q)) return { days, since: null };
  for (const r of q("SELECT day,k,n FROM d WHERE day>?", dayOf(now - DAYS * DAY))) (days[r.day] ??= {})[r.k] = r.n;
  return { days, since: q("SELECT MIN(day) d FROM d")[0].d };
}
export function steps(q, day) {
  const o = { q: Array(SLOTS).fill(0), c: Array(SLOTS).fill(0), m: Array(SLOTS).fill(0) };
  if (there(q)) for (const r of q("SELECT k,i,n FROM s WHERE day=?", day)) if (o[r.k]) o[r.k][r.i] = r.n;
  return o;
}
// The hours of all days, for the time line of the expert view
export function hours(q, now = Date.now()) {
  const t0 = Date.parse(dayOf(now - (DAYS - 1) * DAY)), o = { q: Array(24 * DAYS).fill(0), c: Array(24 * DAYS).fill(0), m: Array(24 * DAYS).fill(0) };
  if (there(q)) for (const r of q("SELECT day,k,i/12 h,SUM(n) n FROM s WHERE day>=? GROUP BY day,k,i/12", dayOf(t0))) { const i = (Date.parse(r.day) - t0) / 36e5 + r.h; if (o[r.k] && i < o[r.k].length) o[r.k][i] = r.n; }
  return o;
}

// ---- The numbers of Cloudflare. Kept in memory, so that many looks cost one question ----
const MEM = new Map();
async function kept(k, ms, f) {
  const o = MEM.get(k), now = Date.now(); if (o && now < o.x) return o.v;
  const v = f(); MEM.set(k, { v, x: now + ms }); while (MEM.size > 50) MEM.delete(MEM.keys().next().value);
  try { const r = await v; if (r == null) MEM.set(k, { v, x: now + Math.min(ms, 3e4) }); return r; } catch { MEM.delete(k); return null; }
}
const api = env => env.CFAPI || "https://api.cloudflare.com/client/v4";
async function cf(env, path, body) {
  const r = await fetch(api(env) + path, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + env.CF_TOKEN, "content-type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  return r.ok ? await r.json() : null;
}
const account = env => env.CF_ACCOUNT || kept("acc", DAY, async () => { const r = await cf(env, "/accounts"); return r && r.result && r.result[0] && r.result[0].id || null; });
// One set of numbers. A question for its own, so that a field Cloudflare renames takes only its own numbers away
async function far(env, now, set, dim, fields, by) { // how far back one may ask depends on the plan
  for (const n of [DAYS, 8, 2]) { const r = await rows(env, set, dim, fields, dayOf(now - (n - 1) * DAY), dayOf(now), by); if (r) return r; } return null;
}
async function rows(env, set, dim, fields, from, to, by = "sum") {
  const acc = await account(env); if (!acc) return null;
  const query = `query($a:String!,$f:Date!,$t:Date!){viewer{accounts(filter:{accountTag:$a}){x:${set}(limit:1000,filter:{date_geq:$f,date_leq:$t}){dimensions{${dim}} ${by}{${fields}}}}}}`;
  const r = await cf(env, "/graphql", { query, variables: { a: acc, f: from, t: to } }), x = !r || r.errors && r.errors.length ? null : r.data?.viewer?.accounts?.[0]?.x;
  return Array.isArray(x) ? x.map(o => ({ d: o.dimensions[dim], ...o[by] })) : null;
}
const cloud = (env, now) => kept("days" + dayOf(now), 12e4, async () => {
  if (!env.CF_TOKEN) return null;
  const [q, p, w, s] = await Promise.all([far(env, now, "durableObjectsInvocationsAdaptiveGroups", "date", "requests"), far(env, now, "durableObjectsPeriodicGroups", "date", "activeTime rowsRead rowsWritten"), far(env, now, "workersInvocationsAdaptive", "date", "requests"), far(env, now, "durableObjectsSqlStorageGroups", "date", "storedBytes", "max")]); // the set without "Sql" knows only the old kind of objects
  if (!q) return null;
  const days = {}, put = (l, f) => { for (const r of l || []) { const o = days[r.d] ??= {}; for (const [k, v] of Object.entries(f(r))) o[k] = (o[k] || 0) + v; } };
  put(q, r => ({ req: r.requests })); put(p, r => ({ gbs: Math.round(r.activeTime / 1e6 * .128), rr: r.rowsRead, rw: r.rowsWritten })); put(w, r => ({ wrk: r.requests })); put(s, r => ({ store: r.storedBytes }));
  // A day without any call is missing in the answer. Before the first one nothing is known
  const first = Object.keys(days).sort()[0]; if (first) for (let t = Date.parse(first); t <= now; t += DAY) { const o = days[dayOf(t)] ??= {}; o.req ??= 0; }
  // The size is not measured every day: until the next time it stays as it was
  let size; for (const d of Object.keys(days).sort()) { if (days[d].store != null) size = days[d].store; else if (size != null) days[d].store = size; }
  return days;
});
const cloudSteps = (env, day, now) => kept("s" + day, day === dayOf(now) ? 12e4 : 36e5, async () => {
  if (!env.CF_TOKEN) return null;
  for (const [dim, n] of [["datetimeFiveMinutes", 1], ["datetimeFifteenMinutes", 3], ["datetimeHour", 12]]) {
    const l = await rows(env, "durableObjectsInvocationsAdaptiveGroups", dim, "requests", day, day); if (!l) continue;
    const o = Array(SLOTS / n).fill(0); for (const r of l) { const i = Math.floor(slotOf(Date.parse(r.d)) / n); o[i] += r.requests; } return o;
  }
  return null;
});
const cloudHours = (env, now) => kept("hours" + dayOf(now), 3e5, async () => {
  if (!env.CF_TOKEN) return null;
  const l = await far(env, now, "durableObjectsInvocationsAdaptiveGroups", "datetimeHour", "requests"); if (!l) return null;
  const t0 = Date.parse(dayOf(now - (DAYS - 1) * DAY)), o = Array(24 * DAYS).fill(0); for (const r of l) { const i = Math.floor((Date.parse(r.d) - t0) / 36e5); if (i >= 0 && i < o.length) o[i] += r.requests; } return o;
});
const own = (env, k, f) => kept("o" + k, 6e4, async () => { try { return await f(env.CH.get(env.CH.idFromName("stat"))); } catch { return null; } });

// POST /v1/stat/users {id, day}: the secret ID of the app must belong to a player named in the secret OWNER (one or several, with commas)
export async function people(env, pid, day) {
  if (!pid || !String(env.OWNER || "").split(/[\s,]+/).includes(pid)) return { s: 403, b: { error: "owner" } };
  if (day && !isDay(day)) return { s: 404, b: { error: "unknown" } };
  try { return { s: 200, b: { now: Date.now(), users: await env.CH.get(env.CH.idFromName("stat")).statUsers(day || "") } }; } catch { return { s: 503, b: { error: "server" } }; }
}
// GET /v1/stat, /v1/stat/2026-12-31 (five-minute steps) and /v1/stat/hours (all days, for the time line). Without an answer of the object (limit reached) the numbers of Cloudflare still come
export async function stat(env, day) {
  const now = Date.now();
  if (day === "hours") {
    const [o, c] = await Promise.all([own(env, "h", s => s.statHours()), cloudHours(env, now)]);
    return { s: 200, b: { now, from: Date.parse(dayOf(now - (DAYS - 1) * DAY)), ...(o || {}), ...(c ? { q: c } : {}), exact: !!c, down: !o } };
  }
  if (day) {
    if (!isDay(day) || day > dayOf(now) || day < dayOf(now - 34 * DAY)) return { s: 404, b: { error: "unknown" } };
    const [o, c] = await Promise.all([own(env, day, s => s.statSteps(day)), cloudSteps(env, day, now)]);
    return { s: 200, b: { now, day, ...(o || {}), ...(c ? { q: c } : {}), exact: !!c, down: !o } };
  }
  const [o, c] = await Promise.all([own(env, "", s => s.statSums()), cloud(env, now)]);
  return { s: 200, b: { now, day: dayOf(now), reset: Date.parse(dayOf(now)) + DAY, free: FREE, since: o ? o.since : null, own: o ? o.days : {}, cf: c, token: !!env.CF_TOKEN, owner: !!env.OWNER, down: !o } };
}
