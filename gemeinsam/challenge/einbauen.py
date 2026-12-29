#!/usr/bin/env python3
"""Puts the mode Challenge (challenge.css, challenge.js) into the start page and into every game listed in MODES.

Run it after changing one of these files or SERVER, then raise the version of the pages. How a game takes part: challenge.md."""
import json
import re
from pathlib import Path
H = Path(__file__).resolve().parent
R = H.parents[1]
# The address of the server, without a slash at the end; empty: the mode stays off everywhere
SERVER = (H / 'server.txt').read_text().strip()
# The variants of every game that takes part, in the order of its strip ueber/arten-<game>.webp ("daily" keeps its place there but is no challenge)
MODES = {'sudoku': ['classic', 'daily', 'diag', 'windoku', 'king', 'knight', 'abst', 'par', 'gt', 'dots', 'jigsaw', 'killer'],
         'bruecken': ['classic', 'daily', 'baum', 'netze', 'felsen', 'bojen', 'maut', 'schiffe', 'drei', 'kreuz', 'diag', 'frage', 'nebel', 'gross', 'ring', 'etagen', 'doppelring', 'dreierring', 'schraeg'],
         'tsunagi': ['classic', 'daily', 'firewall', 'einbahn', 'zwei', 'funk', 'randlos', 'waben', 'kreuz', 'gekoppelt', 'fernfunk', 'wabennetz', 'doppelnetz']}
css, js = ((H / f'challenge.{e}').read_text() for e in ('css', 'js'))
CA, CB = '/* ---- Challenge (Jo', '/* ---- End of the challenge ---- */\n'
GAME = '// ---- This game in a challenge ----'
JA, JB = '// ---- Challenge (Jo', '// ---- End of the challenge ----\n'


def put(s, a, b, new, at):
    if a in s:
        i = s.index(a)
        return s[:i] + new + s[s.index(b, i) + len(b):]
    i = at(s)
    return s[:i] + new + s[i:]


_i = (R / 'index.html').read_text()
NAMES = {g: json.loads(re.search(r'\b' + g + r':(\["[^\]]*\])', _i[_i.index('const DKN='):])[1])[1:] for g in MODES}  # without the Japanese one of the setting
for g in ['', *MODES]:
    f = R / 'index.html' if not g else R / g / 'src' / f'{g}.html'
    if not f.exists():
        f = R / g / f'{g}.html'
    s = f.read_text()
    code = js.replace('/*__SPIEL__*/', g).replace('/*__SERVER__*/', SERVER).replace('/*__MODI__*/{}', json.dumps(MODES, separators=(',', ':'))).replace('/*__NAMEN__*/{}', json.dumps({k: [x.replace('|', '') for x in v] for k, v in NAMES.items()}, ensure_ascii=False, separators=(',', ':')))
    s = put(s, CA, CB, css, lambda s: s.rindex('</style>', 0, s.index('<section id="start"') if g else s.index('<div class="wa"')))
    # Behind everything else of the page, inside the block of the start page, in a game before the lines with CHL.game()
    s = put(s, JA, JB, code, lambda s: s.index(GAME) if g else s.rindex('}\n</script>'))
    f.write_text(s)
    print(f.relative_to(R))

# server/src/spiele.js: names of the games and variants and the words of the app in every language, for the page behind an invitation link
LG = ['de', 'en', 'es', 'fr', 'ja', 'ko']
WORDS = ['Spielen', 'Challenge', 'Drucken', 'Challenges', 'Einladung einfügen', 'Flexibel', 'Live', 'Std.', 'Min.', 'Sek.', 'Größe {g}, Schwierigkeit {s}',
         'Wähle auf der Startseite „Challenge“.', 'Öffne unten den Kalender „Challenges“.', 'Klein', 'Mittel##Größe', 'Groß', 'Mega', 'Leicht', 'Mittel', 'Schwer']
index = (R / 'index.html').read_text()
tx = {}
for l in LG[1:]:
    tx[l] = {}
    for f in ('neu', 'alle', 'index'):
        tx[l].update(json.loads((R / f'gemeinsam/texte/{l}/{f}.json').read_text()))
say = lambda k: [k.split('##')[0]] + [tx[l][k] for l in LG[1:]]
days = [tx[l]['Tage##Countdown'] for l in LG[1:]]
games = {}
for g, modes in MODES.items():
    names = NAMES[g]
    line = re.search(r'(?m)^' + g + r':\[.*$', index)[0]
    kinds = re.findall(r"\[\$t\('([^']*)'\)(?!,\[\[)", line)
    assert len(kinds) == len(modes) and len(names) == len(LG), (g, len(kinds), len(modes))
    games[g] = {'n': names, 'm': {m: say(k) for m, k in zip(modes, kinds)}}
(R / 'server/src/spiele.js').write_text('// Written by gemeinsam/challenge/einbauen.py, do not change it here. Every list in the order of LG\nexport const LG = ' + json.dumps(LG) + ';\nexport const GAMES = ' + json.dumps(games, ensure_ascii=False) + ';\nexport const WORDS = ' + json.dumps({**{k: say(k) for k in WORDS}, 'Tag': ['Tag'] + [d.get('one', d['other']) for d in days], 'Tage': ['Tage'] + [d['other'] for d in days]}, ensure_ascii=False) + ';\n')
