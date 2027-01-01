// Server of the Challenge mode: one Durable Object per challenge, found by its code. What the app may rely on stands in README.md
import { badName } from "./names.js";
import { DurableObject } from "cloudflare:workers";
import { gameName, page } from "./page.js";
import { newKeys, seal, subOk, vapid } from "./push.js";
import { counted, flush, hit, hours, note, people, person, stat, steps, sums, users } from "./stat.js";

const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0 O 1 I L
const SITE = "https://challenge.logitopia.workers.dev"; // names the server to the push services, no person
const MIN = 60e3, DAY = 864e5, MAXP = 25, MAXB = 200e3;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
const rnd = (n, abc) => [...crypto.getRandomValues(new Uint32Array(n))].map(x => abc[x % abc.length]).join("");
const text = (s, n) => typeof s === "string" ? [...s.replace(/[\p{C}\s]+/gu, " ").trim()].slice(0, n).join("").trim() : "";
const key = s => typeof s === "string" && /^[a-z0-9_-]{1,24}$/i.test(s) ? s : "";
// Picture for the preview in a chat, drawn by the app (Jo, 2026-12-29): only a JPEG of exactly 1200 x 630 and at most 160 KB, everything else is left out
function jpeg(s) {
  if (typeof s !== "string" || s.length > 215e3 || !s.startsWith("/9j/")) return "";
  try {
    const d = Uint8Array.from(atob(s), c => c.charCodeAt(0));
    for (let i = 2; i < d.length - 9 && d[i] === 255; i += 2 + d[i + 2] * 256 + d[i + 3])
      if (d[i + 1] >= 0xc0 && d[i + 1] <= 0xc2) return d[i + 5] * 256 + d[i + 6] === 630 && d[i + 7] * 256 + d[i + 8] === 1200 ? s : "";
  } catch {}
  return "";
}
// Fixed player ID (Jo, 2026-12-29). The app makes one random secret and keeps it; what others get to know (pid) is only its hash.
// So nobody can pass as somebody else, and the server needs no accounts
const SECRET = /^[2-9A-Za-z]{32,64}$/, PID = /^[2-9A-Z]{16}$/;
async function pidOf(id) {
  if (typeof id !== "string" || !SECRET.test(id)) return "";
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("logitopia:" + id)));
  return [...h.slice(0, 16)].map(x => ABC[x % ABC.length]).join("");
}
const FACE = /^[a-z]{0,12}$/; // key of a profile picture the app knows (Jo, 2026-12-30), "" = none
// Connected devices (2026-12-30): a group of devices of one person. DEV: made by the app, one per device
const DEV = /^[2-9A-Za-z]{12,24}$/, GID = /^[2-9A-Za-z]{32}$/, MAXD = 8, ENDS = 1e6, SINCE = Date.UTC(2026, 11, 30, 19, 15), MAXBLOB = 12e5, YEAR = 365 * DAY, LONG = ABC + "abcdefghjkmnpqrstuvwxyz";
// The guesses of a player in Wordle and Kalkule (Jo, 2026-12-30): ["STERN:aapaa", ...], with several words at once their colors one after the other ("STERN:aapaa/caaaa")
const WAY = /^[\p{L}\d?+*/=()²ー-]{1,16}:[cpahqn]{1,16}(\/[cpahqn]{1,16}){0,3}$/u, way = w => Array.isArray(w) && w.length > 0 && w.length < 25 && w.every(x => typeof x === "string" && x.length < 90 && WAY.test(x)) ? w : null;
const err = (e, s = 400) => ({ s, b: { error: e } });

export class Challenge extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env0 = env; this.env = counted(env, ctx, "in"); // calls from one object to another
    this.q = (s, ...a) => ctx.storage.sql.exec(s, ...a).toArray();
    this.seen = new Map(); // who looks at the ranking right now, only in memory
  }
  // Only an invitation makes the tables: asking for a wrong code stores nothing, and after deleting nothing is left.
  // Later columns only as new tables or with ALTER, running challenges must go on
  init() {
    this.q("CREATE TABLE IF NOT EXISTS c(k TEXT PRIMARY KEY, v TEXT)");
    this.q("CREATE TABLE IF NOT EXISTS p(id INTEGER PRIMARY KEY, name TEXT, tok TEXT, st TEXT, t INTEGER, at INTEGER)");
  }
  get c() {
    if (!this.q("SELECT name FROM sqlite_master WHERE name='c'").length) return null;
    const r = this.q("SELECT v FROM c WHERE k='c'"); return r.length ? JSON.parse(r[0].v) : null;
  }
  put(c) { this.q("INSERT OR REPLACE INTO c VALUES('c',?)", JSON.stringify(c)); }
  lim() { const e = this.env; return { open: +e.OPEN || 15e3, close: +e.CLOSE || 3 * 60 * MIN, keep: +e.KEEP || 30 * DAY }; }
  // A flexible challenge has until: everybody begins between start and until when they like, and the time counts from there.
  // Whoever has begun may finish afterwards, at most as long as in a live challenge
  end(c) { return (c.until || c.start) + this.lim().close; }
  gone(c) { return (c.until || c.start) + this.lim().keep; }
  tried() { return new Map(this.q("SELECT k,v FROM c WHERE k LIKE 'n%'").map(r => [+r.k.slice(1), +r.v])); }
  // Nobody sees the guesses of the others while still playing: only who has finished or given up, or when all is over
  ways(me, over) { return me && (over || me.st !== "in") ? new Map(this.q("SELECT k,v FROM c WHERE k LIKE 'w%'").map(r => [+r.k.slice(1), JSON.parse(r.v)])) : new Map(); }
  begun() { return new Map(this.q("SELECT k,v FROM c WHERE k LIKE 'g%'").map(r => [+r.k.slice(1), +r.v])); }
  who(tok) { return typeof tok === "string" && tok.length > 9 ? this.q("SELECT * FROM p WHERE tok=?", tok)[0] : null; }

  // st of a player: in, done, lost (finished without the solution, Wordle), up (gave up), out (declined after accepting)
  view(c, me) {
    const now = Date.now(), L = this.lim(), end = this.end(c), bg = c.until ? this.begun() : new Map();
    const all = this.q("SELECT id,name,st,t FROM p WHERE st<>'out' ORDER BY id");
    const over = now >= end || now >= (c.until || c.start) && all.every(p => p.st !== "in" || c.until && !bg.has(p.id));
    const nt = c.tries ? this.tried() : new Map(); // the fewest tries win (Jo, 2026-12-30), the time decides between equal ones
    const wy = c.tries ? this.ways(me, over) : new Map();
    const rk = { done: 0, lost: 1, in: 2, up: 3 }, none = p => c.until && p.st === "in" && !bg.has(p.id) && now >= c.until;
    const fc = new Map(this.q("SELECT k,v FROM c WHERE k LIKE 'a%'").map(r => [+r.k.slice(1), r.v]));
    const pid = me ? this.pids() : new Map(); // only for those who take part
    const list = all.map(p => ({ id: p.id, name: p.name, ...(pid.has(p.id) ? { pid: pid.get(p.id) } : {}), ...(fc.has(p.id) ? { av: fc.get(p.id) } : {}), st: none(p) ? "none" : p.st === "in" && over ? "open" : p.st, ...(p.t == null ? {} : { t: p.t }), ...(nt.has(p.id) ? { n: nt.get(p.id) } : {}), ...(wy.has(p.id) ? { w: wy.get(p.id) } : {}), ...(bg.has(p.id) ? { begin: bg.get(p.id) } : {}), _: none(p) ? 4 : rk[p.st] + (p.st === "in" && c.until && !bg.has(p.id) ? .5 : 0) }))
      .sort((a, b) => a._ - b._ || (c.tries && a.st === "done" ? (a.n || 99) - (b.n || 99) : 0) || (a.t ?? 0) - (b.t ?? 0) || a.id - b.id);
    let n = 0, last = ""; const inv = this.asked();
    list.forEach((p, i) => { delete p._; if (p.st === "done") { const w = (c.tries ? p.n || 99 : 0) + "/" + p.t; if (w !== last) n = i + 1; last = w; p.rank = n; } });
    return { v: 1, code: c.code, now, start: c.start, ...(c.until ? { until: c.until } : {}), end, puzzleAt: c.until ? c.start : c.start - L.open, state: c.off ? "off" : over ? "over" : now >= c.start ? "run" : "wait",
      host: c.host, game: c.game, mode: c.mode, size: c.size, level: c.level, lang: c.lang, fmt: c.fmt, ...(c.tips ? { tips: 1 } : {}), ...(c.nock ? { nock: 1 } : {}), ...(c.tries ? { tries: 1 } : {}), label: c.label, ...(c.pic ? { pic: 1 } : {}), count: list.length, ...(inv ? { inv } : {}), players: list, ...(me ? { me: me.id, ...(this.re() ? { re: this.re() } : {}) } : {}) };
  }
  // How many were invited, the host counts too (Jo, 2027-01-01): by ID, and whoever came with the code or link, also who left again. 0 = nobody yet. Only the number, never who
  asked() {
    const r = this.q("SELECT v FROM c WHERE k='v'"), v = r.length ? JSON.parse(r[0].v) : [], pid = this.pids();
    const n = v.length + this.q("SELECT id FROM p WHERE id<>1").filter(p => !v.includes(pid.get(p.id))).length; return n && n + 1;
  }
  // One rematch per challenge, however many ask for it (Jo, 2026-12-30): c its code, by the player who invites
  re() { const r = this.q("SELECT v FROM c WHERE k='r'"); return r.length ? JSON.parse(r[0].v) : null; }
  pids() { return new Map(this.q("SELECT name FROM sqlite_master WHERE name='i'").length ? this.q("SELECT id,pid FROM i").map(r => [r.id, r.pid]) : []); }
  know(id, pid) { this.q("CREATE TABLE IF NOT EXISTS i(id INTEGER PRIMARY KEY, pid TEXT)"); this.q("INSERT OR IGNORE INTO i VALUES(?,?)", id, pid); }
  // Picture of a player: only stored if the app sends one, and only written when it changed
  face(id, av) { if (typeof av === "string" && FACE.test(av) && (this.q("SELECT v FROM c WHERE k=?", "a" + id)[0] || { v: null }).v !== av) this.q("INSERT OR REPLACE INTO c VALUES(?,?)", "a" + id, av); }
  add(name, now) {
    const has = new Set(this.q("SELECT name FROM p").map(p => p.name.toLowerCase()));
    let n = name; for (let i = 2; has.has(n.toLowerCase()); i++) n = name + " " + i;
    const tok = rnd(24, ABC + "abcdefghjkmnpqrstuvwxyz");
    this.q("INSERT INTO p(name,tok,st,at) VALUES(?,?,'in',?)", n, tok, now);
    return this.who(tok);
  }

  async create(c) {
    if (this.c) return null; // the code is taken
    this.init();
    const { puzzle, pic, pid, av, ...r } = c; if (pic) r.pic = 1; this.put(r); if (pic) this.q("INSERT INTO c VALUES('i',?)", pic);
    this.q("INSERT INTO c VALUES('z',?)", JSON.stringify(puzzle));
    const me = this.add(c.host, Date.now()); if (pid) this.know(me.id, pid); this.face(me.id, av);
    await this.plan(r); this.tell({ new: 1, [c.until ? "flex" : "live"]: 1, ["g:" + c.game]: 1 }, me);
    return { s: 200, b: { ...this.view(r, me), token: me.tok } };
  }
  picture() { const c = this.c, r = c && c.pic && !c.off ? this.q("SELECT v FROM c WHERE k='i'") : []; return r.length ? r[0].v : ""; }
  // ---- Reminders on the phone ----
  // The signing key of the server is made once and stays in an object of its own (name "vapid", no challenge code looks like that)
  async keys() {
    let k = await this.ctx.storage.get("keys");
    if (!k) { k = await newKeys(); await this.ctx.storage.put("keys", k); }
    return k;
  }
  // One message to a phone. Answer: the status, 0 = no connection
  async post(sub, o, ttl, topic, keys, sig, now) {
    try {
      const or = new URL(sub.endpoint).origin; sig[or] ??= vapid(keys, or, SITE, now);
      return (await fetch(sub.endpoint, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000), body: await seal(sub, JSON.stringify(o)),
        headers: { authorization: await sig[or], "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(Math.max(60, Math.min(86400, ttl))), urgency: "high", topic } })).status;
    } catch { return 0; }
  }
  // ---- A player: an object of its own, name "p:" + pid. in: open invitations [{c, f from, n name, at, x until}]; pl: {sub, lang, title, body, block} ----
  // Not used for half a year: the alarm deletes it, like a challenge
  async me(b) {
    const S = this.ctx.storage, now = Date.now(), old = await S.get("pl"), had = await S.get("in") || [];
    let l = had.filter(i => i.x > now), pl = old || {};
    if (Array.isArray(b.drop)) l = l.filter(i => !b.drop.includes(i.c));
    if (Array.isArray(b.block)) { pl.block = b.block.filter(x => PID.test(x)).slice(0, 500); l = l.filter(i => !pl.block.includes(i.f)); }
    if ("sub" in b) { // null: no notifications any more
      const sub = b.sub && subOk(b.sub, this.env.PUSHTEST), title = text(b.title, 80), body = text(b.body, 200);
      if (b.sub && (!sub || !title)) return err("push");
      const { block, av, more } = pl, v = sub ? { sub, title, body, lang: key(b.lang) } : null, dev = typeof b.dev === "string" && DEV.test(b.dev) ? b.dev : "";
      if (dev) { const m = { ...more }; delete m[dev]; if (v) m[dev] = v; pl.more = Object.fromEntries(Object.entries(m).slice(-MAXD)); if (v && pl.sub && pl.sub.endpoint === sub.endpoint) { delete pl.sub; delete pl.title; delete pl.body; delete pl.lang; } }
      else pl = { ...(block ? { block } : {}), ...(av ? { av } : {}), ...(more ? { more } : {}), ...(v || {}) };
    }
    const fresh = typeof b.av === "string" && FACE.test(b.av) && b.av !== (pl.av || ""); if (fresh) pl.av = b.av; // the picture, for friends (Jo, 2026-12-30)
    if ("sub" in b || b.block || fresh) { await S.put("pl", pl); await S.setAlarm(now + 180 * DAY); }
    else if ((old || had.length) && (await S.getAlarm() || 0) < now + 150 * DAY) await S.setAlarm(now + 180 * DAY);
    if (l.length !== had.length) await S.put("in", l);
    return { s: 200, b: { now, push: pl.sub || Object.keys(pl.more || {}).length ? 1 : 0, invites: l.map(i => ({ code: i.c, from: i.f, name: i.n, at: i.at })) } };
  }
  async look() { const pl = await this.ctx.storage.get("pl"); return pl && pl.av || ""; } // stores nothing
  async hear(v) { // somebody who knows the ID invites. Blocked ones get no sign of it
    const S = this.ctx.storage, now = Date.now(), pl = await S.get("pl") || {}, l = (await S.get("in") || []).filter(i => i.x > now);
    if ((pl.block || []).includes(v.f) || l.some(i => i.c === v.c)) return;
    l.push({ c: v.c, f: v.f, n: v.n, at: now, x: v.x }); await S.put("in", l.slice(-40));
    if (!await S.getAlarm()) await S.setAlarm(now + 180 * DAY);
    const to = [...(pl.sub ? [["", pl]] : []), ...Object.entries(pl.more || {})]; if (!to.length) return;
    const keys = await this.env.CH.get(this.env.CH.idFromName("vapid")).keys(), fill = (t, l) => t.replaceAll("{name}", () => v.n).replaceAll("{spiel}", () => gameName(v.game, v.mode, l) || v.label), sig = {}; let good = 0;
    await Promise.all(to.map(async ([dev, q]) => {
      const st = await this.post(q.sub, { code: v.c, inv: 1, from: v.f, name: v.n, title: fill(q.title, q.lang), body: fill(q.body, q.lang) }, Math.round((v.x - now) / 1000), v.c, keys, sig, now); if (st >= 200 && st < 300) good++;
      if (st === 404 || st === 410) { const p = await S.get("pl"); if (p) { if (dev) delete (p.more || {})[dev]; else delete p.sub; await S.put("pl", p); } }
    }));
    this.tell({ "m:inv": good, "m:x": to.length - good }, null, [[v.p, good]]);
  }
  // ---- Connected devices: an object "g:" + secret of the group. g: {rec, code, dv: [{i, tok, n name, t last sync, h}]}, "b:" + device: its data, packed by the app and never read here ----
  // Each device writes only its own data and gets that of the others, the apps do the joining. So nothing can be overwritten.
  // One year without any device: the alarm deletes everything
  box(k) { return this.env.CH.get(this.env.CH.idFromName(k)); }
  async gAuth(b) { const g = await this.ctx.storage.get("g"), d = g && typeof b.tok === "string" && g.dv.find(d => d.tok === b.tok); return d ? { g, d } : null; }
  gDevs(g) { return g.dv.map(d => ({ i: d.i, n: d.n, t: d.t })); }
  async gAdd(b) {
    const S = this.ctx.storage, now = Date.now(), g = await S.get("g") || (b.gid ? { gid: b.gid, rec: b.rec, dv: [] } : null); if (!g) return err("unknown", 404);
    let d = g.dv.find(d => d.i === b.dev); if (!d) { if (g.dv.length >= MAXD) return err("full", 409); g.dv.push(d = { i: b.dev }); }
    let n = text(b.n, 20) || "?"; for (let i = 2, m = n; g.dv.some(x => x !== d && x.n === n); i++) n = m + " " + i;
    Object.assign(d, { n, t: now, tok: rnd(40, LONG) }); await S.put("g", g); await S.setAlarm(now + (+this.env.GKEEP || YEAR));
    return { s: 200, b: { now, gid: g.gid, tok: d.tok, devs: this.gDevs(g) } };
  }
  async gLook() { // what the preview needs, for somebody with a valid code
    const S = this.ctx.storage, g = await S.get("g"); if (!g) return err("unknown", 404);
    const blobs = {}; for (const [k, v] of await S.list({ prefix: "b:" })) blobs[k.slice(2)] = v.b;
    return { s: 200, b: { now: Date.now(), devs: this.gDevs(g), blobs } };
  }
  async group(what, b) {
    const a = await this.gAuth(b); if (!a) return err("gone", 403);
    const S = this.ctx.storage, { g, d } = a, now = Date.now(), ok = x => ({ s: 200, b: { now, devs: this.gDevs(g), ...x } });
    if (what === "sync") { // have: {device: mark of the data this app knows}; b and h: own data and its mark, only after a change
      const put = typeof b.b === "string" && typeof b.h === "string" && b.h.length < 40, blobs = {};
      if (put) { if (b.b.length > MAXBLOB) return err("large", 413); await S.put("b:" + d.i, { h: b.h, b: b.b }); }
      if (put || now - d.t > 10 * MIN) { d.t = now; await S.put("g", g); await S.setAlarm(now + (+this.env.GKEEP || YEAR)); }
      const have = b.have && typeof b.have === "object" ? b.have : {};
      for (const [k, v] of await S.list({ prefix: "b:" })) { const i = k.slice(2); if (i !== d.i && have[i] !== v.h) blobs[i] = v; }
      return ok({ blobs });
    }
    if (what === "code") { // six characters for ten minutes, used once; a new one takes the place of the last
      if (g.dv.length >= MAXD) return err("full", 409);
      if (g.code) await this.box("k:" + g.code).kDrop();
      const x = now + (+this.env.CODE || 10 * MIN);
      for (let i = 0; i < 6; i++) { const c = rnd(6, ABC); if (await this.box("k:" + c).kSet(g.gid, x)) { g.code = c; await S.put("g", g); return ok({ code: c, x }); } }
      return err("busy", 503);
    }
    if (what === "rec") return ok({ rec: g.rec });
    if (what === "name") { const e = g.dv.find(e => e.i === b.i), n = text(b.n, 20); if (e && n) { e.n = n; await S.put("g", g); } return ok(); }
    if (what === "off") { // the counters of a device that leaves stay with the others. The last one takes everything along
      g.dv = g.dv.filter(e => e.i !== b.i);
      if (g.dv.length) { await S.put("g", g); return ok(); }
      if (g.code) await this.box("k:" + g.code).kDrop(); await this.box("k:" + g.rec).kDrop(); await S.deleteAlarm(); await S.deleteAll(); return ok();
    }
    return err("unknown", 404);
  }
  // A code: an object "k:" + code that only knows the group. x: until when, 0 = the recovery code
  async kGet() { const k = await this.ctx.storage.get("k"); return k && (!k.x || k.x > Date.now()) ? k : null; }
  async kSet(g, x) { if (await this.kGet()) return false; await this.ctx.storage.put("k", { g, x }); if (x) await this.ctx.storage.setAlarm(x); return true; }
  async kDrop() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  // ---- Counting for "Server" in the settings, see stat.js ----
  tell(o, me, to) { note(this.env0, this.ctx, o, me && this.whose(me), to); } // me: the player who did it, to: who got messages
  whose(me) { return { p: this.pids().get(me.id) || "", n: me.name }; }
  statUsers(day) { return users(this.q, day); }
  statUser(u) { return person(this.q, u); }
  statSums() { return sums(this.q); }
  statHours() { return hours(this.q); }
  statSteps(day) { return steps(this.q, day); }
  player(pid) { return this.env.CH.get(this.env.CH.idFromName("p:" + pid)); }
  subs() { return this.q("SELECT name FROM sqlite_master WHERE name='s'").length ? this.q("SELECT id,at,n,v FROM s ORDER BY at") : []; }
  // One alarm per object: the next reminder, or else the day when everything is deleted
  async plan(c) {
    const l = this.subs(), now = Date.now(), u = c.until && now < c.until ? c.until : this.end(c), f = !c.off && this.ends().length ? (u > now ? u + 300 : now + MIN) : Infinity; // never at once again: every alarm counts as a request at Cloudflare, 100,000 a day are free
    await this.ctx.storage.setAlarm(Math.min(this.gone(c), f, l.length ? Math.max(l[0].at, now) : Infinity));
  }
  // "All have finished" (Jo, 2026-12-30): the phones that want to hear of it, a table of its own (f). Told once all who take part are through, and again
  // when somebody joined later and finished too; or when the time is up and somebody never began. Not those who look at the ranking anyway, nor the last one (who)
  ends() { return this.q("SELECT name FROM sqlite_master WHERE name='f'").length ? this.q("SELECT id,v FROM f") : []; }
  // Not for challenges made before this was reliable (Jo, 2026-12-30: phones were told of old ones after their update)
  early() { const h = this.q("SELECT at FROM p WHERE id=1")[0]; return !!h && h.at < (+this.env.SINCE || SINCE); }
  finish(c, who) {
    const rows = this.ends(); if (!rows.length || c.off) return;
    if (this.early()) return void this.q("DELETE FROM f"); // or plan() would wake this object again and again
    const now = Date.now(), bg = this.begun(), P = this.q("SELECT id,st FROM p WHERE st<>'out'"), fin = new Set(P.filter(p => p.st !== "in").map(p => p.id)), all = fin.size === P.length;
    const over = now >= this.end(c) || now >= (c.until || c.start) && P.every(p => p.st !== "in" || c.until && !bg.has(p.id));
    if ((all || over) && P.length > 1 && fin.size > (c.fin || 0)) {
      const look = new Map(this.q("SELECT k,v FROM c WHERE k LIKE 'l%'").map(r => [+r.k.slice(1), +r.v]));
      c.fin = fin.size; this.put(c); this.q("CREATE TABLE IF NOT EXISTS s(id INTEGER PRIMARY KEY, at INTEGER, n INTEGER, v TEXT)");
      for (const x of rows) { const i = x.id % 1000, o = JSON.parse(x.v); if (i !== who && fin.has(i) && !(now < this.seen.get(i)) && !(now < look.get(i))) this.q("INSERT OR REPLACE INTO s VALUES(?,?,0,?)", ENDS + x.id, now, JSON.stringify({ e: 1, sub: o.sub, title: all ? o.et : o.ut || o.et, body: o.eb })); }
    }
    if (over && now >= (c.until || 0)) this.q("DELETE FROM f"); // nobody can join any more
  }
  async alarm() {
    hit(this.env0, this.ctx, "wake");
    const c = this.c, now = Date.now(), g = c ? null : await this.ctx.storage.get("g");
    if (g) await this.box("k:" + g.rec).kDrop(); // a group nobody used for a year
    if (!c || now >= this.gone(c)) return void await this.ctx.storage.deleteAll();
    this.finish(c);
    const due = this.subs().filter(s => s.at <= now + 500), sig = {}, sent = {}, got = {};
    if (due.length) {
      const bg = this.begun(), last = c.until || c.start + 5 * MIN, still = new Set(this.q("SELECT id FROM p WHERE st='in'").map(p => p.id).filter(i => !bg.has(i))), keys = await this.env.CH.get(this.env.CH.idFromName("vapid")).keys();
      const send = async s => {
        const o = JSON.parse(s.v), off = !!c.off, who = s.id % 1000; let again = false;
        // Called off: the words for that; the reminder was sent already: the address only waited for this
        if (o.e ? !off : off ? o.ot && who !== 1 && still.has(who) : !o.x && still.has(who) && now < last) {
          const x = await this.post(o.sub, { code: c.code, title: off ? o.ot : o.title, body: off ? o.ob : o.body, ...(o.e ? { k: "end" } : {}) }, off || o.e ? 86400 : Math.round((last - now) / 1000), c.code, keys, sig, now);
          again = !x || x === 429 || x >= 500; const m = x < 200 || x > 299 ? again && s.n < 2 ? "" : "m:x" : o.e ? "m:end" : off ? "m:off" : "m:start"; if (m) sent[m] = (sent[m] || 0) + 1; if (m && m !== "m:x") got[who] = (got[who] || 0) + 1;
        }
        // After a fault two more tries. The address of the phone is kept until the start at most (flexible: until its end), in case the challenge is called off
        if (again && s.n < 2) this.q("UPDATE s SET n=n+1,at=? WHERE id=?", now + 15e3, s.id);
        else if (!this.c.off && !o.x && o.ot && Date.now() < (c.until || c.start) - 1e3) this.q("UPDATE s SET n=0,at=?,v=? WHERE id=?", c.until || c.start, JSON.stringify({ ...o, x: 1 }), s.id);
        else if (this.c.off && !off) this.q("UPDATE s SET n=0,at=? WHERE id=?", now, s.id); // called off while the reminder was on its way
        else this.q("DELETE FROM s WHERE id=?", s.id);
      };
      await Promise.all(due.map(send)); if (Object.keys(sent).length) { const P = this.pids(); this.tell(sent, null, Object.keys(got).map(i => [P.get(+i), got[i]])); }
    }
    await this.plan(c);
  }

  // u: who asked, only for the count, never part of the answer
  async act(what, b) { const r = await this.act1(what, b), me = this.c && this.who(r.b.token || b.token); return me ? { ...r, u: this.whose(me) } : r; }
  async act1(what, b) {
    const c = this.c; if (!c) return err("unknown", 404);
    const pid = await pidOf(b.id), now = Date.now(), L = this.lim(), end = this.end(c);
    let me = this.who(b.token);
    // The same person, also without the token (the invitation in the app and the link): never twice in a challenge
    if (!me && pid && what === "join") { const k = [...this.pids()].find(x => x[1] === pid); if (k) me = this.q("SELECT * FROM p WHERE id=?", k[0])[0] || null; }
    if (me && pid) this.know(me.id, pid);
    const ok = x => ({ s: 200, b: { ...this.view(c, me), ...x } });
    if (me && (what === "get" || what === "join")) this.face(me.id, b.av);
    if (me && what === "get" && b.look) { // until when this player counts as looking. 2: asks only every 20 seconds, and Cloudflare forgets the memory after about 10 idle ones
      if (b.look === 2) this.q("INSERT OR REPLACE INTO c VALUES(?,?)", "l" + me.id, String(now + 25e3)); else this.seen.set(me.id, now + 10e3);
    }
    if (what === "get") return ok();
    if (what === "join") {
      if (me && me.st !== "out") return ok({ token: me.tok });
      if (c.off) return err("off", 409);
      if (now >= (c.until || end)) return err("over", 409);
      const name = text(b.name, 20); if (!name) return err("name"); if (badName(name)) return err("badname");
      if (this.q("SELECT COUNT(*) n FROM p WHERE st<>'out'")[0].n >= MAXP) return err("full", 409);
      if (me) { this.q("UPDATE p SET st='in' WHERE id=?", me.id); this.tell({ join: 1 }, me); return ok({ token: me.tok }); }
      const p = this.add(name, now); if (pid) this.know(p.id, pid); this.face(p.id, b.av); this.tell({ join: 1 }, p); return { s: 200, b: { ...this.view(c, p), token: p.tok } };
    }
    if (!me) return err("token", 403);
    if (what === "invite") { // the host invites players the app knows, by their ID
      if (me.id !== 1) return err("host", 403);
      const f = this.pids().get(1); if (!f) return err("id");
      if (c.off) return err("off", 409);
      const x = c.until || end; if (now >= x) return err("over", 409);
      const r = this.q("SELECT v FROM c WHERE k='v'"), had = r.length ? JSON.parse(r[0].v) : [], to = [...new Set(Array.isArray(b.to) ? b.to : [])].filter(p => typeof p === "string" && PID.test(p) && p !== f && !had.includes(p)).slice(0, Math.max(0, MAXP - 1 - had.length));
      if (to.length) {
        this.q("INSERT OR REPLACE INTO c VALUES('v',?)", JSON.stringify([...had, ...to]));
        const v = { c: c.code, f, n: c.host, x, game: c.game, mode: c.mode, label: [c.label.game, c.label.mode].filter(Boolean).join(", ") };
        await Promise.allSettled(to.map(p => this.player(p).hear({ ...v, p }))); this.tell({ ask: to.length }, me);
      }
      return ok({ invited: to.length });
    }
    if (what === "again") { // the rematch: the first one counts, the others get its code (re). Only when that one was called off or is over a new one may take its place
      if (me.st === "out") return err("out", 409);
      const code = typeof b.code === "string" && /^[2-9A-Z]{6}$/.test(b.code) && b.code !== c.code ? b.code : ""; if (!code) return err("code");
      const live = async k => { const r = await this.env.CH.get(this.env.CH.idFromName(k)).act("get", {}); return r.s === 200 && r.b.state !== "off" && r.b.state !== "over"; };
      if (!await live(code)) return err("code");
      const old = this.re(), free = !old || old.c !== code && !await live(old.c), is = this.re(); // somebody else may have been quicker while asking
      if (free && (is ? is.c : "") === (old ? old.c : "")) this.q("INSERT OR REPLACE INTO c VALUES('r',?)", JSON.stringify({ c: code, by: me.id }));
      return ok();
    }
    if (what === "push") { // sub: address for the reminder, without it no reminder. The app sends the words, in its language and time zone
      this.q("CREATE TABLE IF NOT EXISTS s(id INTEGER PRIMARY KEY, at INTEGER, n INTEGER, v TEXT)");
      const dev = typeof b.dev === "string" && DEV.test(b.dev) ? b.dev : "", mine = this.q("SELECT id,v FROM s WHERE id%1000=? AND id<?", me.id, ENDS).map(r => ({ id: r.id, o: JSON.parse(r.v) })), had = mine.find(r => (r.o.dev || "") === dev || b.sub && r.o.sub.endpoint === b.sub.endpoint);
      let row = had ? had.id : me.id; while (!had && mine.some(r => r.id === row) && row < 1000 * MAXD) row += 1000; // one row for each device of the player
      const et = text(b.endTitle, 80), sub = b.sub ? subOk(b.sub, this.env.PUSHTEST) : null, title = text(b.title, 80), body = text(b.body, 200);
      if (b.sub && (!sub || !title && !et)) return err("push");
      // endTitle, endBody: words for "all have finished", upTitle: the time is up and somebody never began
      this.q("CREATE TABLE IF NOT EXISTS f(id INTEGER PRIMARY KEY, v TEXT)");
      const fm = this.q("SELECT id,v FROM f WHERE id%1000=?", me.id).map(r => ({ id: r.id, o: JSON.parse(r.v) })), fh = fm.find(r => (r.o.dev || "") === dev || sub && r.o.sub.endpoint === sub.endpoint);
      let fr = fh ? fh.id : me.id; while (!fh && fm.some(r => r.id === fr) && fr < 1000 * MAXD) fr += 1000;
      if (!sub || et) this.q("DELETE FROM f WHERE id=?", fr);
      // The first address comes when all is over already: that is no news any more
      if (sub && et && !this.ends().length) { const st = this.q("SELECT st FROM p WHERE st<>'out'").map(p => p.st), k = st.filter(x => x !== "in").length; if (k > (c.fin || 0) && (k === st.length || now >= (c.until || end))) { c.fin = k; this.put(c); } }
      if (sub && et && me.st !== "out" && !c.off && now < end) this.q("INSERT OR REPLACE INTO f VALUES(?,?)", fr, JSON.stringify({ ...(dev ? { dev } : {}), sub, et, ut: text(b.upTitle, 80), eb: text(b.endBody, 200) }));
      if (sub && !title) { await this.plan(c); return ok({ push: 0 }); } // begun or played already: the reminder stays as it is
      this.q("DELETE FROM s WHERE id=?", row);
      let push = 0;
      if (sub && me.st === "in" && !c.off) {
        const lead = Math.min(60, Math.max(1, +b.lead || 5)) * (+this.env.LEADMIN || MIN);
        if (c.until) push = c.start > now ? c.start : 0; else push = c.start - lead > now ? c.start - lead : c.start - 90e3 > now ? c.start - MIN : 0; // too late for the usual time: one minute before
        const at = Math.round(+b.at); if (at > now && at < (c.until || c.start)) push = at; // "remind me again"
        const ot = text(b.offTitle, 80), only = !push && c.until > now && ot; // it runs already and no reminder is wanted: the address only waits for being called off
        if (push || only) this.q("INSERT OR REPLACE INTO s VALUES(?,?,0,?)", row, push || c.until, JSON.stringify({ ...(dev ? { dev } : {}), sub, title, body, ot, ob: text(b.offBody, 200), ...(only ? { x: 1 } : {}) }));
      }
      await this.plan(c); return ok({ push });
    }
    if (what === "puzzle") {
      if (c.off) return err("off", 409);
      if (me.st === "out") return err("out", 409);
      const from = c.until ? c.start : c.start - L.open; if (now < from) return { s: 425, b: { error: "early", now, puzzleAt: from } };
      if (c.until && now >= c.until && !this.begun().has(me.id)) return err("over", 409);
      const fresh = !this.begun().has(me.id);
      this.q("INSERT OR IGNORE INTO c VALUES(?,?)", "g" + me.id, String(now)); // whoever has seen the puzzle can only give up. In a flexible challenge the own time starts here, once
      if (fresh) this.tell({ begin: 1, ...(this.begun().size === 2 ? { play: 1 } : {}) }, me); // played = at least two have begun
      return ok({ puzzle: JSON.parse(this.q("SELECT v FROM c WHERE k='z'")[0].v) });
    }
    if (what === "cancel") { // only the host. After the start only a flexible challenge, and only until another player has begun (Jo, 2026-12-30)
      if (me.id !== 1) return err("host", 403);
      if (now >= c.start && (!c.until || [...this.begun().keys()].some(i => i !== me.id))) return err("started", 409);
      if (c.until && now >= c.until) return err("over", 409);
      if (!c.off) this.tell({ off: 1 }, me);
      c.off = 1; this.put(c);
      if (this.subs().length) { this.q("DELETE FROM s WHERE id%1000=1"); this.q("UPDATE s SET n=0,at=?", now); await this.plan(c); } // tell the others at once
      return ok();
    }
    if (what === "leave") { if (now >= c.start && this.q("SELECT 1 FROM c WHERE k=?", "g" + me.id).length) return err("started", 409); this.q("UPDATE p SET st='out' WHERE id=? AND st='in'", me.id); if (this.subs().length) this.q("DELETE FROM s WHERE id%1000=?", me.id); if (this.ends().length) this.q("DELETE FROM f WHERE id%1000=?", me.id); this.finish(c, me.id); await this.plan(c); return ok(); }
    if (what === "giveup" || what === "done") {
      if (c.off) return err("off", 409);
      const from = c.until ? this.begun().get(me.id) : c.start; if (!from || now < from) return err("early", 409);
      if (me.st === "in" && now < end + MIN) { // the first answer counts, sending it again changes nothing
        this.tell({ [what === "giveup" ? "up" : b.lost ? "lost" : "done"]: 1 }, me);
        if (what === "giveup") this.q("UPDATE p SET st='up' WHERE id=?", me.id);
        else {
          // The time of the phone counts, as long as it fits: never longer than since the start, at most 5 minutes shorter (a phone without network)
          // pen: extra time for tips, part of t. It comes on top, no clock can show it
          const pen = Number.isFinite(b.pen) ? Math.min(DAY, Math.max(0, b.pen)) : 0, el = now - from, t = Math.round(Math.min(el, Math.max(el - 5 * MIN, Number.isFinite(b.t) ? b.t - pen : el, 0)) + pen);
          this.q("UPDATE p SET st=?,t=? WHERE id=?", b.lost ? "lost" : "done", t, me.id);
          if (c.tries && Number.isInteger(b.n) && b.n > 0 && b.n < 100) this.q("INSERT OR REPLACE INTO c VALUES(?,?)", "n" + me.id, String(b.n));
        }
        const w = c.tries && way(b.w); if (w) this.q("INSERT OR REPLACE INTO c VALUES(?,?)", "w" + me.id, JSON.stringify(w));
        me.st = "up"; // finished: this answer may already hold the guesses of the others
        if (this.ends().length) { this.finish(c, me.id); await this.plan(c); }
      }
      return ok();
    }
    return err("unknown", 404);
  }
}

async function create(req, env, url, by) {
  if (env.NEW && !(await env.NEW.limit({ key: req.headers.get("cf-connecting-ip") || "" })).success) return json({ error: "busy" }, 429);
  const b = await body(req, MAXB + 22e4); if (b.error) return json(b, b.error === "large" ? 413 : 400);
  if (JSON.stringify({ ...b, pic: 0 }).length > MAXB) return json({ error: "large" }, 413);
  const now = Date.now(), host = text(b.name, 20), start = Math.round(+b.start);
  if (!host) return json({ error: "name" }, 400);
  if (badName(host)) return json({ error: "badname" }, 400);
  const until = b.until == null ? 0 : Math.round(+b.until);
  if (b.until != null && !(until >= start + (+env.OPEN ? 1e3 : 5 * MIN) && until > now && until <= start + 31 * DAY)) return json({ error: "until", now }, 400);
  if (!(start > (until ? now - 2 * MIN : now) && start < now + 90 * DAY)) return json({ error: "start", now }, 400);
  const c = { game: key(b.game), mode: key(b.mode), size: key(String(b.size ?? "")), level: key(b.level) };
  if (!c.game || !c.mode || b.puzzle == null) return json({ error: "puzzle" }, 400);
  const l = b.label || {};
  Object.assign(c, { host, start, pid: await pidOf(b.id), av: b.av, ...(until ? { until } : {}), puzzle: b.puzzle, pic: jpeg(b.pic), fmt: Number.isInteger(b.fmt) ? b.fmt : 1, ...(b.tips ? { tips: 1 } : {}), ...(b.nock ? { nock: 1 } : {}), ...(b.tries ? { tries: 1 } : {}), lang: key(b.lang), label: { game: text(l.game, 40), mode: text(l.mode, 40), size: text(l.size, 40), level: text(l.level, 40) } });
  for (let i = 0; i < 6; i++) {
    c.code = rnd(6, ABC);
    const r = await env.CH.get(env.CH.idFromName(c.code)).create(c);
    if (r && r.s === 200 && c.pic) keepPic(c.code, c.pic);
    if (r) by({ p: c.pid, n: host });
    if (r) return json({ ...r.b, link: url.origin + "/c/" + c.code });
  }
  return json({ error: "busy" }, 503);
}
// Calls of connected devices. Trying codes is as limited as inviting: ten in a minute from one address
async function devices(what, b, req, env) {
  const box = k => env.CH.get(env.CH.idFromName(k)), code = typeof b.code === "string" ? b.code.toUpperCase().replace(/[^2-9A-Z]/g, "") : "";
  if (/^(new|look|join)$/.test(what) && env.NEW && !(await env.NEW.limit({ key: "g:" + (req.headers.get("cf-connecting-ip") || "") })).success) return err("busy", 429);
  if (/^(new|join)$/.test(what) && !(typeof b.dev === "string" && DEV.test(b.dev))) return err("dev");
  if (what === "new") {
    const gid = rnd(32, LONG), rec = rnd(16, ABC);
    if (!await box("k:" + rec).kSet(gid, 0)) return err("busy", 503);
    return await box("g:" + gid).gAdd({ gid, rec, dev: b.dev, n: b.n });
  }
  if (what === "look" || what === "join") {
    const k = code.length === 6 || code.length === 16 ? await box("k:" + code).kGet() : null; if (!k) return err("unknown", 404);
    if (what === "look") return await box("g:" + k.g).gLook();
    const r = await box("g:" + k.g).gAdd({ dev: b.dev, n: b.n }); if (r.s === 200 && k.x) await box("k:" + code).kDrop();
    return r;
  }
  if (typeof b.gid !== "string" || !GID.test(b.gid)) return err("gone", 403);
  return await box("g:" + b.gid).group(what, b);
}
async function body(req, max = MAXB) {
  const s = await req.text(); if (s.length > max) return { error: "large" };
  try { const o = JSON.parse(s || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : { error: "json" }; } catch { return { error: "json" }; }
}

// Preview pictures just made, ready before the inviter's chat app asks (Jo, 2026-12-30): its request mostly lands in the same place a few seconds later. Only a shortcut for ten minutes, the challenge keeps the picture
const PICS = new Map(), PICT = 6e5;
const keepPic = (code, s) => { PICS.delete(code); PICS.set(code, { s, t: Date.now() }); while (PICS.size > 40) PICS.delete(PICS.keys().next().value); };
const freshPic = code => { const o = PICS.get(code); if (o && Date.now() - o.t < PICT) return o.s; PICS.delete(code); return ""; };

export default {
  async fetch(req, env0, ctx) {
    const url = new URL(req.url), p = url.pathname.split("/").filter(Boolean);
    // What a call is for, only to count it: link, inv (invitations and friends), dev (devices), msg (key for messages), play, look (ranking or list)
    const kind = p[0] === "c" ? "link" : p[1] === "me" || p[1] === "faces" ? "inv" : p[1] === "g" ? "dev" : p[1] === "key" || p[3] === "push" ? "msg" : p[1] === "c" && (!p[3] || p[3] === "get") ? "look" : "play", got = { n: 0 }, env = counted(env0, ctx, kind, got); let u = null;
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    try {
      if (p[0] === "c" && p.length === 2 && (req.method === "GET" || req.method === "HEAD")) {
        const im = /^([2-9A-Z]{6})\.jpg$/i.exec(p[1]);
        if (im) {
          const code = im[1].toUpperCase(); let s = freshPic(code); if (!s) { s = await env.CH.get(env.CH.idFromName(code)).picture(); if (s) keepPic(code, s); } if (!s) return new Response(null, { status: 404 });
          return new Response(Uint8Array.from(atob(s), c => c.charCodeAt(0)), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff", "x-robots-tag": "noindex", "content-security-policy": "default-src 'none'" } });
        }
        const code = p[1].toUpperCase(), r = /^[2-9A-Z]{6}$/.test(code) ? await env.CH.get(env.CH.idFromName(code)).act("get", {}) : { s: 404 };
        return page(req, r.s === 200 ? r.b : null, env.APP);
      }
      if (p[0] === "v1") {
        if (p[1] === "time") return json({ now: Date.now() });
        if (p[1] === "stat" && p[2] === "users" && p.length === 3 && req.method === "POST") { const b = await body(req, 2e4), r = await people(env0, await pidOf(b.id), b.day, b.u); return json(r.b, r.s); }
        if (p[1] === "stat" && p.length < 4 && req.method === "GET") { const r = await stat(env0, p[2]); return json(r.b, r.s); }
        if (p[1] === "key") return json({ key: (await env.CH.get(env.CH.idFromName("vapid")).keys()).pub });
        if (p[1] === "me" && p.length === 2 && req.method === "POST") {
          const b = await body(req, 2e4); if (b.error) return json(b, 400);
          const pid = await pidOf(b.id); if (!pid) return json({ error: "id" }, 400); u = { p: pid };
          const r = await env.CH.get(env.CH.idFromName("p:" + pid)).me(b); return json(r.s === 200 ? { ...r.b, me: pid } : r.b, r.s);
        }
        // Pictures of friends: whoever knows an ID may see the picture, nothing else
        if (p[1] === "faces" && p.length === 2 && req.method === "POST") {
          const b = await body(req, 2e4); if (b.error) return json(b, 400);
          const l = [...new Set(Array.isArray(b.ids) ? b.ids : [])].filter(i => typeof i === "string" && PID.test(i)).slice(0, 40);
          return json({ faces: Object.fromEntries(await Promise.all(l.map(async i => [i, await env.CH.get(env.CH.idFromName("p:" + i)).look()]))) });
        }
        if (p[1] === "g" && p.length === 3 && req.method === "POST") {
          const b = await body(req, MAXBLOB + 2e4); if (b.error) return json(b, b.error === "large" ? 413 : 400);
          const r = await devices(p[2], b, req, env); return json(r.b, r.s);
        }
        if (p[1] === "new" && req.method === "POST") return await create(req, env, url, x => u = x);
        const code = (p[2] || "").toUpperCase();
        if (p[1] === "c" && /^[2-9A-Z]{6}$/.test(code) && p.length < 5) {
          if (!p[3] && req.method !== "GET" || p[3] && req.method !== "POST") return json({ error: "method" }, 405);
          const b = p[3] ? await body(req) : {}; if (b.error) return json(b, 400);
          const r = await env.CH.get(env.CH.idFromName(code)).act(p[3] || "get", b); u = r.u || null;
          return json(r.b, r.s);
        }
      }
      return json({ error: "unknown" }, 404);
    } catch (e) {
      // The daily limit of the free plan is reached. Cloudflare names no fixed words for it, so several are known here; it starts again at 00:00 UTC
      if (!/free tier|exceeded allowed|daily .{0,20}limit/i.test(String(e && e.message))) return json({ error: "server" }, 500);
      const reset = (Math.floor(Date.now() / DAY) + 1) * DAY; return p[0] === "c" ? page(req, null, env.APP, reset) : json({ error: "limit", reset }, 503);
    } finally { flush(env0, ctx, kind, got, u); }
  }
};
