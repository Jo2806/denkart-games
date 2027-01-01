// The count for "Server" in the settings, with a made-up Cloudflare. Run: npm test
import { spawn } from "node:child_process";
import http from "node:http";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { person, plusDays, plusUsers, sums, users } from "../src/stat.js";
const PORT = 8795, CP = 8794, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms)), today = new Date().toISOString().slice(0, 10), DAY = 864e5, back = n => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);
// Analytics Engine: the points in a real database, so that the real questions are asked
const db = new DatabaseSync(":memory:"); db.exec("CREATE TABLE logitopia_challenge(timestamp INTEGER, _sample_interval INTEGER, double1 REAL, blob1 TEXT, blob2 TEXT, blob3 TEXT, blob4 TEXT)");
for (const [k, f] of [["intDiv", (a, b) => Math.floor(a / b)], ["toUInt32", a => a], ["toDateTime", a => a]]) db.function(k, f);
const point = (o, t = Date.now()) => db.prepare("INSERT INTO logitopia_challenge VALUES(?,1,?,?,?,?,?)").run(Math.floor(t / 1e3), o.doubles[0], ...o.blobs);
const asked = []; let points = 0;
const cf = http.createServer((q, r) => { let s = ""; q.on("data", d => s += d); q.on("end", () => {
  if (q.url === "/point") { points++; point(JSON.parse(s)); return r.end(); }
  r.setHeader("content-type", "application/json"); if (q.headers.authorization !== "Bearer T") { r.statusCode = 403; return r.end("{}"); }
  if (q.url === "/accounts") return r.end('{"result":[{"id":"ACC"}]}');
  if (q.url === "/accounts/ACC/analytics_engine/sql") return r.end(JSON.stringify({ meta: [], data: db.prepare(s.replace(" FORMAT JSON", "")).all().map(x => ({ ...x, n: String(x.n) })) })); // big numbers come as text
  const { query, variables: v } = JSON.parse(s); asked.push([query, v]); const out = x => r.end(JSON.stringify(x ? { data: { viewer: { accounts: [{ x }] } }, errors: null } : { data: null, errors: [{ message: "no" }] }));
  assert.equal(v.a, "ACC");
  if (Date.parse(v.t) - Date.parse(v.f) > 10 * DAY) return out(null); // like a plan that allows only a week
  if (/datetimeFiveMinutes/.test(query)) return out([{ dimensions: { datetimeFiveMinutes: today + "T00:05:00Z" }, sum: { requests: 7 } }]);
  if (/datetimeHour/.test(query)) return out([{ dimensions: { datetimeHour: today + "T00:00:00Z" }, sum: { requests: 44 } }]);
  if (/Invocations/.test(query)) return out(/durable/.test(query) ? [{ dimensions: { date: back(3) }, sum: { requests: 99930 } }, { dimensions: { date: today }, sum: { requests: 1234 } }] : [{ dimensions: { date: today }, sum: { requests: 900 } }]);
  if (/Periodic/.test(query)) return out([{ dimensions: { date: today }, sum: { activeTime: 1e9, rowsRead: 50, rowsWritten: 60 } }]);
  if (/durableObjectsSqlStorageGroups/.test(query)) return out([{ dimensions: { date: back(3) }, max: { storedBytes: 4096 } }]);
  out(null); }); }).listen(CP);
const bin = process.env.WRANGLER || "npx";
const start = (...v) => spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--inspector-port", 9335, "--persist-to", "/tmp/challenge-stat-" + process.pid, ...["SAMPLE:1", "AETEST:http://127.0.0.1:" + CP + "/point", "CFAPI:http://127.0.0.1:" + CP, ...v].flatMap(x => ["--var", x])], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
const ID = "A".repeat(40); let log = "", srv = start("CF_TOKEN:T"); const hear = () => { srv.stdout.on("data", d => log += d); srv.stderr.on("data", d => log += d); }; hear();
const get = async (p, o) => { const r = await fetch(U + p, o); return { s: r.status, b: await r.json() }; }, post = (p, b) => get(p, { method: "POST", body: JSON.stringify(b) });
const up = async () => { for (let i = 0; ; i++) { try { await get("/v1/time"); break; } catch { if (i > 80) throw Error("no server\n" + log); await sleep(250); } } };
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok", t); };
try {
  await up();
  const a = (await post("/v1/new", { name: "Anna", start: Date.now() - 100, until: Date.now() + 6e5, game: "sudoku", mode: "classic", size: "klein", level: "leicht", lang: "de", label: {}, puzzle: { a: 1 }, id: ID })).b, C = "/v1/c/" + a.code, b = (await post(C + "/join", { name: "Ben", id: "B".repeat(40) })).b, c = (await post(C + "/join", { name: "Cem" })).b;
  await post(C + "/join", { name: "Ben", token: b.token });
  for (const w of [a, a, b, c]) await post(C + "/puzzle", { token: w.token });
  await post(C + "/done", { token: a.token, t: 5 }); await post(C + "/done", { token: a.token, t: 5 }); await post(C + "/giveup", { token: b.token }); await post(C + "/done", { token: c.token, lost: true });
  await sleep(500);
  const s = (await get("/v1/stat")).b, o = s.own[today];
  ok("what happens is counted once", () => { for (const [k, v] of Object.entries({ new: 1, flex: 1, "g:sudoku": 1, join: 2, begin: 3, play: 1, done: 1, up: 1, lost: 1 })) assert.equal(o[k], v, k + " " + JSON.stringify(o)); });
  ok("the calls too, by kind", () => { assert.equal(o["r:play"], 12); assert.equal(o["r:stat"], undefined); });
  ok("reset at the next 00:00 UTC, the first day of the exact count", () => { assert.equal(s.fine, today); assert.equal(s.since, today); assert.equal(s.reset % DAY, 0); assert.ok(s.reset > s.now && s.reset - s.now <= DAY); });
  ok("no codes, names or tokens in it", () => assert.ok(!JSON.stringify(s).includes(a.code) && !/Anna|Ben/.test(JSON.stringify(s)) && !JSON.stringify(s).includes(a.token)));
  const d = (await get("/v1/stat/" + today)).b, sum = l => l.reduce((x, y) => x + y, 0);
  ok("five-minute steps", () => { assert.equal(d.q.length, 288); assert.equal(sum(d.c), 1); assert.equal(sum(d.q), 7); assert.equal(d.exact, true); });
  const hh = (await get("/v1/stat/hours")).b; ok("hours of 30 days", () => { assert.equal(hh.c.length, 720); assert.equal(sum(hh.c.slice(696)), 1); assert.equal(sum(hh.q.slice(0, 696)), 0); assert.equal(hh.q[696], 44); assert.equal(hh.from % DAY, 0); });
  const bad = await Promise.all(["2020-01-01", "x", "2999-01-01", "2026-99-99"].map(x => get("/v1/stat/" + x)));
  ok("other days are refused", () => bad.forEach(r => assert.equal(r.s, 404)));
  const me = (await post("/v1/me", { id: ID })).b.me; await post("/v1/me", { id: ID }); await sleep(300);
  ok("nobody sees the players while no owner is named", () => assert.equal(s.owner, false)); const no0 = await post("/v1/stat/users", { id: ID });
  process.kill(-srv.pid); await sleep(1500); srv = start("OWNER:XYZ, " + me, "CF_TOKEN:T"); hear(); await up();
  const t = (await get("/v1/stat")).b, k = asked.length; await get("/v1/stat"); const e = (await get("/v1/stat/" + today)).b;
  ok("numbers of Cloudflare, also of days before the count; days between are 0; the size stays until it is measured again", () => { assert.equal(t.cf[back(3)].req, 99930); assert.equal(t.cf[back(2)].req, 0); assert.deepEqual(t.cf[today], { req: 1234, gbs: 128, rr: 50, rw: 60, wrk: 900, store: 4096 }); assert.equal(t.own[today].play, 1); });
  ok("many looks, one question; exact steps", () => { assert.equal(asked.length, k + 1); assert.equal(e.exact, true); assert.equal(e.q[1], 7); assert.equal(sum(e.q), 7); });
  ok("the token never shows", () => assert.ok(!/"T"|ACC/.test(JSON.stringify([t, e]))));
  const pu = await post("/v1/stat/users", { id: ID, day: today }), al = await post("/v1/stat/users", { id: ID }), no = await Promise.all([post("/v1/stat/users", { id: "B".repeat(40) }), post("/v1/stat/users", { id: me }), post("/v1/stat/users", {}), get("/v1/stat/users"), post("/v1/stat/users", { id: [ID] })]);
  ok("players only for the owner", () => { assert.equal(no0.s, 403); assert.deepEqual(no.map(r => r.s), [403, 403, 403, 404, 403]); assert.ok(no.every(r => !r.b.users)); });
  ok("by player", () => { const A = pu.b.users.find(x => x.name === "Anna"), B = pu.b.users.find(x => x.name === "Ben"); assert.equal(pu.b.users.length, 2); for (const [k, v] of Object.entries({ new: 1, begin: 1, done: 1, r: 7 })) assert.equal(A[k], v, k + JSON.stringify(A)); for (const [k, v] of Object.entries({ join: 1, begin: 1, up: 1, r: 4 })) assert.equal(B[k], v, k + JSON.stringify(B)); assert.ok(!JSON.stringify(pu.b).includes(me)); assert.equal(al.b.users.length, 2); });
  const au = pu.b.users.find(x => x.name === "Anna").u, one = (await post("/v1/stat/users", { id: ID, u: au })).b, tot = k => sum(one.l.filter(x => x[1] === k).map(x => x[2]));
  ok("one player over time", () => { assert.equal(au.length, 8); assert.equal(one.since, today); assert.equal(tot("q"), 7); assert.equal(tot("c"), 1); assert.deepEqual(one.days[today], { q: 7, c: 1 }); assert.ok(one.l.every(x => x[0] >= 29 * 288 && x[0] < 30 * 288)); });
  const ne = await Promise.all([post("/v1/stat/users", { id: "B".repeat(40), u: au }), post("/v1/stat/users", { id: ID, u: "%" }), post("/v1/stat/users", { id: ID, u: "zzzzzzzz" })]);
  ok("only for the owner; an unknown one is empty", () => { assert.equal(ne[0].s, 403); assert.equal(ne[1].s, 404); assert.deepEqual(ne[2].b.l, []); });
  const eh = (await get("/v1/stat/hours")).b; ok("exact hours", () => { assert.equal(eh.q[696], 44); assert.equal(sum(eh.c), 1); });
  process.kill(-srv.pid); await sleep(1500); srv = start("CF_TOKEN:wrong"); hear(); await up();
  const w = (await get("/v1/stat")).b; ok("a wrong token: no numbers, no error", () => { assert.equal(w.cf, null); assert.equal(w.token, true); assert.deepEqual(w.own, {}); assert.equal(w.down, false); });
  // Without SAMPLE, as in real life: one point for each call of a player, and not one call more of an object
  process.kill(-srv.pid); await sleep(1500); srv = start("SAMPLE:0", "CF_TOKEN:T"); hear(); await up(); const p0 = points; for (let i = 0; i < 30; i++) await get(C); await sleep(400);
  ok("one note for each call", () => assert.equal(points - p0, 30));
  // Days before the change come from the old object
  const O = new DatabaseSync(":memory:"), q = (s, ...v) => O.prepare(s).all(...v), y = back(1), P = "K".repeat(16); O.exec("CREATE TABLE d(day,k,n); CREATE TABLE ud(day,pid,k,n); CREATE TABLE u(pid,name,seen)");
  q("INSERT INTO d VALUES(?,'new',2)", y); q("INSERT INTO ud VALUES(?,?,'r',40)", y, P); q("INSERT INTO ud VALUES(?,?,'begin',2)", y, P); q("INSERT INTO u VALUES(?,'Old',5)", P);
  ok("old and new numbers together", () => {
    assert.deepEqual(plusDays(sums(q).days, { [y]: { new: 1 }, [today]: { new: 3 } }), { [y]: { new: 3 }, [today]: { new: 3 } }); assert.deepEqual(plusDays(person(q, P.slice(0, 8)), { [y]: { q: 1 } }), { [y]: { q: 41, c: 2 } }); assert.deepEqual(person(q, "zzzzzzzz"), {});
    assert.deepEqual(plusUsers(users(q), [{ u: P.slice(0, 8), name: "New", seen: 9, r: 2 }, { u: "x", name: "", seen: 1, r: 50 }]), [{ u: "x", name: "", seen: 1, r: 50 }, { u: P.slice(0, 8), name: "New", seen: 9, r: 42, begin: 2 }]); });
  // The daily limit of the free plan is reached: every call of an object fails
  process.kill(-srv.pid); await sleep(1500); srv = start("FAIL:Exceeded allowed volume of requests in Durable Objects free tier."); hear(); await up();
  const li = await Promise.all([post("/v1/new", { name: "Anna", start: Date.now() + 6e4, game: "sudoku", mode: "classic", size: "klein", level: "leicht", lang: "de", label: {}, puzzle: { a: 1 }, id: ID }), post(C + "/join", { name: "Eva" }), post(C + "/done", { token: c.token, t: 5 }), post("/v1/me", { id: ID }), get(C)]);
  ok("the limit is reached: every answer says so, and until when", () => li.forEach(r => { assert.equal(r.s, 503, JSON.stringify(r)); assert.equal(r.b.error, "limit"); assert.equal(r.b.reset % DAY, 0); assert.ok(r.b.reset > Date.now()); }));
  const lp = await fetch(U + "/c/" + a.code, { headers: { "accept-language": "de" } }), lt = await lp.text(); ok("the page of the invitation too", () => { assert.equal(lp.status, 503); assert.ok(/Tageslimit unseres Servers ist erreicht. Ab \d+:\d\d/.test(lt), lt.slice(0, 300)); });
  process.kill(-srv.pid); await sleep(1500); srv = start("FAIL:anything else"); hear(); await up();
  const el = await get(C); ok("another failure stays what it was", () => { assert.equal(el.s, 500); assert.equal(el.b.error, "server"); });
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} cf.close(); }
