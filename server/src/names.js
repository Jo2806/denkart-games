// Names nobody may use in a challenge (Jo, 2026-12-29). Checked when inviting and when accepting; the app then asks for another name
// ANY: forbidden wherever they stand, also with spaces, dots, digits for letters or stretched ("H.1.t.l.e.r", "Fuuuck"). Only words that hide in no real name
const ANY = "hitler himmler goebbels gobbels mengele adolfeichmann hermanngoering hermanngoring siegheil hakenkreuz swastika neonazi nationalsozialis holocaust auschwitz whitepower kukluxklan binladen alqaida alkaida " +
  "nigger nigga judensau schwuchtel faggot arschloch arschficker hurensohn hurentochter wichser fotze schlampe missgeburt ficken fickdich verfickt kinderfick scheisse fuck asshole vergewaltig kinderporn paedophil pedophil padophil pornhub " +
  "hijodeputa gilipollas filsdepute niquetamere nazischwein adolfht adolfhit hitlr hytler drecksau dreckssau drecksschwein";
// WORD: only as a whole word, because real names contain them (Ignazio, Therapist, Dickens)
const WORD = "nazi nazis ss waffenss fuhrer fuehrer stalin mussolini hamas kkk neger kanake kanacke zigeuner spast spasti mongo hure huren nutte nutten fick ficker ficki arsch penis pimmel vagina muschi porno porn sex titten " +
  "bitch cunt whore slut pussy dick cock rapist dildo puta putas puto cabron maricon mierda cono putain pute salope connard connasse encule merde negre negro";
const RAW = ["ヒトラー", "ナチス", "死ね", "ちんこ", "まんこ", "히틀러", "나치", "씨발", "시발", "병신", "개새끼", "보지", "자지", "гитлер", "卐", "卍"];
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i", "|": "i", "€": "e" };
// Every letter may be stretched, but a double letter has to be there twice, so Niger stays allowed
const rx = w => w.replace(/(.)\1*/g, m => m.length > 1 ? m[0] + "{" + m.length + ",}" : m + "+");
const any = new RegExp(ANY.split(" ").map(rx).join("|")), word = new RegExp("^(?:" + WORD.split(" ").map(rx).join("|") + ")$");
export function badName(name) {
  const s = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/ß/g, "ss").replace(/ı/g, "i"), raw = name.normalize("NFC").toLowerCase().replace(/[\s._-]/g, "");
  if (RAW.some(w => raw.includes(w)) || /(^|\D)(1488|14\/88)(\D|$)/.test(s)) return true;
  const leet = s.replace(/[013457@$!|€]/g, c => LEET[c]), plain = s.replace(/\d/g, "");
  // A letter left out ("Htler", "H*tler"): only at the start, because Wachtler and Hechtler are real names
  return [leet, plain].some(x => /(^|[^a-z])h+t+l+e*r/.test(x) || /^h+t+l+e*r/.test(x.replace(/[^a-z]/g, "")) || any.test(x.replace(/[^a-z]/g, "")) || x.split(/[^a-z]+/).some(w => word.test(w)) || word.test(x.replace(/[^a-z]/g, "")) && !/[a-z]{2}[^a-z]+[a-z]{2}/.test(x));
}
