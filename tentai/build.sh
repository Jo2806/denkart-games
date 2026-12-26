#!/bin/sh
# Baut Galaxien (Tentai) (Single-File-App): bettet Rätsel-Generator und Spielvarianten aus src/ in tentai.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-24.1}"
OUT="${2:-tentai.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/tentai.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/tentai-core.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/varianten.js","utf8"))
   .replace("/*__STAUB__*/",()=>fs.readFileSync("src/sternenstaub.js","utf8"))
   .replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
