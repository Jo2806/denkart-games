"""Subset of Geist and Outfit (SIL Open Font License, schrift/LIZENZ.txt and LIZENZ-Outfit.txt) for the pages of the book and for the PDF.
Needs the ttf files of the npm package geist: python3 einbauen_schrift.py <folder with Geist-Regular.ttf>
and of Outfit-SemiBold.ttf and Outfit-Bold.ttf (static files from Google Fonts), put into the same folder.
With JP-400.ttf, JP-700.ttf, KR-400.ttf, KR-700.ttf there (Noto Sans JP and KR from Google Fonts, SIL Open Font License, made static with
fontTools.varLib.instancer) it also writes schrift-ja.js and schrift-ko.js beside creator.html, which the page loads only in these languages.
Run it again when a Japanese or Korean text needs a character that is not in there (it takes them from gemeinsam/texte/ and prints those the font lacks)."""
import sys,base64,json,io,pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
src=sys.argv[1];CH=''.join(map(chr,range(32,127)))+'ÄÖÜäöüßÉÈÊÀÂÇÑÓÍÚéèêàâçñóíúáôîûëïœ¿¡„“”‚‘’–—…·•×÷−½°«»?&©→←✓≠ÎÔÛÙŒÁÏËÌÒùìòý'
def satz(name,ch):
    s=subset.Subsetter(subset.Options(layout_features=[],hinting=False,desubroutinize=True,glyph_names=False,notdef_outline=True))
    t=TTFont(f"{src}/{name}.ttf");s.populate(text=ch);s.subset(t);b=io.BytesIO();t.save(b)
    t=TTFont(io.BytesIO(b.getvalue()));cm=t.getBestCmap();G=t.getGlyphOrder();u=t["head"].unitsPerEm;h=t["hmtx"];hh=t["hhea"];gi={g:i for i,g in enumerate(G)}
    print(name,len(b.getvalue()),"missing",[c for c in ch if ord(c) not in cm][:40],"cap",t["OS/2"].sCapHeight/u)
    d=b.getvalue()
    if len(ch)>1000:  # the PDF keeps only the outlines it uses and needs no more tables than these
        for x in [x for x in t.keys() if x not in("GlyphOrder","head","hhea","maxp","hmtx","loca","glyf","cmap","OS/2","name","post")]:del t[x]
        assert not any(t["glyf"][g].isComposite() for g in G);b=io.BytesIO();t.save(b);d=b.getvalue()
    return {"d":base64.b64encode(d).decode(),"m":{chr(c):[gi[g],round(h[g][0]*1000/u)] for c,g in cm.items()},"bb":[round(x*1000/u) for x in(t["head"].xMin,t["head"].yMin,t["head"].xMax,t["head"].yMax)],"as":round(hh.ascent*1000/u),"de":round(hh.descent*1000/u),"n":len(G)}
o={}
for k,f in(("R","Geist-Regular"),("M","Geist-Medium"),("B","Geist-Bold"),("S","Outfit-SemiBold"),("O","Outfit-Bold")):
    o[k]=satz(f,CH)
open("src/schrift.js","w").write("// Made by einbauen_schrift.py: Geist (R, M, B) and Outfit (S, O), subset\nconst FONT="+json.dumps(o,ensure_ascii=False)+";\n")
# ---- Japanese and Korean ----
def eigen(l):  # the characters of all translations of the wizard and of the names of the games
    R=pathlib.Path(__file__).resolve().parents[1];t="".join(p.read_text() for p in(R/"gemeinsam/texte"/l).glob("*.json"))+(R/"gemeinsam/namen/namen.js").read_text()
    return {c for c in t if ord(c)>0x2e7f}
def reihe(R,cod):
    o=""
    for r in R:
        for c in range(94):
            try:o+=bytes([0xa0+r,0xa1+c]).decode(cod)
            except UnicodeDecodeError:pass
    return o
# JIS level 1 with kana and signs, and characters of level 2 that are common in names; in Korean the 2350 syllables of KS X 1001
NAMEN="凛凜琳瑠璃彗昊晏晟晨暉曖榊檸檬毬洸湊滉澪煌燦玖珈琲瑶瓊皓眸禎絆綸翡茉莉菫蕾薔薇赳釉雫頌颯馨麒黎龍侑倖冴凪嵩嶺巌巽惇惺慧憬杷枇梓椋樺槙熙琥珀瑳祢稜笙紬絢綺萌葵蒼詢諄遙醍醐隼麿黛鼎齋齊邊邉髙﨑濱壽櫻澤廣國學會實圓靜眞槇"
ch={"ja":("JP",set(reihe([1,2,3,4,5],"euc_jp")+reihe(range(16,48),"euc_jp")+NAMEN)),"ko":("KR",set(reihe([1],"euc_kr")+reihe(range(16,41),"euc_kr")))}
for l,(n,c) in ch.items():
    if not pathlib.Path(f"{src}/{n}-400.ttf").exists():continue
    c="".join(sorted((c|eigen(l))-set(CH)))
    open(f"schrift-{l}.js","w").write(f"// Made by einbauen_schrift.py: Noto Sans {n} (SIL Open Font License, schrift/LIZENZ-NotoSans.txt), regular and bold, subset\n"+"".join(f"FONT.{k}={json.dumps(satz(f'{n}-{w}',c),ensure_ascii=False,separators=(',',':'))};\n" for k,w in(("J",400),("K",700))))
