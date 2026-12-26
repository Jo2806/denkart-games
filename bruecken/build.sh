#!/bin/sh
# Baut Hashi (Single-File-App): bettet Rätsel-Generator und Spielvarianten aus src/ in bruecken.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-22.2}"
OUT="${2:-bruecken.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/bruecken.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/hashi-core.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/varianten.js","utf8"))
   .replace("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
