// A flexible challenge, against a local server (wrangler dev) with short times. Run: npm test
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const PORT = 8795, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.WRANGLER || "npx";
const srv = spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--inspector-port", 9332, "--persist-to", "/tmp/challenge-flex-" + process.pid, "--var", "OPEN:1500", "--var", "CLOSE:6000", "--var", "KEEP:9000"], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", d => log += d); srv.stderr.on("data", d => log += d);
const get = async (p, o) => { const r = await fetch(U + p, o); return { s: r.status, h: r.headers, b: await r.json() }; };
const post = (p, b) => get(p, { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
const NEW = o => ({ name: "Anna", start: Date.now() + 3000, game: "sudoku", mode: "windoku", size: "mittel", level: "schwer", lang: "de", label: { game: "Sudoku", mode: "Windoku", size: "Mittel", level: "Schwer" }, puzzle: { giv: "1..2", secret: "geheim" }, ...o });
const names = b => b.players.map(p => [p.rank ?? "-", p.name, p.st].join(" "));
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok", t); };
try {
  for (let i = 0; ; i++) { try { await get("/v1/time"); break; } catch { if (i > 80) throw Error("no server\n" + log); await sleep(250); } }
  const s0 = Date.now() + 1500, a = await post("/v1/new", NEW({ name: "Anna", start: s0, until: s0 + 6000 })), C = "/v1/c/" + a.b.code, go = (w, p, o = {}) => post(C + "/" + p, { token: w.b.token, ...o });
  const [b, c, d, e] = [await post(C + "/join", { name: "Ben" }), await post(C + "/join", { name: "Cem" }), await post(C + "/join", { name: "Dan" }), await post(C + "/join", { name: "Eva" })];
  const early = await go(a, "puzzle"), done0 = await go(a, "done", { t: 5 });
  ok("until is told, nobody gets the puzzle before the start", () => { assert.equal(a.b.until, s0 + 6000); assert.equal(a.b.puzzleAt, s0); assert.equal(early.s, 425); assert.equal(done0.s, 409); });
  await sleep(s0 - Date.now() + 60); const a1 = await go(a, "puzzle"), ba = a1.b.players.find(p => p.name === "Anna").begin;
  await sleep(1500); const b1 = await go(b, "puzzle"), a2 = await go(a, "puzzle"), un = await go(c, "done", { t: 5 });
  ok("everybody has an own start, asking again does not move it", () => { const g = n => a2.b.players.find(p => p.name === n).begin; assert.equal(g("Anna"), ba); assert.ok(g("Ben") - ba > 1300); assert.equal(g("Cem"), undefined); assert.equal(un.s, 409); });
  await sleep(900); await go(b, "done", { t: 800 }); const r = await go(a, "done", { t: 2200 });
  ok("the time counts from the own start", () => { assert.deepEqual(names(r.b).slice(0, 2), ["1 Ben done", "2 Anna done"]); assert.equal(r.b.players[0].t, 800); assert.equal(r.b.state, "run"); });
  await go(d, "puzzle"); const lv = await go(e, "leave"); await sleep(s0 + 6000 - Date.now() + 100);
  const no = await go(c, "puzzle"), jo = await post(C + "/join", { name: "Gil" }), run = await go(d, "get"), re = await go(d, "puzzle");
  ok("after the end nobody begins, whoever has begun goes on", () => { assert.equal(lv.s, 200); assert.equal(no.s, 409); assert.equal(jo.s, 409); assert.equal(re.s, 200); assert.equal(run.b.state, "run"); assert.deepEqual(names(run.b), ["1 Ben done", "2 Anna done", "- Dan in", "- Cem none"]); });
  const f = await go(d, "done", { t: 3000 }); ok("over as soon as the last one is ready", () => { assert.equal(f.b.state, "over"); assert.equal(f.b.players[2].rank, 3); });
  const w = await Promise.all([{ until: 5 }, { until: "x" }, { start: Date.now() + 6e4, until: Date.now() + 5e4 }, { start: Date.now() + 6e4, until: Date.now() + 40 * 864e5 }].map(o => post("/v1/new", NEW(o))));
  ok("wrong ends are refused", () => assert.deepEqual(w.map(q => q.b.error), ["until", "until", "until", "until"]));
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} }
