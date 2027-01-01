#!/bin/sh
# Baut Kuruma (Single-File-App): bettet Rätsel-Generator, Rätselvorrat und Spielvarianten aus src/ in kuruma.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-24.1}"
OUT="${2:-kuruma.html}"
node -e '
const fs=require("fs");let t=fs.readFileSync("src/kuruma.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/kuruma-core.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/vorrat.js","utf8")+fs.readFileSync("src/varianten.js","utf8"))
   .replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
