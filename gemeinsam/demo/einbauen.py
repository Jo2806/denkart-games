#!/usr/bin/env python3
"""Puts the demo version (demo.css, demo.js) into the start page and every game, and keeps the numbers right: games, variants, sizes.

The numbers are counted in the games themselves (GRP = list of types, SZK = sizes) and written into index.html (KD for "Entdecken",
NUM for "Vollversion freischalten" and the purchase window), with the variants the Creator can't print (NOP, for the search under "Drucken"). The games get them from the start page (dk-num).

Run it after changing demo.css or demo.js, and whenever a game, a variant or a size is added or removed. Then raise the version of every
page that changed; those with a build.sh have to be built again (before counting, since the numbers come from the built pages). After a new variant that is only index.html. A new game needs an entry in
KD, the markers of both blocks.

einbauen.py --pruefen changes nothing and fails if a number or a block is out of date."""
import json
import re
import subprocess
import sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
CHECK = '--pruefen' in sys.argv


def source(g):
    f = R / 'index.html' if g == 'start' else R / g / 'src' / f'{g}.html'
    return f if f.exists() else R / g / f'{g}.html'


def built(g):
    return (R / g / f'{g}.html').read_text()


def types(g):
    line = re.search(r'^ *const GRP=(\[\[.*?\]\]\])', built(g), re.M)[1]
    return sum(len(re.findall(r'"\w+"', keys)) for keys in re.findall(r'"\)?,\[([^\]]*)\]', line))


def sizes(g):
    m = re.search(r'SZK=\[([^\]]*)\]', built(g))  # Wordle has word lengths instead
    return len(m[1].split(',')) if m else 0


def put(s, new, a, b):
    i = s.index(a)
    j = s.index(b, i)
    return s[:i] + new + s[j + len(b):]


idx = (R / 'index.html').read_text()
KD = r"(\['[^']+','(\w+)',)(\d+)\]"
line = re.search(r'^const KD=\[\[.*?\]\]', idx, re.M)[0]
games = [k for _, k, _ in re.findall(KD, line)]
css = (H / 'demo.css').read_text()
js = (H / 'demo.js').read_text()
folders = sorted(p.name for p in R.iterdir() if (p / f'{p.name}.html').exists())
assert set(games) <= set(folders), 'KD names a game that does not exist'
if set(folders) - set(games):
    print('Not in KD, so not counted:', *sorted(set(folders) - set(games)))
count = {g: types(g) for g in games}
num = [len(games), sum(count.values()), max(map(sizes, games))]
# The lists of variants in "Entdecken" (GI) are written by hand
rows = dict(re.findall(r"^(\w+):\[\$t\('(.*)", idx, re.M))
wrong = [f'{g}: {n} variants in GI, the game has {count[g]}'
         for g in games if (n := rows[g].count("[$t('")) != count[g]]



def unprintable():
    """Variants a game has and the Creator does not offer: not in VAR there, or in OHNE (only work on a screen)"""
    c = (R / 'creator/creator.html').read_text()
    var = json.JSONDecoder().raw_decode(c, c.index('const VAR={') + 10)[0]
    without = json.loads(re.sub(r'([{,])(\w+):', r'\1"\2":', re.search(r'^const OHNE=(\{.*?\});', c, re.M)[1]))
    modes = json.JSONDecoder().raw_decode(idx, re.search(r'\bMODES=\{', idx).end() - 1)[0]
    no = {}
    for g in games:
        if g in var:
            bad = without['*'] + without.get(g, [])
            no[g] = [k for m in modes[g] if (k := m.lstrip('-')) not in var[g]['v'] or k in bad]
    return json.dumps(no, separators=(',', ':'))


old = []
for g in ['start', *games]:
    f = source(g)
    s = before = f.read_text()
    s = put(s, css, '/* ---- Demo version (Jo', '/* ---- End of the demo version ---- */\n')
    s = put(s, js.replace('CUR_', g).replace('NUM_', str(num).replace(' ', '') if g == 'start' else 'null'),
            '// ---- Demo version (Jo', '// ---- End of the demo version ----\n')
    if g == 'start':
        s = s.replace(line, re.sub(KD, lambda m: f'{m[1]}{count[m[2]]}]', line))
        s = re.sub(r'(const NOP=/\*DRUCK\*/)\{.*?\};', lambda m: m[1] + unprintable() + ';', s)
    if s != before:
        old.append(str(f.relative_to(R)))
        if not CHECK:
            f.write_text(s)
print('{} games, {} variants, {} sizes'.format(*num))
if old:
    print('Out of date:' if CHECK else 'Changed:', *old)
if wrong:
    print('Correct by hand in index.html:', *wrong, sep='\n  ')
# The intro shows the same numbers
intro = subprocess.run([sys.executable, R / 'gemeinsam/intro/einbauen.py', *sys.argv[1:]]).returncode
sys.exit(bool(wrong or intro or CHECK and old))
