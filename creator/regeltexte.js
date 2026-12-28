// Writes src/regeltexte.json: the German texts of the variants that regeln.js puts together for paper, in colour and in grey. Run by bauen.py
const fs=require("fs"),S=__dirname+"/src/",r=n=>fs.readFileSync(S+n,"utf8"),K=new Set();
new Function("K",`const TXT={lang:"de",t:s=>{K.add(s);return s}},$t=s=>s,$n=(n,a,b)=>b,DKN={n:g=>g},FONT={},M={},VARL={},VAR=${r("varianten.json")};${r("spiele.js")}\n${r("regeln.js")}
for(const g in VARI)for(const v in VARI[g].v)for(const b of[true,false]){BUNT=b;VARI[g].v[v].d;VARI[g].v[v].r}`)(K);
const L=[...K].filter(Boolean);if(L.some(t=>/["|]/.test(t)))throw Error("| or straight quotes in a rule");fs.writeFileSync(S+"regeltexte.json",JSON.stringify({texte:L.join("|")})+"\n");
