#!/usr/bin/env python3
"""Puts the texts block (texte.js) with the translations into every page that is already prepared for them. Guide: gemeinsam/texte.md

  einbauen.py                 after changing texte.js or a translation. Then raise the versions and run the build.sh of those that have one
  einbauen.py <page> ...      the same, and puts the block into these pages for the first time (folder of the game, or "index")
  einbauen.py --pruefen       writes nothing; reports texts that can't be translated yet and translations that are missing or left over
  einbauen.py --neu           writes nothing; prints the texts of "Was ist neu" without a translation, as JSON for each language
  einbauen.py --liste [page]  writes nothing; prints all German texts as JSON, the start of a translation

Translations: <language>/<page>.json for one page and <language>/alle.json for all, {"German text": "translation"};
"Was ist neu" of all pages is in <language>/neu.json. A text with one and many: {"{n} Tipps": {"one": "{n} hint", "other": "{n} hints"}}."""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
H = Path(__file__).resolve().parent
R = H.parents[1]
A, B, C = '// ---- Texts (Jo', '// ---- End of the texts ----\n', '// ---- Names of the games'
SLOT = re.compile(r'/\*SPRACHEN\*/.*?/\*ENDE\*/', re.S)
NEWS = re.compile(r'/\*NEUES\*/.*?/\*ENDE\*/', re.S)
# Parts of a page that are not checked: blocks with a source of their own (checked there) and "Was ist neu" with its pictures (see news() and pictures())
SKIP = [(A, B), (C, '// ---- End of the names ----'), ('// ---- Portrait only (Jo', '// ---- End of portrait only ----'), ('// ---- Themes (Jo', '// ---- End of the themes ----'),
        ('// ---- Messages (Jo', '// ---- End of the messages ----'), ('// ---- Help (Jo', '// ---- End of the help ----'), ('// ---- Pointer to the help (Jo', '// ---- End of the pointer to the help ----'),
        ('// ---- Demo version (Jo', '// ---- End of the demo version ----'), ('// ---- Start screen (Jo', '// ---- End of the start screen ----'), ('// ---- Band of the games (Jo', '// ---- End of the band ----'),
        ('// ---- Report a bug or a wish (Jo', '// ---- End of the report ----'), ('// ---- Success animation (Jo', '// ---- End of the success animation ----'),
        ('// ---- Settings of a game (Jo', '// ---- End of the settings of a game ----'),
        ('const KD=', '\n'), ('const PARTS=', '\n'), ('const WHATS_NEW={', '\n};'), ('const WN_PIC={', '\n};'), *((f'const {x}=', '\n') for x in ['WN_BANNER', 'WN_LIST', 'WN_HAND', 'WN_VER', 'WN_THEME', 'wIcon'])]
# Shared blocks whose texts are not prepared yet. Take one out here once it is done
OPEN = ['farbwelt/farbwelt.js']
# Pages that carry the block already but still have German texts of their own
PARTLY = []
# Files with a list of texts, "text|text|...": the page shows them through TXT.t()
DATA = {'creator': ('creator/src/regeltexte.json', re.compile(r'"texte":\s*"([^"]*)"')),
        'hanjie': ('hanjie/motive-1.js', re.compile(r'const NAMES="([^"]*)"'))}
# Words in the code that look like a text
NOT = {'Logi', 'Android ', 'Anna', 'Ben', 'Escape', 'Enter', 'Backspace', 'Delete', 'Tab', 'Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Geist', 'Geist Mono', 'MSStream', 'Failed to fetch', '-Rätsel (', ' · © 2026 Denkart Games'}


# Only in the Creator: names stored or used as a key, sizes of paper, parts of markup, and the switches of its test version
NOT_CREATOR = re.compile(r'Mein Rätselbuch|Letter|Demo|Deutsch|English|Leicht|Mittel|Schwer| Denkart Games|" data-von="|\nlet seen=.*|</div><div class="zl"><span>Sprache.*|</select></div><div class="zl"><span>Theme.*', re.S)


def creator(f, s):
    """The places of a Creator file where a text is no text for the player: the PDF writer, parts for the test version only, and the German names in SPIELE, which give way to DKN."""
    if f.name in ('texte.js', 'regeln.js', 'pdf.js'):  # texte.js: made of the blocks; the rules of regeln.js come from DATA
        return []
    s = re.sub(r'// texte: only in the test version.*?// texte: end', lambda m: '\n' * m[0].count('\n'), s, flags=re.S)
    if f.name == 'spiele.js':
        s = re.sub(r'^(\w+:\{n:)"[^"]*"', r'\1""', s, flags=re.M)
    return [(l, v) for l, v in loose(s) if not NOT_CREATOR.fullmatch(v)]


def literals(s, dead=None):
    """All string literals of a script: (position, end, value). Comments and regular expressions are left out (dead takes their places), the code inside `${}` is read too."""
    out, i, n, last = [], 0, len(s), ''
    dead = [] if dead is None else dead
    stack = []

    def text(i, q):
        j, v = i, ''
        while j < n and s[j] != q:
            if s[j] == '\\':
                e = s[j + 1]
                if e in 'ux' and (m := re.match(r'u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})', s[j + 1:j + 12])):
                    v += chr(int(m[1] or m[2] or m[3], 16))
                    j += 1 + m.end()
                    continue
                v += {'n': '\n', 't': '\t', '\n': ''}.get(e, e)
                j += 2
            elif q == '`' and s.startswith('${', j):
                return j, v, True
            else:
                v += s[j]
                j += 1
        return j, v, False
    while i < n:
        c = s[i]
        if c.isspace():
            i += 1
        elif s.startswith('//', i):
            dead.append((i, (s.find('\n', i) + 1) or n))
            i = dead[-1][1]
        elif s.startswith('/*', i):
            dead.append((i, s.index('*/', i) + 2))
            i = dead[-1][1]
        elif c in '"\'`' or c == '}' and stack and stack[-1] == 0:
            q = c
            if c == '}':
                stack.pop()
                q = '`'
            j, v, more = text(i + 1, q)
            out.append((i, j + 1, v))
            if more:
                stack.append(0)
                i, last = j + 2, '('
            else:
                i, last = j + 1, 'x'
        elif c == '/' and (last in '(,=:[!&|?{};+-*%~^<>' or last == 'return'):
            j, cl = i + 1, False
            while s[j] != '/' or cl:
                cl = True if s[j] == '[' else False if s[j] == ']' else cl
                j += 2 if s[j] == '\\' else 1
            dead.append((i, j + 1))
            i, last = j + 1, 'x'
        elif c.isalnum() or c in '_$':
            m = re.compile(r'[\w$]+').match(s, i)
            i, last = m.end(), 'return' if m[0] in ('return', 'typeof', 'case', 'of', 'in') else 'x'
        else:
            if stack:
                stack[-1] += {'{': 1, '}': -1}.get(c, 0)
            i, last = i + 1, c
    return out


def calls(s):
    """The texts in $t() and $n(): {key: None or the text for one}, the literals used, and mistakes."""
    dead = []
    lit = {a: (e, v) for a, e, v in literals(s, dead)}
    dead += [(a, e) for a, (e, _) in lit.items()]
    keys, used, bad = {}, set(), []
    for m in re.finditer(r'(?<![\w$])(?<!(?<!\.\.)\.)\$([tn])\(', s):
        if any(a < m.start() < e for a, e in dead):
            continue
        i = m.end()
        if m[1] == 'n':                       # behind the first comma that is not in brackets
            d = 0
            while s[i] != ',' or d:
                if i in lit:
                    i = lit[i][0]
                    continue
                d += (s[i] in '([{') - (s[i] in ')]}')
                i += 1
            i += 1
        got = []
        for _ in range(2 if m[1] == 'n' else 1):
            if i not in lit or s[lit[i][0]] not in ',)':
                bad.append('$%s() needs a plain text, not put together: %s' % (m[1], s[m.start():m.start() + 90].split('\n')[0]))
                break
            got.append(lit[i][1])
            used.add(i)
            i = lit[i][0] + 1
        else:
            k, one = got[-1], got[0] if m[1] == 'n' else None
            if keys.get(k, one) != one:
                bad.append(f'"{k}" is used with two different texts for one, or with $t() and $n()')
            keys[k] = one
    return keys, used, bad


class Page(HTMLParser):
    """The texts in the HTML of a page, found by the same rules as page() in texte.js."""
    VOID = {'meta', 'link', 'input', 'br', 'img', 'hr', 'source', 'path', 'circle', 'rect', 'line', 'polygon', 'polyline'}

    def __init__(self, s):
        super().__init__(convert_charrefs=True)
        self.keys, self.st, self.s, self.lines = [], [], s, [0]
        for l in s.split('\n'):
            self.lines.append(self.lines[-1] + len(l) + 1)
        self.feed(s)

    def at(self):
        l, c = self.getpos()
        return self.lines[l - 1] + c

    def add(self, x, c=None):
        x = ' '.join(x.split())
        if re.search(r'[^\W\d_]{2}', x):
            self.keys.append(x + ('##' + c if c else ''))

    def handle_starttag(self, tag, attrs, closed=False):
        a = dict(attrs)
        off = self.st and self.st[-1]['off']
        if not off:
            for k in ('aria-label', 'title', 'placeholder', 'alt', 'data-h'):
                if a.get(k):
                    self.add(a[k])
        off = off or tag in ('script', 'style', 'svg', 'h1', 'head') or 'data-nm' in a or 'lang' in a or {'gs-wm', 'cr', 'tile'} & set((a.get('class') or '').split())  # tiles get their names from DKN
        if tag not in self.VOID and not closed:
            self.st.append({'tag': tag, 'off': off or 't' in a or 'data-t' in a, 'c': a.get('data-tc'), 't': self.at() + len(self.get_starttag_text()) if 'data-t' in a and not off else None})

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs, True)

    def handle_endtag(self, tag):
        while any(e['tag'] == tag for e in self.st):
            e = self.st.pop()
            if e['tag'] == tag:
                if e['t']:
                    self.add(self.s[e['t']:self.at()], e['c'])
                break

    def handle_data(self, d):
        if self.st and not self.st[-1]['off']:
            self.add(d, self.st[-1]['c'])


def blank(s):
    """Takes out what SKIP names, the lines stay."""
    for a, b in SKIP:
        i = s.find(a)
        if i >= 0:
            j = end(s, i, b)
            s = s[:i] + '\n' * s.count('\n', i, j) + s[j:]
    return s


PIECE = re.compile(r'\b(und|oder|von|vom|mit|ohne|nur|noch|nicht|sind|muss|darf|passt|geht|bisher|weitere|gesperrt|geschafft|gewonnen|verloren|versenkt)\b')


def loose(s):
    """Literals that look like a text for the player and stand outside $t() and $n()."""
    used = calls(s)[1]
    for a, _, v in literals(s):
        if a in used or v in NOT or re.search(r'Geist(?: Mono)?,', v) or re.fullmatch(r'\w+ ?\|[\w\s’-]+|[ÄÖÜß]+', v) or re.search(r'throw (?:new )?Error\($', s[max(0, a - 16):a]):
            continue
        x = ' '.join(re.findall(r'(?:aria-label|title|placeholder|alt)="([^"<>]*)', v)) + ' ' + re.sub(r'<[^<>]*$', '', re.sub(r'^[^<>]*">', '', re.sub(r'<[^<>]*>', ' ', v)))
        if (re.search(r'[äöüßÄÖÜ„“]|\b[A-Z][a-z]{2,}\b', x) or ' ' in v and PIECE.search(x)) and not re.search(r'^[\s\w:;,.()%#/+*!-]*[:{][^ ]*;', x):
            yield s.count('\n', 0, a) + 1, v


SCRIPT = re.compile(r'<script[^>]*>(.*?)</script>', re.S)


def scripts(s):
    """Only the scripts of a page, on the lines where they stand."""
    out, p = '', 0
    for m in SCRIPT.finditer(s):
        out += '\n' * s.count('\n', p, m.start(1)) + m[1]
        p = m.end(1)
    return out


def source(name):
    """The files of a page that hold its texts; the first one takes the block."""
    if name == 'index':
        return [R / 'index.html']
    if name == 'intro':
        return [H.parent / 'intro/intro.html']
    if name == 'creator':                     # no game: the blocks stand in a file of their own, the generators hold no texts
        d = R / 'creator/src'
        return [d / 'texte.js', *(f for f in sorted(d.glob('*.js')) if f.name not in ('texte.js', 'motoren.js', 'schrift.js'))]
    d = R / name / 'src'
    return [d / f'{name}.html', *sorted(d.glob('*.js'))] if d.exists() else [R / name / f'{name}.html']


def news(name):
    """The texts of "Was ist neu" of a page, and mistakes in its form."""
    s = source(name)[0].read_text()
    i = s.find('const WHATS_NEW={')
    if i < 0:
        return {}, []
    s = s[i:s.index('\n};', i)]
    dead = []
    lit = {a: (e, v) for a, e, v in literals(s, dead)}
    dead += [(a, e) for a, (e, _) in lit.items()]
    keys, bad = {}, []
    for m in re.finditer(r'(?<=[{,])\s*[ht]\s*:\s*', s):
        if any(a <= m.start() < e for a, e in dead):
            continue
        if m.end() not in lit or s[m.end()] != '"' or s[lit[m.end()][0]] not in ',}':
            bad.append('"Was ist neu" needs h:"…",t:"…" with plain texts: ' + s[m.start():m.start() + 90].strip())
        elif lit[m.end()][1]:
            keys[lit[m.end()][1]] = None
    return keys, bad


def end(s, i, b):
    """Where a part ends that starts at i; a list written on one line ends with it."""
    j = s.find('\n', i)
    return j if b == '\n};' and s[i:j].endswith('};') else s.index(b, i)


def pictures(s):
    """The words on the pictures of "Was ist neu". The page translates them with TXT.go(). The words on the tiles of Wordle stay."""
    out = {}
    for a, b in SKIP:
        if not re.match(r'const (?:W(?:N|HATS)_|wIcon)', a) or a not in s:
            continue
        t = s[s.index(a):end(s, s.index(a), b)]
        used = calls(t)[1]
        for i, _, v in literals(t):
            if i in used or re.search(r'\bwT\($|[{,][ht]:$', t[:i]) or v in NOT:
                continue
            for x in re.split(r'<[^<>]*>', re.sub(r'<[^<>]*$', '', re.sub(r'^[^<>]*">|^>', '', v))):
                x = ' '.join(x.split())
                if re.search(r'[A-ZÄÖÜ][a-zäöüß]{2}|[a-zäöüß]{3,} [A-ZÄÖÜa-zäöüß]', x) and not re.search(r'[;{}=]|^[#.]', x):
                    out[x] = None
    return out


def texts(name):
    """All texts of a page, those of the shared blocks included."""
    keys, bad = {}, []
    for f in source(name):
        s = f.read_text()
        for k, one, b in ([(calls(x), None, None) for x in SCRIPT.findall(s)] if f.suffix == '.html' else [(calls(s), None, None)]):
            keys.update({q: o for q, o in k[0].items() if q not in keys})
            bad += [f'{q}: with and without one and many' for q, o in k[0].items() if keys[q] != o] + k[2]
        if f.suffix == '.html':
            body = s[s.index('<body'):]
            for k in [*Page(SCRIPT.sub('', body)).keys, *pictures(s)]:
                keys.setdefault(k, None)
    if name in DATA:
        for k in DATA[name][1].search((R / DATA[name][0]).read_text())[1].split('|'):
            keys.setdefault(k, None)
    return keys, bad


def languages():
    return sorted(p.name for p in H.iterdir() if p.is_dir() and not p.name.startswith(('_', '.')))


def new(lang):
    f = H / lang / 'neu.json'
    return json.loads(f.read_text()) if f.exists() else {}


def words(lang, name):
    get = lambda n: json.loads((H / lang / f'{n}.json').read_text()) if (H / lang / f'{n}.json').exists() else {}
    return get('alle') | get(name)


names = ['index', 'intro'] + sorted(p.name for p in R.iterdir() if (p / f'{p.name}.html').exists())


def ready():
    return [n for n in names if A in source(n)[0].read_text()]


def block(name):
    """The place in texte.js for "Was ist neu" of a page; what has no translation shows in German."""
    ls = languages()
    cat = [new(l) for l in ls]
    out = {'': ls} | {x: [c.get(x, '') for c in cat] for x in news(name)[0] if any(c.get(x) for c in cat)}
    return '/*NEUES*/' + (json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') if len(out) > 1 else '{}') + '/*ENDE*/'


def main():
    args = sys.argv[1:]
    if '--neu' in args:
        k = {x: '' for n in ready() for x in news(n)[0]}
        print(json.dumps({l: {x: '' for x in k if not new(l).get(x)} for l in languages()}, ensure_ascii=False, indent=1))
        return
    if '--liste' in args:
        out = {}
        for n in args[args.index('--liste') + 1:] or ready():
            out.update(texts(n)[0])
        print(json.dumps({k: {'one': v, 'other': k} if v is not None else k for k, v in out.items()}, ensure_ascii=False, indent=1))
        return
    if '--pruefen' in args:
        bad, seen, neu, lost = [], {}, {}, {}
        for n in ready():
            for f in source(n) if n not in PARTLY else []:
                s = f.read_text()
                if f.suffix == '.html':
                    s = scripts(blank(s))
                bad += [f'{f.relative_to(R)}:{l}: outside $t(): {v[:110]!r}' for l, v in (creator(f, s) if n == 'creator' else loose(s))]
            k, b = texts(n)
            page = (source(n)[0] if n in ('index', 'intro') else R / n / f'{n}.html').read_text()
            first = re.search(r'^(?!//).*\$[tn]\(', page, re.M)
            if first and first.start() < page.index('const TXT='):
                b.append('$t() is used before the block with the texts')
            bad += [f'{n}: {x}' for x in b]
            k2, b = news(n)
            bad += [f'{n}: {x}' for x in b]
            neu.update(k2)
            slot = NEWS.search(page)
            if slot and slot[0] != block(n):
                bad.append(f'{n}: "Was ist neu" in the page is not up to date: run einbauen.py' + (f' and {n}/build.sh' if (R / n / 'build.sh').exists() else ''))
            for lang in languages():
                w, w2 = words(lang, n), new(lang)
                for x in k2:
                    if not w2.get(x):
                        lost.setdefault((lang, x), []).append(n)
                bad += [f'{n}, {lang}: missing: {x}' for x in k if x not in w]
                for x in k:
                    v = w.get(x)
                    if v is not None and (isinstance(v, dict) != (k[x] is not None)):
                        bad.append(f'{n}, {lang}: one and many do not fit: {x}')
                    elif v is not None:
                        for q in v.values() if isinstance(v, dict) else [v]:
                            miss = set(re.findall(r'\{\w+\}', x)) ^ set(re.findall(r'\{\w+\}', q))
                            if miss - {'{n}'} or miss and not isinstance(v, dict):
                                bad.append(f'{n}, {lang}: placeholders differ: {x}')
            seen[n] = k
        bad += [f'"Was ist neu", {lang}: missing: {x} ({", ".join(n)})' for (lang, x), n in lost.items()]
        for lang in languages():
            for f in sorted((H / lang).glob('*.json')):
                all_ = neu if f.stem == 'neu' else set().union(*seen.values()) if f.stem == 'alle' else seen.get(f.stem, {})
                bad += [f'{lang}/{f.name}: no longer used: {x}' for x in json.loads(f.read_text()) if x not in all_]
        for f in sorted(H.parent.glob('*/*.js')):
            if f.parent != H and str(f.relative_to(H.parent)) not in OPEN:
                x = f.read_text()
                bad += [f'{f.relative_to(R)}:{l}: outside $t(): {v[:110]!r}' for l, v in loose(x if '<script' not in x else scripts(x))]
        # One version for the whole app (Jo, 2026-12-30): the start page always has the highest number
        num = lambda f: [int(x) for x in re.findall(r'\d+', re.search(r'''const APP_VER=["']([^"']+)''', f.read_text())[1])]
        top = num(R / 'index.html')
        bad += [f'{f.relative_to(R)}: newer than index.html, give index.html the same APP_VER' for f in sorted(R.glob('*/*.html')) if f.stem == f.parent.name and 'const APP_VER=' in f.read_text() and num(f) > top]
        print('\n'.join(bad) or 'ok: ' + ', '.join(f'{n} {len(k)}' for n, k in seen.items()))
        sys.exit(bool(bad))
    js = (H / 'texte.js').read_text()
    done = ready()
    for n in args:
        assert n in names, f'no page {n}'
    for n in sorted(set(done) | set(args), key=names.index):
        f = source(n)[0]
        s = f.read_text()
        i = s.find(A)
        if i >= 0:
            s = s[:i] + s[s.index(B, i) + len(B):]
        if n != 'intro':                      # the intro has no names of games, there the block keeps its place
            i = s.index(C)
        k = texts(n)[0]
        cat = {l: {x: w[x] for x in k if x in w} for l in languages() for w in [words(l, n)]}
        blk = SLOT.sub(lambda m: '/*SPRACHEN*/' + json.dumps(cat, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '/*ENDE*/', NEWS.sub(lambda m: block(n), js))
        f.write_text(s[:i] + blk + s[i:])
        print(f.relative_to(R))


if __name__ == '__main__':
    main()
