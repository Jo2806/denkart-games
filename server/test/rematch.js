// The rematch ("again"), against a local server (wrangler dev) with short times. Run: npm test
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const PORT = 8797, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.WRANGLER || "npx";
const srv = spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--inspector-port", 9334, "--persist-to", "/tmp/challenge-rematch-" + process.pid, "--var", "OPEN:1500", "--var", "CLOSE:6000", "--var", "KEEP:9000"], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", d => log += d); srv.stderr.on("data", d => log += d);
const get = async (p, o) => { const r = await fetch(U + p, o); return { s: r.status, h: r.headers, b: await r.json() }; };
const post = (p, b) => get(p, { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
const NEW = o => ({ name: "Anna", start: Date.now() + 3000, game: "sudoku", mode: "windoku", size: "mittel", level: "schwer", lang: "de", label: { game: "Sudoku", mode: "Windoku", size: "Mittel", level: "Schwer" }, puzzle: { giv: "1..2", secret: "geheim" }, ...o });
const names = b => b.players.map(p => [p.rank ?? "-", p.name, p.st].join(" "));
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok", t); };
try {
  for (let i = 0; ; i++) { try { await get("/v1/time"); break; } catch { if (i > 80) throw Error("no server\n" + log); await sleep(250); } }
  // Three play, everybody wants the rematch
  const make = async o => (await post("/v1/new", NEW({ start: Date.now() + 200, until: Date.now() + 30000, ...o }))).b;
  const a = await make(), C = "/v1/c/" + a.code, [b, c, x] = (await Promise.all(["Ben", "Cem", "Udo"].map(name => post(C + "/join", { name })))).map(r => r.b), go = (w, p, o = {}) => post(C + "/" + p, { token: w.token, ...o });
  await sleep(300); for (const w of [a, b, c]) await go(w, "puzzle"); await go(a, "done", { t: 100 }); await go(b, "done", { t: 120 }); await go(x, "leave");
  const [n1, n2, n3] = [await make({ name: "Ben" }), await make({ name: "Cem" }), await make()];
  const bad = await Promise.all([go(b, "again", { code: "ZZZZZ9" }), go(b, "again", { code: a.code }), go(b, "again"), post(C + "/again", { token: "x", code: n1.code }), go(x, "again", { code: n1.code })]);
  ok("no rematch with an unknown code, the same code, without a code, for strangers or who has left", () => { for (const r of bad) assert.ok(r.s >= 400, JSON.stringify(r.b)); });
  const all = await Promise.all([go(b, "again", { code: n1.code }), go(c, "again", { code: n2.code }), go(a, "again", { code: n3.code })]), won = all[0].b.re;
  ok("many at once: all get the same one", () => { assert.ok([n1, n2, n3].some(q => q.code === won.c)); for (const r of all) { assert.equal(r.s, 200); assert.deepEqual(r.b.re, won); } });
  const seen = await go(c, "get"), pub = await get(C);
  ok("players see it, others do not", () => { assert.deepEqual(seen.b.re, won); assert.equal(pub.b.re, undefined); });
  // How many were invited: by ID and with the code, each once, and the host
  const ids = ["a", "b", "c"].map(x => x.repeat(40)), h = await make({ id: ids[0] }), H = "/v1/c/" + h.code, me = async i => (await post("/v1/me", { id: ids[i] })).b.me, one = await get(H);
  await post(H + "/invite", { token: h.token, id: ids[0], to: [await me(1), await me(2)] }); const two = await get(H);
  await post(H + "/join", { name: "Ben", id: ids[1] }); const same = await get(H); await post(H + "/join", { name: "Udo" }); const three = await get(H);
  ok("the number of the invited", () => { assert.equal(one.b.inv, undefined); assert.deepEqual([two, same, three].map(r => [r.b.count, r.b.inv]), [[1, 3], [2, 3], [3, 4]]); });
  const q = [n1, n2, n3].find(q => q.code === won.c), o = [n1, n2, n3].find(q => q.code !== won.c); await post("/v1/c/" + q.code + "/cancel", { token: q.token }); const nx = await go(c, "again", { code: o.code });
  ok("a rematch that was called off may be replaced", () => { assert.equal(nx.b.re.c, o.code); });
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} }
