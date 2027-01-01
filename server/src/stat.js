// "Server" in the settings of the app, for the test phase (Jo, 2026-12-31): how much of the free plan a day uses and what happens. Only sums, no codes, names or addresses.
// A day is a day of Cloudflare: it begins at 00:00 UTC, in Germany at 1:00 (summer 2:00), then the limits start again.
// Two sources: Cloudflare itself (exact, needs the secret CF_TOKEN) and an own count. The own one must cost next to nothing, also with thousands of players (Jo, 2027-01-01):
// it goes to Workers Analytics Engine (binding AE), which is no call of an object. One data point per request, written along the way; read only when somebody opens the page.
// A data point: blobs [what, player ID, name, first 8 characters of the ID], double [how many]. What = "r:<kind>" calls of objects, "m" a message received, else what happened, several with commas.
// Until 2027-01-01 an object "stat" counted (tables d, s, u, ud); it is only read, for the days before, and can go 30 days later
export const DAYS = 30, FREE = { req: 1e5, wrk: 1e5, gbs: 13e3, rr: 5e6, rw: 1e5, store: 5e9 };
const DAY = 864e5, STEP = 3e5, SLOTS = 288;
export const dayOf = t => new Date(t).toISOString().slice(0, 10);
const slotOf = t => Math.floor(t % DAY / STEP), isDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d));

const SET = "logitopia_challenge";
const log = (env, ctx, k, n, p = "", name = "") => {
  const o = { indexes: [p || "-"], blobs: [k, p, name, p.slice(0, 8)], doubles: [n] };
  try { if (env.AETEST) ctx.waitUntil(fetch(env.AETEST, { method: "POST", body: JSON.stringify(o) })); else if (env.AE) env.AE.writeDataPoint(o); } catch { /* the game must not suffer from the count */ }
};
// o: what happened and how often; me {p player ID, n name}: who did it; to [[player ID, number]]: who received messages
export function note(env, ctx, o, me, to) {
  const by = {}; for (const [k, n] of Object.entries(o)) if (n > 0) (by[n] ??= []).push(k);
  for (const n in by) log(env, ctx, by[n].join(","), +n, me && me.p || "", me && me.n || "");
  for (const [p, n] of to || []) if (p && n > 0) log(env, ctx, "m", n, p);
}
// The calls of one request to the Worker together at its end, then it is known who asked
export const flush = (env, ctx, kind, got, u) => { if (got.n) log(env, ctx, "r:" + kind, got.n, u && u.p || "", u && u.n || ""); };
// Alarms and calls between objects: only every 20th is written down, with the weight 20
export function hit(env, ctx, kind) { const n = +env.SAMPLE || 20; if (Math.random() * n < 1) log(env, ctx, "r:" + kind, n); }
// The same bindings, but every call of an object is counted
export function counted(env, ctx, kind, got) {
  const CH = env.CH;
  return { ...env, CH: { idFromName: n => CH.idFromName(n), get: id => { if (env.FAIL) throw Error(env.FAIL); /* only in the tests */ if (got) got.n++; else hit(env, ctx, kind); return CH.get(id); } } };
}

// ---- Reading the own count. Times are seconds, _sample_interval: how many points one stands for, should Cloudflare thin them out ----
const MINE = new Set(["new", "join", "begin", "done", "lost", "up", "off", "ask"]), PK = { r: "q", begin: "c", m: "m" };
const line = k => k.startsWith("r:") ? "q" : k === "new" ? "c" : k.startsWith("m:") && k !== "m:x" ? "m" : "";
async function ask(env, sec, from, to, more = "", by = "") {
  if (!env.CF_TOKEN) return null; const acc = await account(env); if (!acc) return null;
  const q = `SELECT intDiv(toUInt32(timestamp), ${sec}) * ${sec} AS t, blob1 AS k${by && ", blob2 AS p, blob3 AS name, MAX(toUInt32(timestamp)) AS seen"}, SUM(_sample_interval * double1) AS n FROM ${SET} WHERE timestamp >= toDateTime(${from / 1e3}) AND timestamp < toDateTime(${to / 1e3})${more} GROUP BY t, k${by && ", p, name"} FORMAT JSON`;
  const r = await fetch(`${api(env)}/accounts/${acc}/analytics_engine/sql`, { method: "POST", headers: { authorization: "Bearer " + env.CF_TOKEN }, body: q, signal: AbortSignal.timeout(8000) });
  if (!r.ok) return null; const j = await r.json(); return Array.isArray(j.data) ? j.data.map(x => ({ ...x, t: +x.t * 1e3, n: Math.round(+x.n), seen: 1e3 * (+x.seen || 0) })) : null;
}
const first = now => Date.parse(dayOf(now - (DAYS - 1) * DAY));
const newSums = (env, now) => kept("asums", 6e4, async () => {
  const l = await ask(env, 86400, first(now), now + DAY); if (!l) return null; const days = {};
  for (const r of l) for (const k of r.k.split(",")) if (k !== "m") { const o = days[dayOf(r.t)] ??= {}; o[k] = (o[k] || 0) + r.n; }
  return { days, since: Object.keys(days).sort()[0] || null };
});
// Numbers by step or hour, into the three lines o
const newLines = (env, k, sec, from, to) => kept("a" + k, 6e4, async () => { const l = await ask(env, sec, from, to); return l && l.flatMap(r => r.k.split(",").map(k => [(r.t - from) / 1e3 / sec, line(k), r.n])); });
const into = (o, l) => { for (const [i, k, n] of l || []) if (o[k] && i >= 0 && i < o[k].length) o[k][i] += n; return o; };
async function newUsers(env, day, now) {
  const from = day ? Date.parse(day) : first(now), l = await ask(env, 864e5, from, day ? from + DAY : now + DAY, " AND blob2 != ''", true), M = new Map(); // one step for all days
  for (const r of (l || []).sort((a, b) => a.seen - b.seen)) {
    const o = M.get(r.p) || { u: r.p.slice(0, 8), name: "", seen: 0 }; M.set(r.p, o);
    if (r.k !== "m") { o.seen = r.seen; if (r.name) o.name = r.name; }
    for (const k of r.k.split(",")) { const x = k.startsWith("r:") ? "r" : k === "m" || MINE.has(k) ? k : ""; if (x) o[x] = (o[x] || 0) + r.n; }
  }
  return [...M.values()];
}
async function newPerson(env, u, now) {
  const from = first(now), l = await ask(env, STEP / 1e3, from, now + DAY, ` AND blob4 = '${u}'`) || [], days = {}, S = new Map();
  for (const r of l) for (const k of r.k.split(",")) { const x = PK[k.startsWith("r:") ? "r" : k]; if (!x) continue; const d = days[dayOf(r.t)] ??= {}, i = (r.t - from) / STEP + " " + x; d[x] = (d[x] || 0) + r.n; S.set(i, (S.get(i) || 0) + r.n); }
  return { from, days, l: [...S].map(([i, n]) => { const [a, x] = i.split(" "); return [+a, x, n]; }) };
}
// Old and new numbers of the same thing
export const plus = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = typeof v === "number" && k !== "seen" ? (o[k] || 0) + v : k === "seen" ? Math.max(o[k] || 0, v) : v || o[k] || ""; return o; };
export const plusDays = (a, b) => { const o = { ...a }; for (const d in b || {}) o[d] = plus(o[d] || {}, b[d]); return o; };
export const plusUsers = (a, b) => { const M = new Map((a || []).map(x => [x.u, x])); for (const x of b || []) M.set(x.u, plus(M.get(x.u) || {}, x)); return [...M.values()].sort((x, y) => (y.r || 0) - (x.r || 0)).slice(0, 300); };

// ---- The object "stat", days until 2027-01-01 ----
const peopled = q => q("SELECT 1 FROM sqlite_master WHERE name='ud'").length > 0;
// By player (Jo, 2026-12-31), only for those named in OWNER: a day or, without one, all 30. No IDs in the answer
export function users(q, day, now = Date.now()) {
  if (!peopled(q)) return [];
  const M = new Map(); for (const r of q("SELECT pid,k,SUM(n) n FROM ud WHERE day>=? AND day<=? GROUP BY pid,k", day || dayOf(now - (DAYS - 1) * DAY), day || dayOf(now))) { if (!M.has(r.pid)) M.set(r.pid, {}); M.get(r.pid)[r.k] = r.n; }
  const N = new Map(q("SELECT pid,name,seen FROM u").map(r => [r.pid, r]));
  return [...M].map(([p, o]) => ({ u: p.slice(0, 8), name: N.get(p)?.name || "", seen: N.get(p)?.seen || 0, ...o }));
}
// The days of one player (the first 8 characters of the ID)
export function person(q, u, now = Date.now()) {
  const days = {}; if (!peopled(q)) return days; const p = q("SELECT pid FROM u WHERE substr(pid,1,8)=?", u)[0]; if (!p) return days;
  for (const r of q("SELECT day,k,n FROM ud WHERE day>=? AND pid=?", dayOf(first(now)), p.pid)) if (PK[r.k]) (days[r.day] ??= {})[PK[r.k]] = r.n;
  return days;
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
export async function people(env, pid, day, u) {
  if (!pid || !String(env.OWNER || "").split(/[\s,]+/).includes(pid)) return { s: 403, b: { error: "owner" } };
  if (day && !isDay(day)) return { s: 404, b: { error: "unknown" } };
  const now = Date.now(), old = async f => { try { return await f(env.CH.get(env.CH.idFromName("stat"))); } catch { return null; } };
  try {
    const fine = (await newSums(env, now))?.since || null; // from the day after on every number is exact
    if (typeof u === "string") {
      if (!/^[\w-]{8}$/.test(u)) return { s: 404, b: { error: "unknown" } };
      const [o, n] = await Promise.all([old(s => s.statUser(u)), newPerson(env, u, now)]); return { s: 200, b: { now, ...n, days: plusDays(o || {}, n.days), since: fine } };
    }
    const [o, n] = await Promise.all([old(s => s.statUsers(day || "")), newUsers(env, day, now)]); return { s: 200, b: { now, fine, users: plusUsers(o, n) } };
  } catch { return { s: 503, b: { error: "server" } }; }
}
const copy = (o, n) => Object.fromEntries(["q", "c", "m"].map(k => [k, o ? [...o[k]] : Array(n).fill(0)]));
// GET /v1/stat, /v1/stat/2026-12-31 (five-minute steps) and /v1/stat/hours (all days, for the time line). Without an answer of the object (limit reached) the numbers of Cloudflare still come
export async function stat(env, day) {
  const now = Date.now();
  if (day === "hours") {
    const [o, c, n] = await Promise.all([own(env, "h", s => s.statHours()), cloudHours(env, now), newLines(env, "h", 3600, first(now), now + DAY)]);
    return { s: 200, b: { now, from: Date.parse(dayOf(now - (DAYS - 1) * DAY)), ...into(copy(o, 24 * DAYS), n), ...(c ? { q: c } : {}), exact: !!c, down: !o } };
  }
  if (day) {
    if (!isDay(day) || day > dayOf(now) || day < dayOf(now - 34 * DAY)) return { s: 404, b: { error: "unknown" } };
    const t = Date.parse(day), [o, c, n] = await Promise.all([own(env, day, s => s.statSteps(day)), cloudSteps(env, day, now), newLines(env, day, STEP / 1e3, t, t + DAY)]);
    return { s: 200, b: { now, day, ...into(copy(o, SLOTS), n), ...(c ? { q: c } : {}), exact: !!c, down: !o } };
  }
  const [o, c, n] = await Promise.all([own(env, "", s => s.statSums()), cloud(env, now), newSums(env, now)]);
  return { s: 200, b: { now, day: dayOf(now), reset: Date.parse(dayOf(now)) + DAY, free: FREE, since: o && o.since || n && n.since || null, fine: n && n.since || null, own: plusDays(o ? o.days : {}, n ? n.days : {}), cf: c, token: !!env.CF_TOKEN, owner: !!env.OWNER, down: !o } };
}
