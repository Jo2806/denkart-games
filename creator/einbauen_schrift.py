"""Subset of Geist and Outfit (SIL Open Font License, schrift/LIZENZ.txt and LIZENZ-Outfit.txt) for the pages of the book and for the PDF.
Needs the ttf files of the npm package geist: python3 einbauen_schrift.py <folder with Geist-Regular.ttf>
and of Outfit-SemiBold.ttf and Outfit-Bold.ttf (static files from Google Fonts), put into the same folder."""
import sys,base64,json,io
from fontTools import subset
from fontTools.ttLib import TTFont
src=sys.argv[1];CH=''.join(map(chr,range(32,127)))+'ÄÖÜäöüßÉÈÊÀÂÇÑÓÍÚéèêàâçñóíúáôîûëïœ¿¡„“”‚‘’–—…·•×÷−½°«»?&©→←✓'
o={}
for k,f in(("R","Geist-Regular"),("M","Geist-Medium"),("B","Geist-Bold"),("S","Outfit-SemiBold"),("O","Outfit-Bold")):
    s=subset.Subsetter(subset.Options(layout_features=[],hinting=False,desubroutinize=True,glyph_names=False,notdef_outline=True))
    t=TTFont(f"{src}/{f}.ttf");s.populate(text=CH);s.subset(t);b=io.BytesIO();t.save(b)
    t=TTFont(io.BytesIO(b.getvalue()));cm=t.getBestCmap();G=t.getGlyphOrder();u=t["head"].unitsPerEm;h=t["hmtx"];hh=t["hhea"]
    o[k]={"d":base64.b64encode(b.getvalue()).decode(),"m":{chr(c):[G.index(g),round(h[g][0]*1000/u)] for c,g in cm.items()},"bb":[round(x*1000/u) for x in(t["head"].xMin,t["head"].yMin,t["head"].xMax,t["head"].yMax)],"as":round(hh.ascent*1000/u),"de":round(hh.descent*1000/u),"n":len(G)}
    print(f,len(b.getvalue()),"missing",[c for c in CH if ord(c) not in cm],"cap",t["OS/2"].sCapHeight/u)
open("src/schrift.js","w").write("// Made by einbauen_schrift.py: Geist (R, M, B) and Outfit (S, O), subset\nconst FONT="+json.dumps(o,ensure_ascii=False)+";\n")
