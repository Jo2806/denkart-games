// Plays whole challenges against a local server (wrangler dev) with short times. Run: npm test
import { spawn } from "node:child_process";
import http from "node:http";
import assert from "node:assert/strict";
const PORT = 8799, PP = 8798, U = "http://127.0.0.1:" + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.WRANGLER || "npx";
const srv = spawn(bin, [...(bin === "npx" ? ["wrangler"] : []), "dev", "--port", PORT, "--persist-to", "/tmp/challenge-test-" + process.pid, "--var", "OPEN:1500", "--var", "CLOSE:6000", "--var", "KEEP:9000", "--var", "PUSHTEST:http://127.0.0.1:" + PP], { cwd: new URL("..", import.meta.url).pathname, detached: true, stdio: ["ignore", "pipe", "pipe"] });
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
  {
    const mk = async ip => { const h = await get("/v1/new", { method: "POST", headers: { "cf-connecting-ip": ip }, body: JSON.stringify(NEW({ name: "Ina", start: Date.now() - 1000, until: Date.now() + 60000 })) }), K = "/v1/c/" + h.b.code, g = await post(K + "/join", { name: "Uwe" }); return [K, h.b.token, g.b.token]; };
    const [K, h1, g1] = await mk("192.0.2.21"), [M, h2, g2] = await mk("192.0.2.22");
    await post(K + "/puzzle", { token: h1 }); const o1 = await post(K + "/cancel", { token: h1 }), p1 = await post(K + "/puzzle", { token: g1 });
    await post(M + "/puzzle", { token: g2 }); const o2 = await post(M + "/cancel", { token: h2 });
    ok("flexible: called off after the start only until another player has begun", () => { assert.equal(o1.b.state, "off"); assert.equal(p1.s, 409); assert.equal(o2.s, 409); assert.equal(o2.b.error, "started"); });
  }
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
  const hd = await fetch(U + "/c/" + p1.b.code + ".jpg", { method: "HEAD" }), hp = await fetch(U + "/c/" + p1.b.code, { method: "HEAD" }), h0 = await fetch(U + "/c/" + p2.b.code + ".jpg", { method: "HEAD" });
  ok("chat apps may ask for the headers first (HEAD)", () => { assert.equal(hd.status, 200); assert.equal(hd.headers.get("content-type"), "image/jpeg"); assert.equal(hp.status, 200); assert.equal(h0.status, 404); });
  const wa = await (await fetch(U + "/c/" + p1.b.code, { headers: { "user-agent": "WhatsApp/2.24" } })).text();
  ok("title of the preview names who invites", () => assert.ok(wa.includes('og:title" content="Einladung zur Challenge von Anna"')));
  {
  // Fixed player ID: a small push service of our own hears what is sent (PUSHTEST)
  const got = []; const ps = http.createServer((q, r) => { const c = []; q.on("data", d => c.push(d)); q.on("end", () => { got.push([q.url, q.headers.topic, Buffer.concat(c).length]); r.writeHead(q.url === "/gone" ? 410 : 201); r.end(); }); }).listen(PP);
  const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]); const raw = await crypto.subtle.exportKey("raw", kp.publicKey), u64 = b => Buffer.from(b).toString("base64url"), sub = x => ({ endpoint: `http://127.0.0.1:${PP}/${x}`, keys: { p256dh: u64(raw), auth: u64(new Uint8Array(16)) } });
  const ID = k => k.repeat(32), me = (k, o = {}) => post("/v1/me", { id: ID(k), ...o }), w = { title: "Einladung", body: "{name}: {spiel}", lang: "de" };
  const mh = await me("h"), ma = await me("a", { sub: sub("a"), ...w }), mb = await me("b", { sub: sub("gone"), ...w }), mx = await me("x"), wrong = await post("/v1/me", { id: "short" });
  ok("the ID others see is only a hash, the same every time", () => { assert.match(mh.b.me, /^[2-9A-HJKMNP-Z]{16}$/); assert.notEqual(mh.b.me, ma.b.me); assert.equal(ma.b.push, 1); assert.equal(wrong.s, 400); });
  const q1 = await other(NEW({ name: "Ina", start: Date.now() + 6e4, id: ID("h") })), Q = "/v1/c/" + q1.b.code, T = { token: q1.b.token };
  const pubq = await get(Q), iv = await post(Q + "/invite", { ...T, to: [ma.b.me, mb.b.me, ma.b.me, mh.b.me, "nonsense", 5] }), iv2 = await post(Q + "/invite", { ...T, to: [ma.b.me] });
  ok("the host invites known players, nobody twice and not oneself", () => { assert.equal(iv.b.invited, 2); assert.equal(iv2.b.invited, 0); });
  ok("only players see the IDs of the others, the secret never appears", () => { assert.ok(!JSON.stringify(pubq.b).includes("pid")); assert.equal(q1.b.players[0].pid, mh.b.me); assert.ok(!JSON.stringify(iv.b).includes(ID("h"))); });
  const la = await me("a"), lx = await me("x"), lb = await me("b");
  ok("the invitation lies in the app of the invited one, with a notification", () => { assert.deepEqual(la.b.invites.map(i => [i.code, i.from, i.name]), [[q1.b.code, mh.b.me, "Ina"]]); assert.equal(lx.b.invites.length, 0); assert.deepEqual(got.map(g => [g[0], g[1]]).sort(), [["/a", q1.b.code], ["/gone", q1.b.code]]); assert.ok(got[0][2] > 100); assert.equal(lb.b.push, 0); });
  const j1 = await post(Q + "/join", { name: "Ada", id: ID("a") }), j2 = await post(Q + "/join", { name: "Ada", id: ID("a") }), nh = await post(Q + "/invite", { token: j1.b.token, to: [mx.b.me] });
  ok("accepted in the app and again by the link: one player; only the host invites", () => { assert.equal(j2.b.count, 2); assert.equal(j2.b.token, j1.b.token); assert.equal(j1.b.players.find(p => p.id === j1.b.me).pid, ma.b.me); assert.equal(nh.s, 403); });
  const dr = await me("a", { drop: [q1.b.code] }), bl = await me("b", { block: [mh.b.me] });
  const q2 = await other(NEW({ name: "Ina", start: Date.now() + 6e4, id: ID("h") })); await post("/v1/c/" + q2.b.code + "/invite", { token: q2.b.token, to: [mb.b.me, mx.b.me] });
  const b2 = await me("b"), x2 = await me("x");
  ok("answered invitations go away, a blocked player can not invite", () => { assert.equal(dr.b.invites.length, 0); assert.equal(bl.b.invites.length, 0); assert.equal(b2.b.invites.length, 0); assert.equal(x2.b.invites.length, 1); });
  const o1 = await other(NEW({ name: "Alt", start: Date.now() + 6e4 })), o2 = await post("/v1/c/" + o1.b.code + "/invite", { token: o1.b.token, to: [mx.b.me] }), o3 = await post("/v1/c/" + o1.b.code + "/get", { token: o1.b.token, id: ID("h") });
  ok("an older app without ID plays on, and gets one after its update", () => { assert.equal(o1.s, 200); assert.ok(!("pid" in o1.b.players[0])); assert.equal(o2.b.error, "id"); assert.equal(o3.b.players[0].pid, mh.b.me); });
  ps.close();
  }
  // Wordle and Kalkule: the fewest tries win, then the time (Jo, 2026-12-30)
  {
    const mk = async o => { const h = await other(NEW({ game: "wordle", mode: "classic", size: "5", level: "", start: Date.now() + 1700, ...o })), c = "/v1/c/" + h.b.code, g = [h]; for (const n of ["Ben", "Cem", "Dora", "Eva"]) g.push(await post(c + "/join", { name: n })); await sleep(h.b.start - Date.now() + 900); return [c, g]; };
    const [[c1, g1], [c2, g2]] = await Promise.all([mk({ tries: 1, fmt: 3 }), mk({})]), fin = [[300, 5], [800, 3], [500, 3], [800, 3], [100, 6, true]]; let r1, r2;
    for (let i = 0; i < 5; i++) { const [t, n, lost] = fin[i]; r1 = await post(c1 + "/done", { token: g1[i].b.token, t, n, lost }); r2 = await post(c2 + "/done", { token: g2[i].b.token, t, n, lost }); }
    ok("the fewest tries win, the time decides between equal ones", () => { assert.equal(r1.b.tries, 1); assert.deepEqual(names(r1.b), ["1 Cem done", "2 Ben done", "2 Dora done", "4 Anna done", "- Eva lost"]); assert.deepEqual(r1.b.players.map(p => p.n), [3, 3, 3, 5, 6]); });
    ok("without tries it stays the time, as with older apps", () => { assert.ok(!("tries" in r2.b)); assert.deepEqual(names(r2.b).slice(0, 2), ["1 Anna done", "2 Cem done"]); assert.ok(r2.b.players.every(p => !("n" in p))); });
    // The guesses (Jo, 2026-12-30): only for those who have finished or given up themselves
    {
      const [c, g] = await mk({ tries: 1, fmt: 3 }), at = (x, i) => x.b.players.find(p => p.id === i + 1).w, W = ["STERN:aapaa", "LAMPE:ccccc"], see = i => post(c + "/get", { token: g[i].b.token });
      const own = await post(c + "/done", { token: g[1].b.token, t: 300, n: 2, w: W }), still = await see(0), pub = await get(c);
      await post(c + "/done", { token: g[2].b.token, t: 400, n: 2, w: ["<b>:aaa"] }); await post(c + "/done", { token: g[3].b.token, t: 400, n: 2, w: ["3*5=15:aapcaa/cccccc"] });
      const up = await post(c + "/giveup", { token: g[4].b.token, w: ["ORGEL:aaaap"] }), aft = await see(1);
      ok("guesses are hidden while playing", () => { assert.deepEqual(at(own, 1), W); assert.ok(!/STERN/.test(JSON.stringify(still.b) + JSON.stringify(pub.b))); });
      ok("guesses show after finishing or giving up, only in the right form", () => { assert.deepEqual(at(up, 1), W); assert.equal(at(aft, 2), undefined); assert.deepEqual(at(aft, 3), ["3*5=15:aapcaa/cccccc"]); assert.deepEqual(at(aft, 4), ["ORGEL:aaaap"]); assert.equal(at(aft, 0), undefined); });
    }
  }
  // Profile pictures (Jo, 2026-12-30)
  {
    const h = await other(NEW({ name: "Ina", start: Date.now() + 6e4, av: "schaf" })), c = "/v1/c/" + h.b.code, u = await post(c + "/join", { name: "Uwe", av: "wolf" }), o = await post(c + "/join", { name: "Alt" }), w = await post(c + "/join", { name: "Wer", av: "<img>" });
    const p0 = await get(c), g1 = await post(c + "/get", { token: u.b.token, av: "" }), g2 = await post(c + "/get", { token: u.b.token }), av = q => q.b.players.map(p => p.av);
    ok("pictures: seen by all, may change, older apps and wrong keys have none", () => { assert.deepEqual(av(p0), ["schaf", "wolf", undefined, undefined]); assert.deepEqual(av(g1), ["schaf", "", undefined, undefined]); assert.deepEqual(av(g2), av(g1)); assert.equal(w.s, 200); });
  }
  {
    const I = c => c.repeat(40), m = o => post("/v1/me", { id: I("k"), ...o }), a = await m({ av: "eule" }), f = async () => (await post("/v1/faces", { ids: [a.b.me, "Z".repeat(16), "x", 5] })).b.faces, f1 = await f(); await m({ sub: null }); const f2 = await f(); await m({ av: "<b>" }); const f3 = await f(); await m({ av: "" }); const f4 = await f();
    ok("pictures of friends by their ID, also without a common challenge", () => { assert.deepEqual(f1, { [a.b.me]: "eule", ["Z".repeat(16)]: "" }); assert.deepEqual(f2, f1); assert.deepEqual(f3, f1); assert.equal(f4[a.b.me], ""); });
  }
  const busy = []; for (let i = 0; i < 12; i++) busy.push((await post("/v1/new", NEW({ start: Date.now() + 5e5 }))).s);
  ok("no flood of invitations", () => assert.ok(busy.includes(429)));
  console.log(n + " checks passed");
} catch (e) { console.error(e); console.error(log.slice(-1500)); process.exitCode = 1; } finally { try { process.kill(-srv.pid) } catch {} }
