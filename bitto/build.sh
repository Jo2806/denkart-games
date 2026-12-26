#!/bin/sh
# Baut Bitto (Single-File-App): bettet Rätsel-Generator und Spielvarianten aus src/ in bitto.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-25.1}"
OUT="${2:-bitto.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/bitto.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/bitto-core.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/varianten.js","utf8"))
   .replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
