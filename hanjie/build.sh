#!/bin/sh
# Builds Hanjie: puts the solver and the game types from src/ into hanjie.html.
# The stock of pictures stays a file of its own (motive-<n>.js); raise the number when it changes, here and in hanjie-sw.js.
# The choice of motifs and the drawn ones (src/motive-auswahl.js) go into the page itself, so that an updated page also works offline at once.
set -e
cd "$(dirname "$0")"
VER="${1:?Version angeben, z. B. 2026-12-24.1}"
MOT=motive-1.js
node -e '
const fs=require("fs");let t=fs.readFileSync("src/hanjie.html","utf8");
t=t.replace("/*__CORE__*/",()=>fs.readFileSync("src/hanjie-core.js","utf8"))
   .replace("/*__AUSWAHL__*/",()=>fs.readFileSync("src/motive-auswahl.js","utf8"))
   .replace("/*__VARIANTEN__*/",()=>fs.readFileSync("src/varianten.js","utf8"))
   .replaceAll("__MOTIVE__",process.argv[2]).replaceAll("__VERSION__",process.argv[1]);
fs.writeFileSync("hanjie.html",t);' "$VER" "$MOT"
echo "gebaut: hanjie.html (v$VER)"
