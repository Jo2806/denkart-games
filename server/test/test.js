// Plays whole challenges against a local server (wrangler dev) with short times. Run: npm test
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const PORT = 8799, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.WRANGLER || "npx";
const srv = spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--persist-to", "/tmp/challenge-test-" + process.pid, "--var", "OPEN:1500", "--var", "CLOSE:6000", "--var", "KEEP:9000"], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", d => log += d); srv.stderr.on("data", d => log += d);
const get = async (p, o) => { const r = await fetch(U + p, o); return { s: r.status, h: r.headers, b: await r.json() }; };
const post = (p, b) => get(p, { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
const NEW = o => ({ name: "Anna", start: Date.now() + 3000, game: "sudoku", mode: "windoku", size: "mittel", level: "schwer", lang: "de", label: { game: "Sudoku", mode: "Windoku", size: "Mittel", level: "Schwer" }, puzzle: { giv: "1..2", secret: "geheim" }, ...o });
const names = b => b.players.map(p => [p.rank ?? "-", p.name, p.st].join(" "));
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok", t); };
try {
  for (let i = 0; ; i++) { try { await get("/v1/time"); break; } catch { if (i > 80) throw Error("no server\n" + log); await sleep(250); } }
  // whole game
  const a = await post("/v1/new", NEW()), C = "/v1/c/" + a.b.code;
  ok("invite", () => { assert.equal(a.s, 200); assert.match(a.b.code, /^[2-9A-HJKMNP-Z]{6}$/); assert.equal(a.b.link, U + "/c/" + a.b.code); assert.equal(a.b.count, 1); assert.equal(a.b.state, "wait"); });
  const [b1, b2, d] = [await post(C + "/join", { name: "Ben" }), await post(C.toLowerCase().replace("/v1/c", "/v1/c") + "/join", { name: "  anna " }), await post(C + "/join", { name: "David", future: 1 })];
  const e = await post(C + "/join", { name: "Emma" }), f = await post(C + "/join", { name: "Finn" });
  ok("same name gets a number, unknown fields are ignored", () => { assert.equal(b2.b.players.find(p => p.id === b2.b.me).name, "anna 2"); assert.equal(d.s, 200); });
  const pub = await get(C);
  ok("nobody sees puzzle or tokens before the start", () => { const s = JSON.stringify(pub.b) + JSON.stringify(b1.b.players); assert.ok(!/geheim|tok/.test(JSON.stringify(pub.b)) && !s.includes(a.b.token)); });
  const early = await post(C + "/puzzle", { token: b1.b.token }), nt = await post(C + "/puzzle", { token: "x".repeat(24) }), de = await post(C + "/done", { token: b1.b.token, t: 5 });
  ok("puzzle and result too early, wrong token", () => { assert.equal(early.s, 425); assert.equal(nt.s, 403); assert.equal(de.s, 409); });
  const again = await post(C + "/join", { name: "Ben", token: b1.b.token });
  await post(C + "/leave", { token: f.b.token });
  ok("accepting twice stays one player, declining takes one away", () => assert.equal(again.b.count, 6));
  await sleep(a.b.puzzleAt - Date.now() + 80);
  const z = await Promise.all([a, b1, b2, d, e].map(x => post(C + "/puzzle", { token: x.b.token })));
  ok("the same puzzle for all, just before the start", () => z.forEach(x => { assert.equal(x.s, 200); assert.deepEqual(x.b.puzzle, z[0].b.puzzle); assert.equal(x.b.puzzle.secret, "geheim"); }));
  await sleep(a.b.start - Date.now() + 1000);
  const late = await post(C + "/join", { name: "Lea" }), cl = await post(C + "/cancel", { token: a.b.token });
  ok("late players may join, no cancelling after the start", () => { assert.equal(late.s, 200); assert.equal(cl.s, 409); });
  await post(C + "/done", { token: b1.b.token, t: 900 }); await post(C + "/done", { token: a.b.token, t: 700 }); await post(C + "/done", { token: a.b.token, t: 1 });
  await post(C + "/giveup", { token: d.b.token }); await post(C + "/done", { token: e.b.token, t: 500, lost: true });
  const r = await post(C + "/done", { token: b2.b.token, t: 99999999 });
  ok("ranking: solved, not solved, playing, gave up; first result counts; no time longer than since the start", () => {
    assert.deepEqual(names(r.b), ["1 Anna done", "2 Ben done", "3 anna 2 done", "- Emma lost", "- Lea in", "- David up"]); assert.equal(r.b.players[0].t, 700); assert.ok(r.b.players[2].t < 5000); assert.equal(r.b.state, "run"); });
  // rules and the extra time for tips
  const ru = await get("/v1/new", { method: "POST", headers: { "cf-connecting-ip": "192.0.2.9" }, body: JSON.stringify(NEW({ name: "Ina", start: Date.now() - 1000, until: Date.now() + 60000, tips: 1, nock: 1, fmt: 2 })) }), RU = "/v1/c/" + ru.b.code;
  await post(RU + "/puzzle", { token: ru.b.token }); await sleep(3500);
  const pe = await post(RU + "/done", { token: ru.b.token, t: 61000, pen: 60000 });
  ok("rules of the host, the time for tips comes on top", () => { assert.equal(ru.b.tips, 1); assert.equal(ru.b.nock, 1); assert.equal(ru.b.fmt, 2); assert.ok(!("tips" in a.b) && !("nock" in a.b)); assert.ok(pe.b.players[0].t >= 60000 && pe.b.players[0].t <= 61000, String(pe.b.players[0].t)); });
  // others meanwhile
  const x = await post("/v1/new", NEW({ name: "Ina", start: Date.now() + 60000 })), X = "/v1/c/" + x.b.code, y = await post(X + "/join", { name: "Uwe" });
  const no = await post(X + "/cancel", { token: y.b.token }), off = await post(X + "/cancel", { token: x.b.token }), jo = await post(X + "/join", { name: "Kai" });
  ok("only the host cancels", () => { assert.equal(no.s, 403); assert.equal(off.b.state, "off"); assert.equal(jo.s, 409); });
  const bad = await Promise.all([NEW({ name: " " }), NEW({ start: 5 }), NEW({ game: "<b>" }), NEW({ puzzle: "x".repeat(210000) }), "{", "[]"].map(q => post("/v1/new", q)));
  ok("wrong invitations are refused", () => assert.deepEqual(bad.map(q => q.s), [400, 400, 400, 413, 400, 400]));
  ok("other pages may ask", () => assert.equal(pub.h.get("access-control-allow-origin"), "*"));
  // page
  const h = await post("/v1/new", NEW({ name: "<img src=x>", start: Date.now() + 90000 })), P = async (l, c = h.b.code) => { const q = await fetch(U + "/c/" + c, { headers: { "accept-language": l } }); return { s: q.status, t: await q.text() }; };
  const de1 = await P("de-DE,de;q=0.9,en;q=0.8"), ko = await P("ko-KR"), it = await P("it"), gone = await P("fr", "ZZZZZZ"), cx = await P("de", x.b.code);
  ok("invitation page in the language of the visitor, names are harmless", () => { assert.match(de1.t, /lädt dich zur Challenge ein/); assert.ok(!de1.t.includes("<img src=x")); assert.match(ko.t, /챌린지/); assert.match(it.t, /invites you/); assert.equal(gone.s, 404); assert.match(cx.t, /abgesagt/); });
  // 25 players, the host included
  const L = "/v1/c/" + h.b.code, js = [];
  for (let i = 0; i < 25; i++) js.push((await post(L + "/join", { name: "P" + i })).s);
  const fl = await get(L);
  ok("at most 25 players", () => { assert.deepEqual(js, [...Array(24).fill(200), 409]); assert.equal(fl.b.count, 25); });
  const { badName } = await import("../src/names.js"), bn = await post("/v1/new", NEW({ name: "H1tler" })), bj = await post(C + "/join", { name: "Sieg Heil" });
  ok("forbidden names are refused, real ones are not", () => {
    assert.equal(bn.b.error, "badname"); if (bj.b.error !== "over") assert.equal(bj.b.error, "badname");
    for (const x of ["Hitler", "adolf hitler", "H.i.t.l.e.r", "HITLER88", "Hiiitler", "N4zi", "Nazi 88", "N a z i", "1488", "Göbbels", "Fuuuck", "fick dich", "Hurensohn", "Pädophil", "n1gg3r", "ヒトラー", "히틀러", "SS", "Hure"]) assert.ok(badName(x), x);
    for (const x of ["Al", "Julian", "Stefan88", "Ignazio", "Nazif", "Nazım", "Adolf", "Assmann", "Dickens", "Cassandra", "Jess", "Anna Zimmer", "Tess", "Essex", "Niger", "Therapist", "Sascha", "Uwe Ficht", "Max 1984", "Peter Fuchs", "Isis", "Kike", "Titus", "Hans Sachs", "さくら", "민준", "Мария", "Anna S. S.", "Lea-Sophie", "Wachtler", "Hechtler", "Adolf Huber", "Anna Achtler", "Adolfo", "Hilter"]) assert.ok(!badName(x), x);
  });
  // end
  await sleep(a.b.end - Date.now() + 100); const o = await get(C);
  ok("closed: who is not ready stays open", () => { assert.equal(o.b.state, "over"); assert.equal(o.b.players.find(p => p.name === "Lea").st, "open"); });
  await sleep(a.b.start + 9000 - Date.now() + 1500); const g = await get(C);
  ok("everything is deleted afterwards", () => assert.equal(g.s, 404));
  // The smallest thing that looks like a JPEG of w x h
  const jp = (w, h) => Buffer.from([255, 216, 255, 224, 0, 4, 0, 0, 255, 192, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 17, 0, 255, 217, 0, 0, 0, 0, 0, 0]).toString("base64");
  // From another address, because the checks above may have used up the invitations of this minute
  const other = b => get("/v1/new", { method: "POST", headers: { "cf-connecting-ip": "192.0.2.7" }, body: JSON.stringify(b) });
  const p1 = await other(NEW({ pic: jp(1200, 630) })), p2 = await other(NEW({ pic: jp(600, 630) })), im = async c => { const q = await fetch(U + "/c/" + c + ".jpg"); return [q.status, q.headers.get("content-type"), (await q.arrayBuffer()).byteLength]; };
  const i1 = await im(p1.b.code), i2 = await im(p2.b.code), g1 = await (await fetch(U + "/c/" + p1.b.code)).text(), g2 = await (await fetch(U + "/c/" + p2.b.code)).text();
  ok("picture for the preview: only a JPEG of the right size", () => { assert.equal(p1.s, 200); assert.deepEqual(i1, [200, "image/jpeg", 29]); assert.equal(i2[0], 404); assert.equal(p2.s, 200); assert.ok(g1.includes(`og:image" content="${U}/c/${p1.b.code}.jpg`)); assert.ok(!g2.includes("og:image")); });
  const wa = await (await fetch(U + "/c/" + p1.b.code, { headers: { "user-agent": "WhatsApp/2.24" } })).text();
  ok("title of the preview names who invites", () => assert.ok(wa.includes('og:title" content="Einladung zur Challenge von Anna"')));
  const busy = []; for (let i = 0; i < 12; i++) busy.push((await post("/v1/new", NEW({ start: Date.now() + 5e5 }))).s);
  ok("no flood of invitations", () => assert.ok(busy.includes(429)));
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} }
