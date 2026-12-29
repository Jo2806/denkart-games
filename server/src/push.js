// Reminder on the phone (Web Push): RFC 8291 (encryption), RFC 8188 (aes128gcm), RFC 8292 (VAPID). Only WebCrypto, no package
const te = new TextEncoder(), S = crypto.subtle, EC = { name: "ECDSA", namedCurve: "P-256" };
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };

// Only the push services of the browsers: the server never sends to an address somebody made up
const HOST = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
export function subOk(s, extra) {
  try {
    const u = new URL(s.endpoint), k = s.keys;
    if (s.endpoint.length > 1000 || !(u.protocol === "https:" && !u.port && !u.username && HOST.test(u.hostname) || extra && u.origin === extra)) return null;
    if (un64(k.p256dh).length !== 65 || un64(k.auth).length !== 16) return null;
    return { endpoint: u.href, keys: { p256dh: k.p256dh, auth: k.auth } };
  } catch { return null; }
}
export async function newKeys() {
  const k = await S.generateKey(EC, true, ["sign", "verify"]);
  return { pub: b64(await S.exportKey("raw", k.publicKey)), jwk: await S.exportKey("jwk", k.privateKey) };
}
// One signature per push service, good for an hour
export async function vapid(keys, origin, sub, now) {
  const k = await S.importKey("jwk", keys.jwk, EC, false, ["sign"]), j = o => b64(te.encode(JSON.stringify(o)));
  const t = j({ typ: "JWT", alg: "ES256" }) + "." + j({ aud: origin, exp: Math.floor(now / 1000) + 3600, sub });
  return "vapid t=" + t + "." + b64(await S.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(t))) + ", k=" + keys.pub;
}
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
export async function seal(sub, text) {
  const ua = un64(sub.keys.p256dh), dh = { name: "ECDH", namedCurve: "P-256" }, my = await S.generateKey(dh, true, ["deriveBits"]);
  const as = new Uint8Array(await S.exportKey("raw", my.publicKey)), pk = await S.importKey("raw", ua, dh, false, []);
  const sec = new Uint8Array(await S.deriveBits({ name: "ECDH", public: pk }, my.privateKey, 256));
  const ikm = await hkdf(un64(sub.keys.auth), sec, cat(te.encode("WebPush: info\0"), ua, as), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), iv = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const box = new Uint8Array(await S.encrypt({ name: "AES-GCM", iv }, await S.importKey("raw", key, "AES-GCM", false, ["encrypt"]), cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), as, box);
}
