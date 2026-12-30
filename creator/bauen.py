"""Builds creator.html from src/. Run after every change in src/: python3 bauen.py  (--test DIR also writes the test version for an artifact)."""
import re,sys,json,pathlib,subprocess
D=pathlib.Path(__file__).parent;S=D/'src';r=lambda n:(S/n).read_text()
def modi():  # games and variants in the order of the pictures, from gemeinsam/challenge/einbauen.py
    import ast
    t=ast.parse((D.parent/'gemeinsam/challenge/einbauen.py').read_text())
    return json.dumps(next(ast.literal_eval(n.value) for n in t.body if isinstance(n,ast.Assign) and n.targets[0].id=='MODES'),separators=(',',':'))

def spieltexte():
    """The translations of names, short lines and rules of the variants, taken from the games: {language: {"sudoku.diag": {n, d, r}}}"""
    T=D.parent/'gemeinsam/texte';V=json.loads(r('varianten.json'));out={}
    for l in sorted(p.name for p in T.iterdir() if (p/'creator.json').exists()):
        out[l]={}
        for g in V:
            w=json.loads((T/l/'alle.json').read_text())|json.loads((T/l/f'{g}.json').read_text());ohne={}
            for k,x in w.items():
                if isinstance(x,str):ohne.setdefault(k.split('##')[0],x)
            for v,m in V[g]['v'].items():
                q={f:w[m[f]] if isinstance(w.get(m[f]),str) else ohne.get(m[f]) for f in 'ndr' if m[f]}
                if v!='daily' and None in q.values():print('missing in',l,g,v,[m[f] for f in q if q[f] is None])
                out[l][g+'.'+v]={f:x for f,x in q.items() if x}
    return out
def kaufstil():
    """The styles of the purchase window, taken from the demo version of the app"""
    c=(D.parent/'gemeinsam/demo/demo.css').read_text()
    return '\n'+re.search(r'^:root\{[^}]*?;(?=\n)',c,re.M)[0]+'}\n'+''.join(re.findall(r'^\.(?:lt|hc)\{--dmg.*\n',c,re.M))+'.dmk{flex:none}\n'+c[c.index('#dms{position'):c.index('/* ---- End of the demo')].strip()+'\n.dms .dmk{display:inline}.dms h2 i{font-style:normal;color:var(--dmg)}'
def page(test):
    h=r('vorlage.html').replace('/*CSS*/',r('stil.css').strip()+kaufstil()).replace('<!--FARBWELT-->\n',(D.parent/'gemeinsam/farbwelt/farbwelt.js').read_text()).replace('<!--HOCHFORMAT-->\n',(D.parent/'gemeinsam/hochformat/hochformat.js').read_text())
    sc=[('texte',r('texte.js')),('schrift',r('schrift.js')),('motoren',r('motoren.js')),('zeichnen',r('zeichnen.js')),('pdf',r('pdf.js')),('spiele',r('spiele.js')),('daten','const ZAHLEN='+re.search(r'const NUM=(\[[\d,]+\])',(D.parent/'index.html').read_text())[1]+';\nconst VAR='+json.dumps(json.loads(r('varianten.json')),ensure_ascii=False,separators=(',',':'))+';\nconst VARL='+json.dumps(spieltexte(),ensure_ascii=False,separators=(',',':'))+';\nconst BEISPIEL='+r('beispiele.json')+';'+("\nconst TESTVERSION=1;" if test else '')),('regeln',r('regeln.js')),('motive',r('motive.js')),('titel',r('titel.js')),('zeichen','\n'.join(l for l in (D.parent/'gemeinsam/challenge/challenge.js').read_text().split('\n') if l.startswith(('function szi(','function lvi(')))),('buch',r('buch.js')),('ansicht',r('ansicht.js')),('app',r('app.js')),('challenge',r('challenge.js').replace('/*__SERVER__*/',(D.parent/'gemeinsam/challenge/server.txt').read_text().strip()).replace('/*__MODI__*/{}',modi()))]
    out=''.join(f'<script id="s-{n}">\n{c.strip().replace("</script","<\\/script")}\n</script>\n' for n,c in sc)
    if test:h=h.replace('<!--META-->','<meta name="claude:search" content="Baukasten für eigene Logikrätsel-Bücher. Man wählt aus 16 Spielen, bestimmt Papier, Spielvarianten und Schwierigkeit, verschiebt Seiten, gestaltet die Titelseite und speichert das fertige Heft als PDF. Dunkle Oberfläche mit Gold, für das Handy gemacht.">')
    st=D/'test/startseite.html'
    if test and st.exists():out=st.read_text()+out
    # In the installed app iOS blurs the top of a page that reaches behind the clock, so the page begins below it, like the start page
    if not test:h=h.replace(',viewport-fit=cover','',1)  # only the first one, the portrait block below holds the same words
    return h.replace('<!--META-->\n','').replace('<!--SCRIPTS-->\n',out)
# The rules for paper whose words depend on colour or grey are put together in regeln.js: the list of them for gemeinsam/texte/einbauen.py
subprocess.run(['node',D/'regeltexte.js'],check=True)
subprocess.run([sys.executable,D.parent/'gemeinsam/texte/einbauen.py','creator'],check=True,stdout=subprocess.DEVNULL)
(D/'creator.html').write_text(page(0))
if '--test' in sys.argv:
    o=pathlib.Path(sys.argv[sys.argv.index('--test')+1]);o.mkdir(parents=True,exist_ok=True);(o/'index.html').write_text(page(1));[(o/f.name).write_bytes(f.read_bytes()) for f in D.glob('schrift-*.js')]
print((D/'creator.html').stat().st_size//1024,'KB')
