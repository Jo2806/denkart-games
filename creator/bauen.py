"""Builds creator.html from src/. Run after every change in src/: python3 bauen.py  (--test DIR also writes the test version for an artifact)."""
import sys,json,pathlib
D=pathlib.Path(__file__).parent;S=D/'src';r=lambda n:(S/n).read_text()
def page(test):
    h=r('vorlage.html').replace('/*CSS*/',r('stil.css').strip())
    sc=[('schrift',r('schrift.js')),('motoren',r('motoren.js')),('zeichnen',r('zeichnen.js')),('pdf',r('pdf.js')),('spiele',r('spiele.js')),('daten','const VAR='+json.dumps(json.loads(r('varianten.json')),ensure_ascii=False,separators=(',',':'))+';\nconst BEISPIEL='+r('beispiele.json')+';'+("\nconst TESTVERSION=1;" if test else '')),('regeln',r('regeln.js')),('motive',r('motive.js')),('titel',r('titel.js')),('buch',r('buch.js')),('ansicht',r('ansicht.js')),('app',r('app.js'))]
    out=''.join(f'<script id="s-{n}">\n{c.strip().replace("</script","<\\/script")}\n</script>\n' for n,c in sc)
    if test:h=h.replace('<!--META-->','<meta name="claude:search" content="Baukasten für eigene Logikrätsel-Bücher. Man wählt aus 16 Spielen, bestimmt Papier, Spielvarianten und Schwierigkeit, verschiebt Seiten, gestaltet die Titelseite und speichert das fertige Heft als PDF. Dunkle Oberfläche mit Gold, für das Handy gemacht.">')
    st=D/'test/startseite.html'
    if test and st.exists():out=st.read_text()+out
    # In the installed app iOS blurs the top of a page that reaches behind the clock, so the page begins below it, like the start page
    if not test:h=h.replace(',viewport-fit=cover','')
    return h.replace('<!--META-->\n','').replace('<!--SCRIPTS-->\n',out)
(D/'creator.html').write_text(page(0))
if '--test' in sys.argv:
    o=pathlib.Path(sys.argv[sys.argv.index('--test')+1]);o.mkdir(parents=True,exist_ok=True);(o/'index.html').write_text(page(1))
print((D/'creator.html').stat().st_size//1024,'KB')
