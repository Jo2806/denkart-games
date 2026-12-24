#!/usr/bin/env python3
"""Puts the band of the games (band.css, band.js) into every game, with the names and pictures of the tiles in index.html.

Run it after changing band.css, band.js or a tile on the start page, and when a game is added. Then raise the version of
every game; those with a build.sh have to be built again."""
import re
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
idx = (R / 'index.html').read_text()
tiles = re.findall(r'<div class="tile" data-g="(\w+)"><span class="pic">(<svg.*?</svg>)</span><b[^>]*>(.*?)</b>', idx, re.S)
assert tiles, 'no tiles found in index.html'


def colours(sel):
    b = re.search(r'^' + re.escape(sel) + r'\{(.*?)\}', idx, re.M)[1]
    return ';'.join(x for x in b.split(';') if x.startswith('--'))


css = (H / 'band.css').read_text().replace('VARS_', colours('.r')).replace('VARSL_', colours('.r.lt')).replace('VARSH_', colours('.r.hc'))
games = ',\n'.join('["%s",`%s`,`%s`]' % (g, name, svg) for g, svg, name in tiles)
js = (H / 'band.js').read_text().replace('GAMES_', games)


def put(s, new, a, b):
    i, j = s.index(a), s.index(b)
    return s[:i] + new + s[j + len(b):]


for g, _, _ in tiles:
    f = R / g / 'src' / f'{g}.html'
    if not f.exists():
        f = R / g / f'{g}.html'
    s = f.read_text()
    s = put(s, css, '/* ---- Band of the games', '/* ---- End of the band ---- */\n')
    s = put(s, js.replace('CUR_', g), '// ---- Band of the games', '// ---- End of the band ----\n')
    f.write_text(s)
    print(f.relative_to(R))
