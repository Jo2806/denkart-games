// The reminder on the phone, against a local server (wrangler dev) with short times. Run: npm test
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import http from "node:http";
import { createDecipheriv, createECDH, createHmac, createPublicKey, verify } from "node:crypto";
const PORT = 8796, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.WRANGLER || "npx";
const srv = spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--inspector-port", 9331, "--persist-to", "/tmp/challenge-push-" + process.pid, "--var", "OPEN:1500", "--var", "CLOSE:6000", "--var", "KEEP:9000", "--var", "LEADMIN:1000", "--var", "PUSHTEST:http://127.0.0.1:8797"], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", d => log += d); srv.stderr.on("data", d => log += d);
const get = async (p, o) => { const r = await fetch(U + p, o); return { s: r.status, h: r.headers, b: await r.json() }; };
const post = (p, b) => get(p, { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
const NEW = o => ({ name: "Anna", start: Date.now() + 3000, game: "sudoku", mode: "windoku", size: "mittel", level: "schwer", lang: "de", label: { game: "Sudoku", mode: "Windoku", size: "Mittel", level: "Schwer" }, puzzle: { giv: "1..2", secret: "geheim" }, ...o });
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok", t); };
try {
  for (let i = 0; ; i++) { try { await get("/v1/time"); break; } catch { if (i > 80) throw Error("no server\n" + log); await sleep(250); } }
  // reminder: a small push service that opens what it gets, the way a browser does
  const got = [], fail = new Set(["/busy"]), box = http.createServer((q, r) => { const d = []; q.on("data", x => d.push(x)).on("end", () => { got.push({ u: q.url, h: q.headers, b: Buffer.concat(d), at: Date.now() }); r.statusCode = fail.delete(q.url) ? 503 : 201; r.end(); }); }).listen(8797);
  const phone = u => { const k = createECDH("prime256v1"); k.generateKeys(); const auth = Buffer.from("0123456789abcdef"); return { k, auth, sub: { endpoint: "http://127.0.0.1:8797" + u, keys: { p256dh: k.getPublicKey("base64url"), auth: auth.toString("base64url") } } }; };
  const hk = (salt, ikm, info, n) => createHmac("sha256", createHmac("sha256", salt).update(ikm).digest()).update(Buffer.concat([Buffer.from(info), Buffer.from([1])])).digest().subarray(0, n);
  const unseal = (f, b) => { const salt = b.subarray(0, 16), as = b.subarray(21, 86), c = b.subarray(86), ikm = hk(f.auth, f.k.computeSecret(as), Buffer.concat([Buffer.from("WebPush: info\0"), f.k.getPublicKey(), as]), 32);
    const d = createDecipheriv("aes-128-gcm", hk(salt, ikm, "Content-Encoding: aes128gcm\0", 16), hk(salt, ikm, "Content-Encoding: nonce\0", 12)); d.setAuthTag(c.subarray(-16)); const o = Buffer.concat([d.update(c.subarray(0, -16)), d.final()]); assert.equal(o.at(-1), 2); return JSON.parse(o.subarray(0, -1)); };
  const w = await post("/v1/new", NEW({ start: Date.now() + 5000 })), WC = "/v1/c/" + w.b.code, w2 = await post(WC + "/join", { name: "Ben" }), w3 = await post(WC + "/join", { name: "Cem" });
  const f1 = phone("/a"), f2 = phone("/b"), f3 = phone("/busy"), T = { lead: 3, title: "Gleich geht es los", body: "Brücken, 18:00" };
  const p1 = await post(WC + "/push", { token: w.b.token, sub: f1.sub, ...T }), key = (await get("/v1/key")).b.key;
  await post(WC + "/push", { token: w2.b.token, sub: f2.sub, ...T }); await post(WC + "/leave", { token: w2.b.token });
  const bad2 = await post(WC + "/push", { token: w3.b.token, ...T, sub: { ...f3.sub, endpoint: "https://example.org/x" } }), no2 = await post(WC + "/push", { token: "y".repeat(24), sub: f3.sub, ...T });
  await sleep(w.b.start - 3000 - Date.now() + 1200);
  ok("reminder: before the start, readable only for the phone, signed, none after declining, no foreign addresses", () => {
    assert.equal(p1.b.push, w.b.start - 3000); assert.equal(bad2.s, 400); assert.equal(no2.s, 403); assert.deepEqual(got.map(g => g.u), ["/a"]);
    const g = got[0]; assert.ok(g.at >= p1.b.push - 600 && g.at < w.b.start); assert.deepEqual(unseal(f1, g.b), { code: w.b.code, title: T.title, body: T.body }); assert.equal(g.h.urgency, "high");
    const [, t, k] = /^vapid t=(.+), k=(.+)$/.exec(g.h.authorization), [a1, b1, c1] = t.split("."), raw = Buffer.from(k, "base64url"); assert.equal(k, key);
    const pub = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: raw.subarray(1, 33).toString("base64url"), y: raw.subarray(33).toString("base64url") } });
    assert.ok(verify("sha256", Buffer.from(a1 + "." + b1), { key: pub, dsaEncoding: "ieee-p1363" }, Buffer.from(c1, "base64url"))); assert.equal(JSON.parse(Buffer.from(b1, "base64url")).aud, "http://127.0.0.1:8797"); });
  // called off: all who take part hear of it, also after their reminder; not the host, not whoever left
  { const O = { offTitle: "Challenge abgesagt", offBody: "Anna hat abgesagt" }, x = await post("/v1/new", NEW({ start: Date.now() + 9000 })), XC = "/v1/c/" + x.b.code, ph = ["/h", "/early", "/late", "/left", "/old"].map(phone), tk = [x.b.token]; for (const n of ["B", "C", "D", "E"]) tk.push((await post(XC + "/join", { name: n })).b.token);
    const lead = [3, 8, 3, 3, 3]; for (let i = 0; i < 5; i++) await post(XC + "/push", { token: tk[i], sub: ph[i].sub, title: T.title, body: T.body, lead: lead[i], ...(i < 4 ? O : {}) });
    await post(XC + "/leave", { token: tk[3] }); await sleep(2500); const q = u => got.filter(g => g.u === u); const before = q("/early").length; const c = await post(XC + "/cancel", { token: tk[0] }); await sleep(1500);
    ok("called off: told at once, in the words of each app, also after the reminder", () => { assert.equal(c.b.state, "off"); assert.equal(before, 1); assert.equal(q("/early").length, 2); assert.equal(q("/late").length, 1); assert.deepEqual(unseal(ph[2], q("/late")[0].b), { code: x.b.code, title: O.offTitle, body: O.offBody }); assert.deepEqual(["/h", "/left", "/old"].map(u => q(u).length), [0, 0, 0]); });
    const y = await post("/v1/new", NEW({ start: Date.now() + 4500 })), yb = await post("/v1/c/" + y.b.code + "/join", { name: "B" }); await post("/v1/c/" + y.b.code + "/push", { token: yb.b.token, sub: phone("/once").sub, ...T, ...O }); await sleep(6000);
    ok("not called off: one reminder, nothing at the start", () => assert.equal(q("/once").length, 1)); }
  { const x = await post("/v1/new", NEW({ start: Date.now() - 1000, until: Date.now() + 60000 })), XC = "/v1/c/" + x.b.code, b = await post(XC + "/join", { name: "B" }), r = await post(XC + "/push", { token: b.b.token, sub: phone("/run").sub, ...T, offTitle: "Challenge abgesagt", offBody: "-" }); await sleep(600); const none = got.filter(g => g.u === "/run").length; await post(XC + "/cancel", { token: x.b.token }); await sleep(1200);
    ok("flexible and running: no reminder, but told when it is called off", () => { assert.equal(r.b.push, 0); assert.equal(none, 0); assert.equal(got.filter(g => g.u === "/run").length, 1); }); }
  const w4 = await post("/v1/new", NEW({ start: Date.now() + 20000 })); await post("/v1/c/" + w4.b.code + "/push", { token: w4.b.token, sub: f3.sub, ...T, lead: 19 }); await sleep(2500);
  ok("a busy push service is asked again later", () => assert.equal(got.filter(g => g.u === "/busy").length, 1));
  await sleep(Math.max(0, got.find(g => g.u === "/busy").at + 16500 - Date.now()));
  ok("second try", () => assert.equal(got.filter(g => g.u === "/busy").length, 2)); box.close();
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} }
