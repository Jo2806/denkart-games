"""Takes the puzzle generators out of the games, so that the Creator always uses the same ones as the app.
Writes src/motoren.js. Every game becomes one function in M: M.sudoku() returns its generator (built on first use).
With names (einbauen_motoren.py keiro) only these games are taken over again, all others stay as they are."""
import re,os,json,subprocess,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def page(g): return open(f"{R}/{g}/{g}.html",encoding="utf8").read()
def core(g):  # the script that holds the solver and generator is the first one after the themes
    b=[m.group(1) for m in re.finditer(r"<script[^>]*>(.*?)</script>",page(g),re.S)]
    i=next(i for i,x in enumerate(b) if "from gemeinsam/farbwelt/" in x)
    c=[x for x in b[i+1:] if x.strip()][0]
    assert "from gemeinsam/texte/" not in c,g
    return re.sub(r"\nif\s*\(typeof module.*$","",c,flags=re.M).strip()
def cut(s,a,b,end=False):
    i=s.index(a);j=s.index(b,i+len(a));return s[i:j+(len(b) if end else 0)]
TXT="const $t=(s,o)=>{s=s.replace(/##.*$/,'');for(const k in o||{})s=s.split('{'+k+'}').join(o[k]);return s};"
def meta(g):  # names, short lines, rules and groups of the variants
    s=page(g);m=re.search(r"^const MD=\{.*?^const GRP=\[.*?(?:,MDK|;)",s,re.S|re.M)
    js=re.sub(r",MDK$",";",m.group(0));js=re.sub(r"^const S3=.*$","",js,flags=re.M)
    x=re.search(r"^const MDR=(\{.*?\});?$",s,re.M)
    return "const S3=['klein','mittel','gross'],hexN=s=>3*s*(s-1)+1,WX=x=>x;"+js+f";const X={x.group(1) if x else '{}'};"
ONLY=sys.argv[1:]
NAMES={"sudoku":"SudokuCore","kakuro":"KakuroCore","kazu":None,"skyline":None,"michi":"MI","kakurasu":"GW","slitherlink":"RW","senro":"SR","akari":"AK","tentai":"TN","kagami":"KG","denki":"SK","to":"TO","keiro":"KE","suiso":"WS","takuzu":"BN","bitto":"BM","fusen":"FU","naname":"SL","boheki":"VS","damu":"DA","jishaku":"MG"}
out=[]
for g,n in NAMES.items():
    if ONLY and g not in ONLY:continue
    c=core(g)
    if not n: n=re.search(r"(?:var|const) (\w+)=\(?(?:function|\()",c).group(1)
    out.append(f"{g}:()=>{{{c}\nreturn {n}}}")
if ONLY:
    assert set(ONLY)<=set(NAMES),"only for "+", ".join(NAMES)
    f=f"{R}/creator/src/motoren.js";s=open(f,encoding="utf8").read()
    for g,x in zip([g for g in NAMES if g in ONLY],out):
        a=s.find(f"\n{g}:()=>{{")
        if a<0: s=s.replace("\nbruecken:()=>{",f"\n{x},\nbruecken:()=>{{",1)
        else:
            b=re.search(r",\n[a-z]+:\(\)=>\{",s[a+1:]);s=s[:a+1]+x+s[a+1+b.start():]
    open(f,"w",encoding="utf8").write(s)
    f=f"{R}/creator/src/varianten.json";V=json.load(open(f,encoding="utf8"))
    js=TXT+"const o={};\n"+"".join(f"o.{g}=(()=>{{{meta(g)}const v={{}};for(const k in MD)v[k]={{n:MD[k].n,d:MD[k].d||'',r:MD[k].r||X[k]||'',sz:MD[k].sz}};return{{v,g:GRP}}}})();\n" for g in ONLY)+"console.log(JSON.stringify(o))"
    V.update(json.loads(subprocess.run(["node","-e",js],check=True,capture_output=True,text=True).stdout))
    open(f,"w",encoding="utf8").write(json.dumps(V,ensure_ascii=False,indent=1));sys.exit()
# Brücken: classic core and the variants
b=page("bruecken")
c=core("bruecken")
c=c.replace("typeof self !== 'undefined' ? self : this","ROOT").replace("typeof module !== 'undefined' && module.exports","false")
src=open(f"{R}/bruecken/src/varianten.js",encoding="utf8").read()
src=re.sub(r"\nif\(typeof module.*$","",src,flags=re.S)
out.append("bruecken:()=>{const ROOT={};"+TXT+"\n"+c+"\nconst HashiCore=ROOT.HashiCore;\n"+src+"\nreturn{HashiCore,generateV,buildV,svOf}}")
# Schiffe: the engine stands in the page itself
s=page("schiffe")
eng="const rnd=n=>Math.floor(Math.random()*n);let WRAPX=false,Z=10;const GV={Leicht:.3,Mittel:.15,Schwer:0};\n"+cut(s,"function shape(i,f,z)","\nfunction ctFit") 
out.append("schiffe:()=>{"+eng+"\nreturn{makePuzzle}}")
# Nonogramm: solver, motifs and the choice of recognisable pictures
h=page("hanjie")
bank=open(f"{R}/hanjie/motive-1.js",encoding="utf8").read()
gen="const NG=(()=>{"+core("hanjie").split("const NG=(()=>{",1)[1]
gen+="\nconst $t=s=>s,LVK=['leicht','mittel','schwer'],SZ={klein:{w:7,s:3},mittel:{w:10,s:4},gross:{w:15,s:5},mega:{w:20,s:6}},hexN=s=>3*s*(s-1)+1;\n"
gen+=re.search(r"^const AUSWAHL=.*$",h,re.M).group(0)+"\n"
gen+=re.search(r"^const HEX=\{\}.*$",h,re.M).group(0)+"\n"
gen+='const PAL=["sand","rot","gruen","blau","lila","rosa","orange","braun","hell","grau"];\n'
gen+=re.search(r"^const A64=.*$",h,re.M).group(0)+"\n"+cut(h,"const levZ=","\n// pictures shown lately")+"\n"+cut(h,"function pick(L,r,avoid)","\n// ---- Tagesrätsel")
out.append("hanjie:()=>{"+bank+"\n"+gen+"\nreturn{generate,NG,NAMES:typeof NAMES==='undefined'?[]:NAMES}}")
G=list(NAMES)+["bruecken","schiffe","hanjie"]
open(f"{R}/creator/src/motoren.js","w",encoding="utf8").write("// Made by einbauen_motoren.py from the games. Do not change it here.\nconst M={\n"+",\n".join(out)+"};\n")
# names and rules of the variants as data
js=TXT+"const O={};\n"
for g in G: js+=f"try{{O.{g}=(()=>{{{meta(g)}return{{MD,GRP,X}}}})()}}catch(e){{console.error('{g}',e.message)}}\n"
js+="const o={};for(const g in O){o[g]={v:{},g:O[g].GRP};for(const k in O[g].MD){const m=O[g].MD[k];o[g].v[k]={n:m.n,d:m.d||'',r:m.r||O[g].X[k]||'',sz:m.sz}}}\nrequire('fs').writeFileSync(process.argv[2],JSON.stringify(o,null,1))"
open("/tmp/meta.js","w").write(js)
subprocess.run(["node","/tmp/meta.js",f"{R}/creator/src/varianten.json"],check=True)
print(os.path.getsize(f"{R}/creator/src/motoren.js"))
