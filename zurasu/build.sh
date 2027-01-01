#!/bin/sh
# Baut Schiebung (Single-File-App): bettet Rätsel-Generator, Spielvarianten und Bilder aus src/ in zurasu.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-24.1}"
OUT="${2:-zurasu.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/zurasu.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/zurasu-core.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/varianten.js","utf8"))
   .replace("/*__PICS__*/",()=>fs.readFileSync("src/bilder.js","utf8"))
   .replace("/*__KLEIN__*/{}",()=>"{"+fs.readdirSync("src/klein").filter(f=>/\.webp$/.test(f)).sort().map(f=>f.slice(0,-5)+":\"data:image/webp;base64,"+fs.readFileSync("src/klein/"+f).toString("base64")+"\"").join(",")+"}")
   .replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
