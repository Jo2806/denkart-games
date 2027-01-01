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
# The variants of every game that takes part, in the order of its strip ueber/arten-<game>.webp ("daily" keeps its place there but is no challenge, and neither is one with a "-" in front)
MODES = {'sudoku': ['classic', 'daily', 'diag', 'windoku', 'king', 'knight', 'abst', 'par', 'gt', 'dots', 'jigsaw', 'killer'],
         'bruecken': ['classic', 'daily', 'baum', 'netze', 'felsen', 'bojen', 'maut', 'schiffe', 'drei', 'kreuz', 'diag', 'frage', 'nebel', 'gross', 'ring', 'etagen', 'doppelring', 'dreierring', 'schraeg'],
         'tsunagi': ['classic', 'daily', 'firewall', 'einbahn', 'zwei', 'funk', 'randlos', 'waben', 'kreuz', 'gekoppelt', 'fernfunk', 'wabennetz', 'doppelnetz'],
         'akari': ['classic', 'daily', 'rundum', 'weit', 'dunkel', 'doppel', 'zwei', 'kurz', 'waben', 'randlos'],
         'bitto': ['classic', 'daily', 'sperr', 'kasten', 'luecke', 'doppelt', 'zwischen', 'maske', 'zahl', 'quad'],
         'denki': ['classic', 'daily', 'nicht', 'xor', 'mix', 'zaehl', 'paar', 'ring', 'offen', 'fehler'],
         'gattai': ['classic', 'daily', 'sperr', 'vorrat', 'fest', 'mauern', 'rutschen', 'hex', 'frei', 'gleich', 'ein'],
         'hanjie': ['classic', 'daily', 'zwei', 'bunt', 'frei', 'luecke', 'nebel', 'mosaik', 'waben'],
         'kagami': ['classic', 'daily', 'zwei', 'teiler', 'schatten', 'reihe', 'rand', 'dunkel', 'randlos', 'waben', 'setzen', 'raeume'],
         'kakurasu': ['classic', 'daily', 'eigen', 'gegen', 'verdeckt', 'geheim', 'schwer', 'abstand', 'stapel', 'farben', 'geheimlast', 'gegenlast', 'turmlast'],
         'kakuro': ['classic', 'daily', 'diag', 'abst', 'par', 'gt', 'hid', 'pm', 'mal', 'hex'],
         'kazu': ['classic', 'daily', 'alle', 'kurz', 'sperr', 'einmal', '-zeit', 'kette', 'gleich', 'zeichen'],
         'keiro': ['classic', 'daily', 'mal', 'beide', 'verdeckt', 'mauern', 'luecken', 'uebrig', 'randlos', 'waben'],
         'meirei': ['classic', 'daily', 'kasten', 'weg', 'luecke', 'sammeln', 'zwei', 'wenn', 'unter', 'fehler'],
         'michi': ['classic', 'daily', 'schraeg', 'waben', 'randlos', 'mauern', 'luecken', 'ring', 'zwei', 'springer', 'wegweiser'],
         'paketto': ['classic', 'daily', 'fern', 'koppel', 'firewall', 'bruch', 'zwilling', 'unbekannt', 'laufzeit', 'fehler'],
         'senro': ['classic', 'daily', 'bahnhof', 'fahrplan', 'tunnel', 'kreuz', 'weiche', 'zwei', 'kurven', 'luecken'],
         'skyline': ['classic', 'daily', 'stock', 'sonne', 'luege', 'park', 'platz', 'diag', 'hex', 'frei'],
         'schiffe': ['classic', 'daily', 'riff', 'ring', 'hidden', 'sonar', 'flow', 'tetris', 'colors', 'secret', '-duel', 'nebelflotten', 'tiefsee'],
         'wordle': ['classic', '-tag', 'streng', 'ultra', 'zwei', 'vier', '-zeit', 'warm', 'nebel', 'zaehlen', 'flunker', '-hinter', 'letzte', 'rueck', 'doppelflunker', '-hinterhalt'],
         'shiki': ['classic', '-tag', 'streng', 'ultra', 'zwei', 'vier', '-zeit', 'groesser', 'nebel', 'zaehlen', 'beide', 'klammer', 'quadrat', 'flunker', '-hinter', 'letzte', 'rueck', 'doppelflunker', '-hinterhalt'],
         'slitherlink': ['classic', 'daily', 'station', 'bau', 'tiere', 'perlen', 'gross', 'waben', 'fliesen', 'two', 'grosswaben', 'wabenpaar', 'gehege'],
         'tentai': ['classic', 'daily', 'loch', 'planet', 'gurt', 'groesse', 'farbe', 'paar', 'waben', 'achse'],
         'to': ['classic', 'daily', 'summe', 'mal', 'mauer', 'schraeg', 'hex', 'rund', 'schluss', 'einzel'],
         'suiso': ['classic', 'daily', 'verdeckt', 'daneben', 'fels', 'halb', 'dampf', 'oel', 'rohr', 'waben', 'dampfoel', 'pipeline', 'dampfwaben'],
         'kaiten': ['classic', 'daily', 'summe', 'mal', 'gleich', 'zwei', 'randlos', 'hex', 'joker', 'paar'],
         'karamari': ['classic', 'daily', 'fest', 'zuege', 'kurz', 'farben', 'schrank', 'frei', 'dreh', 'eine'],
         'takuzu': ['classic', 'daily', 'gleich', 'gatter', 'rechnen', 'wechsel', 'randlos', 'bloecke', 'fehler', 'waben'],
         'boheki': ['classic', 'daily', 'rand', 'tabu', 'zwei', 'ecke', 'ausbruch', 'umbau', 'waben', 'leitung'],
         'kanjo': ['classic', 'daily', 'takt', 'zwei', 'einbahn', 'schlaufen', 'randlos', 'hex', 'verdeckt', 'paar'],
         'naname': ['classic', 'daily', 'farben', 'daneben', 'laenge', 'ziele', 'luecken', 'koppeln', 'rundum', 'rauten'],
         'fusen': ['classic', 'daily', 'verdeckt', 'summe', 'oder', 'doppelt', 'netz', 'abstand', 'wind', 'welt'],
         'damu': ['classic', 'daily', 'verdeckt', 'summe', 'boote', 'nachbarn', 'fels', 'mauer', 'abfluss', 'trocken'],
         'jishaku': ['classic', 'daily', 'verdeckt', 'ladung', 'lang', 'eisen', 'schraeg', 'kette', 'randlos', 'waben'],
         'kuruma': ['classic', 'daily', 'zwei', 'roller', 'pfeiler', 'hex', 'einbahn', 'tank', 'schranke', 'paar'],
         'zurasu': ['classic', 'kunst', 'land', 'zahlen', 'daily', 'roll', 'gross', 'ring', 'summen', 'mauern', 'schienen', 'zuege'],
         'suido': ['classic', 'daily', 'halb', 'zaehler', 'verdeckt', 'warm', 'ventil', 'doppel', 'randlos', 'hex'],
         'mizu': ['classic', 'daily', 'ziel', 'end', 'rohre', 'knapp', 'leck', 'schwamm', 'hahn', 'oel']}
css, js = ((H / f'challenge.{e}').read_text() for e in ('css', 'js'))
sc, sj = ((H / f'statistik.{e}').read_text() for e in ('css', 'js'))  # the statistics and "Mein Profil", only on the start page
sc, pj = sc + (H / 'profil.css').read_text() + (H / 'auslastung.css').read_text(), (H / 'profil.js').read_text() + (H / 'auslastung.js').read_text()
# "Meine Statistik" over all games: the letters before the keys of every game, read out of its SX
pj = (H / 'gesamt.js').read_text().replace('/*__SX__*/{}', json.dumps({g: re.search(r'\bSX=\{p:"([a-z]+-)"', (R / g / f'{g}.html').read_text())[1] for g in MODES}, separators=(',', ':'))) + '  ' + (H / 'geraete.js').read_text() + '  ' + pj
# The part of "Meine Geräte" that a game needs to send a solved puzzle at once
_p = [re.search(r'\bSX=\{p:"([a-z]+-)"', (R / g / f'{g}.html').read_text())[1] for g in MODES]
assert len(set(_p)) == len(_p), ('two games share their keys', [x for x in _p if _p.count(x) > 1])  # as Auftrieb and Wasserstand did until 2027-01-01
SXS = 'const SXP=' + json.dumps({g: re.search(r'\bSX=\{p:"([a-z]+-)"', (R / g / f'{g}.html').read_text())[1] for g in MODES}, separators=(',', ':')) + ';\n'
gj = re.sub(r'    // <only the start page>\n.*?(?:    // </only the start page>\n|\Z)', '', (H / 'geraete.js').read_text(), flags=re.S)
gj = '  ' + SXS + '  ' + gj.replace('const GV=(()=>', '(()=>', 1) + (H / 'geraete-spiel.js').read_text()
js = js.replace('/*__BILDER__*/\n', (H / 'bilder.js').read_text())
# The picture with the fireworks: the games have it in their dialogs, the start page takes the same lines
_d = (R / 'gemeinsam/dialoge/dialoge.js').read_text()
CHEER = 'const cheer=(()=>{const G="var(--m)",L="var(--lq)",S="var(--bg)";\n' + _d[_d.index('  let id=0;const hero='):_d.index('  // </cheer>')] + '  return cheerPic})();'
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
    code = js.replace('/*__SPIEL__*/', g).replace('/*__SERVER__*/', SERVER).replace('/*__MODI__*/{}', json.dumps(MODES, separators=(',', ':'))).replace('/*__NAMEN__*/{}', json.dumps(NAMES, ensure_ascii=False, separators=(',', ':')))
    if not g:  # the search of the start page needs the keys of the variants, in the order of GI
        code = code.replace('return{game:gameOn,', 'return{modes:MODES,game:gameOn,')
        assert 'modes:MODES' in code
    code = code.replace('/*__CHEER__*/', 'const cheer=o=>DLG.cheer(o);' if g else CHEER)
    code = code.replace('  /*__STATISTIK__*/\n', '' if g else '  ' + sj).replace('  /*__PROFIL__*/\n', gj if g else '  ' + pj)
    # The search of the start page shows the tiles small, its pictures take the same gold
    s = put(s, CA, CB, css if g else css.replace('.ch #home .pic{', '.ch :is(#home .pic,#se .pc){').replace(CB, sc + CB), lambda s: s.rindex('</style>', 0, s.index('<section id="start"') if g else s.index('<div class="wa"')))
    # Behind everything else of the page, inside the block of the start page, in a game before the lines with CHL.game()
    s = put(s, JA, JB, code, lambda s: s.index(GAME) if g else s.rindex('}\n</script>'))
    f.write_text(s)
    print(f.relative_to(R))

# server/src/spiele.js: names of the games and variants and the words of the app in every language, for the page behind an invitation link
LG = ['de', 'en', 'es', 'fr', 'ja', 'ko']
WORDS = ['Spielen', 'Challenge', 'Drucken', 'Meine Challenges', 'Einladung erhalten?', 'Flexibel', 'Live', 'Std.', 'Min.', 'Sek.', 'Größe {g}, Schwierigkeit {s}',
         'Wähle auf der Startseite „Challenge“.', 'Öffne unten den Kalender „Meine Challenges“.', 'Klein', 'Mittel##Größe', 'Groß', 'Mega', 'Leicht', 'Mittel', 'Schwer']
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
    games[g] = {'n': names, 'm': {m: say(k) for m, k in zip(modes, kinds) if m[0] != '-'}}
(R / 'server/src/spiele.js').write_text('// Written by gemeinsam/challenge/einbauen.py, do not change it here. Every list in the order of LG\nexport const LG = ' + json.dumps(LG) + ';\nexport const GAMES = ' + json.dumps(games, ensure_ascii=False) + ';\nexport const WORDS = ' + json.dumps({**{k: say(k) for k in WORDS}, 'Tag': ['Tag'] + [d.get('one', d['other']) for d in days], 'Tage': ['Tage'] + [d['other'] for d in days]}, ensure_ascii=False) + ';\n')
