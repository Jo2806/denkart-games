#!/bin/sh
# Baut Kagami (Single-File-App): bettet Rätsel-Generator, Spielvarianten, Beispiele und den Vorrat aus src/ in kagami.html ein.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-25.1}"
OUT="${2:-kagami.html}"
node -e '
const fs=require("fs"),rd=f=>fs.readFileSync("src/"+f,"utf8");let t=rd("kagami.html");
t=t.replace("/*__CORE__*/",()=>rd("kagami-core.js"))
   .replace("/*__VARIANTEN__*/",()=>rd("varianten.js"))
   .replace("/*__EX__*/",()=>rd("beispiele.json").trim())
   .replace("/*__STOCK__*/",()=>rd("vorrat.json").trim())
   .replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync(process.argv[2],t);' "$VER" "$OUT"
echo "gebaut: $OUT (v$VER)"
