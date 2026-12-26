#!/usr/bin/env python3
"""Puts the demo version (demo.css, demo.js) into the start page and every game. The numbers of games and variants come from KD in index.html.

Run it after changing demo.css or demo.js, and when a game or a variant is added. Then raise the version of every page; those with a
build.sh have to be built again. A new game needs the markers of both blocks and a place in DAYS (demo.js)."""
import re
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
idx = (R / 'index.html').read_text()
kd = re.findall(r"\['[^']+','(\w+)',(\d+)\]", re.search(r'^const KD=(\[\[.*?\]\])', idx, re.M)[1])
css = (H / 'demo.css').read_text()
js = (H / 'demo.js').read_text().replace('GAMES_', str(len(kd))).replace('KINDS_', str(sum(int(n) for _, n in kd)))
days = re.findall(r'"(\w+)"', re.search(r'DAYS=\[(.*?)\]', js)[1])
assert sorted(days) == sorted(g for g, _ in kd), 'DAYS in demo.js and KD in index.html differ'


def put(s, new, a, b):
    i = s.index(a)
    j = s.index(b, i)
    return s[:i] + new + s[j + len(b):]


for g in ['start', *(g for g, _ in kd)]:
    f = R / 'index.html' if g == 'start' else R / g / 'src' / f'{g}.html'
    if not f.exists():
        f = R / g / f'{g}.html'
    s = f.read_text()
    s = put(s, css, '/* ---- Demo version (Jo', '/* ---- End of the demo version ---- */\n')
    s = put(s, js.replace('CUR_', g), '// ---- Demo version (Jo', '// ---- End of the demo version ----\n')
    f.write_text(s)
    print(f.relative_to(R))
