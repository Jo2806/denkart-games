#!/usr/bin/env python3
"""Builds the intro: gemeinsam/intro/intro.html + tiles and numbers of the start page -> ueber/intro.html.

  einbauen.py            after changing intro.html, a tile, a strip ueber/arten-*.webp, PV or a number. Then raise the version of the start page
  einbauen.py --pruefen  writes nothing, only says whether it is up to date

The address of the intro in index.html (INTRO, V) carries a mark of its content, so that installed apps load a new one.
gemeinsam/demo/einbauen.py runs this too, because it counts the games, variants and sizes."""
import hashlib
import json
import re
import sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]
CHECK = '--pruefen' in sys.argv
STRIPS = ['sudoku', 'hanjie', 'bruecken', 'akari', 'wordle', 'tentai']  # rows of the scene "Spielvarianten"; the third one also in "Anleitung"

idx = (R / 'index.html').read_text()
num = json.loads(re.search(r'^const NUM=(\[\d+,\d+,\d+\])', idx, re.M)[1])
kd = {k: int(n) for k, n in re.findall(r"\['[^']+','(\w+)',(\d+)\]", re.search(r'^const KD=.*', idx, re.M)[0])}
pv = re.search(r'^const PV=(\d+)', idx, re.M)[1]
group, pics = '', []
for m in re.finditer(r'class="tc" data-k="(\w+)"|<div class="tile" data-g="\w+"><span class="pic">(<svg.*?</svg>)</span>', idx):
    if m[1]:
        group = m[1]
    else:
        pics.append({'k': group, 'pic': m[2]})
assert len(pics) == num[0] == len(kd), (len(pics), num, len(kd))
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
page = (R / 'gemeinsam/intro/intro.html').read_text()
for a, b in [('/*DATA*/', js(pics)), ('/*NUM*/', js(num)), ('/*VAR*/', js([[kd[g], f'arten-{g}.webp?v={pv}'] for g in STRIPS])), ('/*PV*/', pv)]:
    assert page.count(a) == 1, a
    page = page.replace(a, b)
mark = hashlib.sha256(page.encode()).hexdigest()[:8]
new = re.sub(r'(const INTRO=\(\(\)=>\{const V=")\w*"', rf'\g<1>{mark}"', idx)
out = R / 'ueber/intro.html'
old = [n for n, f, s in [('ueber/intro.html', out, page), ('index.html', R / 'index.html', new)] if not f.exists() or f.read_text() != s]
if not CHECK:
    out.write_text(page)
    (R / 'index.html').write_text(new)
if old:
    print('Intro out of date:' if CHECK else 'Intro changed:', *old)
sys.exit(bool(CHECK and old))
