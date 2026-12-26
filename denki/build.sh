#!/bin/sh
# Baut Denki (Single-File-App): bettet Rätsel-Generator und Spielvarianten aus src/ in denki.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-24.1}"
OUT="${2:-denki.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/denki.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/denki-core.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/varianten.js","utf8"))
   .replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
