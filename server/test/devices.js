// Connected devices ("Meine Geräte"), against a local server (wrangler dev) with short times. Run: npm test
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const PORT = 8796, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.WRANGLER || "npx";
const srv = spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--inspector-port", 9333, "--persist-to", "/tmp/challenge-dev-" + process.pid, "--var", "CODE:1500", "--var", "GKEEP:6000"], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let log = "", ip = 1; srv.stdout.on("data", d => log += d); srv.stderr.on("data", d => log += d);
const post = async (p, b) => { const r = await fetch(U + "/v1/g/" + p, { method: "POST", headers: { "cf-connecting-ip": "10.1.0." + ip++ }, body: JSON.stringify(b) }); return { s: r.status, b: await r.json() }; };
const D = i => "Device" + String(i).repeat(10).slice(0, 10).replace(/[01]/g, "z"), A = r => ({ gid: r.b.gid, tok: r.b.tok });
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok", t); };
try {
  for (let i = 0; ; i++) { try { await fetch(U + "/v1/time"); break; } catch { if (i > 80) throw Error("no server\n" + log); await sleep(250); } }
  const a = await post("new", { dev: D("a"), n: "iPhone" }); await post("sync", { ...A(a), h: "h1", b: "one" });
  const c = await post("code", A(a)), l = await post("look", { code: c.b.code.toLowerCase() }), b = await post("join", { code: c.b.code, dev: D("b"), n: "iPhone" }), again = await post("join", { code: c.b.code, dev: D("c"), n: "x" });
  ok("a code shows the data, connects once, equal names get a number", () => { assert.match(c.b.code, /^[2-9A-Z]{6}$/); assert.equal(l.b.blobs[D("a")], "one"); assert.deepEqual(b.b.devs.map(d => d.n), ["iPhone", "iPhone 2"]); assert.equal(again.s, 404); assert.notEqual(a.b.tok, b.b.tok); });
  const s1 = await post("sync", { ...A(b), h: "h2", b: "two" }), s2 = await post("sync", { ...A(b), have: { [D("a")]: "h1" } }), s3 = await post("sync", { ...A(a) });
  ok("everybody gets only what is new and from others", () => { assert.deepEqual(s1.b.blobs, { [D("a")]: { h: "h1", b: "one" } }); assert.deepEqual(s2.b.blobs, {}); assert.deepEqual(s3.b.blobs, { [D("b")]: { h: "h2", b: "two" } }); });
  const w = await Promise.all([post("sync", { gid: a.b.gid, tok: "x" }), post("sync", { gid: "y", tok: a.b.tok }), post("new", { dev: "?" }), post("look", { code: "222222" }), post("sync", { ...A(a), h: "h", b: "x".repeat(1200001) })]);
  ok("strangers and wrong data are refused", () => assert.deepEqual(w.map(r => r.b.error), ["gone", "gone", "dev", "unknown", "large"]));
  const c2 = await post("code", A(a)), c3 = await post("code", A(b)), old = await post("look", { code: c2.b.code }); await sleep(1600); const late = await post("look", { code: c3.b.code });
  ok("a new code ends the last one, after its time it is gone", () => { assert.equal(old.s, 404); assert.equal(late.s, 404); });
  const nm = await post("name", { ...A(a), i: D("b"), n: "iPad" }), rec = await post("rec", A(a)), r1 = await post("join", { code: rec.b.rec, dev: D("c"), n: "Neu" }), r2 = await post("look", { code: rec.b.rec });
  ok("renaming, the recovery code stays valid", () => { assert.equal(nm.b.devs[1].n, "iPad"); assert.match(rec.b.rec, /^[2-9A-Z]{16}$/); assert.equal(r1.s, 200); assert.equal(r2.s, 200); });
  const o = await post("off", { ...A(a), i: D("b") }), gone = await post("sync", A(b)), keep = await post("sync", A(r1));
  ok("a device taken out can't go on, its data stays", () => { assert.equal(o.b.devs.length, 2); assert.equal(gone.b.error, "gone"); assert.equal(keep.b.blobs[D("b")].b, "two"); });
  await post("off", { ...A(a), i: D("a") }); await post("off", { ...A(r1), i: D("c") }); const e = [await post("sync", A(r1)), await post("look", { code: rec.b.rec })];
  ok("the last device deletes everything", () => assert.deepEqual(e.map(r => r.b.error), ["gone", "unknown"]));
  const f = await post("new", { dev: D("a"), n: "A" }), fr = await post("rec", A(f)); for (let i = 0; i < 7; i++) await post("join", { code: fr.b.rec, dev: D("pqrstuv"[i]), n: "G" }); const nine = await post("join", { code: fr.b.rec, dev: D("w"), n: "G" });
  ok("eight devices at most", () => assert.equal(nine.b.error, "full"));
  await sleep(6500); const u = [await post("sync", A(f)), await post("look", { code: fr.b.rec })];
  ok("unused for long: everything is deleted", () => assert.deepEqual(u.map(r => r.b.error), ["gone", "unknown"]));
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} }
