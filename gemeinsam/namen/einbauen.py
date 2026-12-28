#!/usr/bin/env python3
"""Puts the names of the games (namen.js) into the start page and into every game, in front of the icons.
It also writes the German names (the default) into the titles and tiles, so no other name shows while a page loads.

Run it after changing a name or adding a game. Then raise the version of every page; the games with a build.sh have to be built again."""
import re
from pathlib import Path
R = Path(__file__).resolve().parents[2]
new = (Path(__file__).resolve().parent / 'namen.js').read_text()
A, B, C = '// ---- Names of the games', '// ---- End of the names ----\n', '// ---- Icons (the same block'
M = '// ---- Report a bug or a wish (Jo'

DE = {k: d.split('|') for k, d in re.findall(r'(\w+):\["[^"]+","([^"]+)"(?:,"[^"]+")+\]', new)}
plain = lambda g: ''.join(DE[g])
mark = lambda g: '%s<i>%s</i>' % tuple(DE[g])


def sub(pat, rep, s):
    s, n = re.subn(pat, lambda m: m[1] + rep + m[2], s, flags=re.S)
    assert n, pat
    return s


pages = [(R / 'index.html', '')]
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists() and p.name != 'creator'):
    f = d / 'src' / f'{d.name}.html'
    pages.append((f if f.exists() else d / f'{d.name}.html', d.name))
for f, cur in pages:
    assert not cur or f'{cur}:[' in new, f'{cur} has no names in namen.js'
    s = f.read_text()
    if A in s:
        i = s.index(A)
        s = s[:i] + s[s.index(B, i) + len(B):]
    if cur:
        s = sub(r'(<title>)[^<]*(</title>)', plain(cur), s)
        s = sub(r'(<h1 aria-label=")[^"]*("><span class="l1")', plain(cur), s)
        s = sub(r'(<h1 aria-label="[^"]*"><span class="l1" aria-hidden="true">).*?(</span>)', mark(cur), s)
        s = sub(r'(<div class="gs-wm[^"]*">).*?(</div>)', mark(cur), s)
    else:
        for g in DE:
            s = sub(r'(data-g="%s"><span class="pic"><svg(?:(?!</svg>).)*</svg></span><b[^>]*>).*?(</b>)' % g, mark(g), s)
            s = sub(r'(<button aria-label=")[^"]*( auswählen"></button><label for="h-%s")' % g, plain(g), s)
            s = re.sub(r'(<span data-nm="%s">)[^<]*' % g, lambda m: m[1] + plain(g), s)
    i = s.index(M) if M in s else s.index(C)  # gemeinsam/melden/ uses the names, so it stands below them
    f.write_text(s[:i] + new.replace('CUR_', cur) + s[i:])
    print(f.relative_to(R))
# The Creator keeps the names behind the texts in a file of its own (then run creator/bauen.py)
f = R / 'creator/src/texte.js'
if f.exists():
    s = f.read_text()
    i = s.index(A)
    f.write_text(s[:i] + new.replace('CUR_', '') + s[s.index(B, i) + len(B):])
    print(f.relative_to(R))
