// Writes the PDF, without a library. sheets: [{w,h,parts:[{ops,x,y,rot}]}] in mm; the fonts are embedded
async function pdfAus(sheets,title,onStep){
  const K=72/25.4,f=n=>{const s=n.toFixed(2);return s.replace(/\.?0+$/,"")||"0"},enc=new TextEncoder(),bin=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
  const zip=async u=>{try{const s=new Blob([u]).stream().pipeThrough(new CompressionStream("deflate"));return[new Uint8Array(await new Response(s).arrayBuffer()),"/Filter/FlateDecode"]}catch(e){return[u,""]}};
  const objs=[],put=o=>objs.push(o),str=(d,extra="")=>async()=>{const[b,z]=await zip(d);return[bin("<<"+extra+z+"/Length "+b.length+">>stream\n"),b,bin("\nendstream")]};
  // 1 catalog, 2 pages, 3 info, 4.. fonts (5 objects each), then transparency
  const FK=["R","M","B","S","O"];
  // Japanese and Korean: only the characters that are used go into the file
  const nutz={};for(const S of sheets)for(const P of S.parts)for(const o of P.ops)if(o[0]==="t"&&(o[5]==="J"||o[5]==="K"))for(const c of o[3])(nutz[o[5]]||(nutz[o[5]]=new Set())).add(c);for(const k of["J","K"])if(nutz[k])FK.push(k);
  const GS=4+FK.length*5,hex=n=>n.toString(16).padStart(4,"0"),utf=t=>"<FEFF"+[...t].map(c=>hex(c.charCodeAt(0))).join("")+">";
  objs[0]="<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>";objs[2]="<</Title "+utf(title)+"/Creator(Logitopia)/Producer(Logitopia)>>";
  FK.forEach((k,i)=>{const F=FONT[k],b=4+i*5,m=nutz[k]?Object.fromEntries([...nutz[k]].filter(c=>F.m[c]).map(c=>[c,F.m[c]])):Object.fromEntries(Object.entries(F.m).filter(([c])=>c!=="\u00a0"&&c!=="\u202f")),W=Object.values(m).sort((a,b)=>a[0]-b[0]).map(m=>m[0]+"["+m[1]+"]").join(""),n="/LOGITO+"+{R:"Geist-Regular",M:"Geist-Medium",B:"Geist-Bold",S:"Outfit-SemiBold",O:"Outfit-Bold",J:"NotoSansCJK-Regular",K:"NotoSansCJK-Bold"}[k];
    objs[b-1]=(`<</Type/Font/Subtype/Type0/BaseFont${n}/Encoding/Identity-H/DescendantFonts[${b+1} 0 R]/ToUnicode ${b+4} 0 R>>`);
    objs[b]=`<</Type/Font/Subtype/CIDFontType2/BaseFont${n}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${b+2} 0 R/DW ${nutz[k]?1000:600}/W[${W}]/CIDToGIDMap/Identity>>`;
    objs[b+1]=`<</Type/FontDescriptor/FontName${n}/Flags 4/FontBBox[${F.bb.join(" ")}]/ItalicAngle 0/Ascent ${F.as}/Descent ${F.de}/CapHeight 710/StemV ${"BSOK".includes(k)?140:80}/FontFile2 ${b+3} 0 R>>`;
    let raw=Uint8Array.from(atob(F.d),c=>c.charCodeAt(0));if(nutz[k])raw=nurZeichen(raw,Object.values(m).map(q=>q[0]));objs[b+2]=str(raw,"/Length1 "+raw.length);
    const M=Object.entries(m).map(([c,m])=>`<${hex(m[0])}><${hex(c.charCodeAt(0))}>`);let cm="/CIDInit/ProcSet findresource begin 12 dict begin begincmap/CMapName/L def/CMapType 2 def 1 begincodespacerange<0000><FFFF>endcodespacerange\n";
    for(let q=0;q<M.length;q+=90)cm+=Math.min(90,M.length-q)+" beginbfchar\n"+M.slice(q,q+90).join("\n")+"\nendbfchar\n";objs[b+3]=str(bin(cm+"endcmap CMapName currentdict/CMap defineresource pop end end"))});
  const AL=[.06,.1,.15,.2,.3,.4,.5,.6,.7,.8,.9];objs[GS-1]="<<"+AL.map((a,i)=>`/A${i}<</ca ${a}/CA ${a}>>`).join("")+"/A99<</ca 1/CA 1>>>>";
  const kids=[],RES="<</Font<<"+FK.map((k,i)=>`/${k} ${4+i*5} 0 R`).join("")+`>>/ExtGState ${GS} 0 R>>`;
  const col=(c,s)=>{const n=parseInt(c.slice(1),16),r=[n>>16,n>>8&255,n&255].map(v=>f(v/255)==="0"?"0":(v/255).toFixed(3));return r[0]===r[1]&&r[1]===r[2]?r[0]+(s?" G":" g"):r.join(" ")+(s?" RG":" rg")};
  let i=0;for(const S of sheets){const out=[];
    const X=v=>f(v*K),part=P=>{const H=P.h,Y=v=>f((H-v)*K);let sc="",fc="",lw="",da="",cap="";const st=(c,w,d,cp)=>{const a=col(c,1),b=f(w*K)+" w",e=(d?"["+d.map(v=>f(v*K)).join(" ")+"]":"[]")+"0 d",g=(cp?1:0)+" J";if(a!==sc)out.push(sc=a);if(b!==lw)out.push(lw=b);if(e!==da)out.push(da=e);if(g!==cap)out.push(cap=g)},fi=c=>{const a=col(c);if(a!==fc)out.push(fc=a)};
        const end=(o,F,s,w,d,a,cp)=>{if(a!=null){let b=0;AL.forEach((v,i)=>{if(Math.abs(v-a)<Math.abs(AL[b]-a))b=i});out.push(`/A${b} gs`)}if(F)fi(F);if(s)st(s,w,d,cp);out.push(o+(F&&s?" B":F?" f":s?" S":" n"));if(a!=null)out.push("/A99 gs")};
        const circ=(x,y,r)=>{const q=r*.5523;return`${X(x+r)} ${Y(y)} m ${X(x+r)} ${Y(y+q)} ${X(x+q)} ${Y(y+r)} ${X(x)} ${Y(y+r)} c ${X(x-q)} ${Y(y+r)} ${X(x-r)} ${Y(y+q)} ${X(x-r)} ${Y(y)} c ${X(x-r)} ${Y(y-q)} ${X(x-q)} ${Y(y-r)} ${X(x)} ${Y(y-r)} c ${X(x+q)} ${Y(y-r)} ${X(x+r)} ${Y(y-q)} ${X(x+r)} ${Y(y)} c h`};
        out.push("1 j");
        for(const o of P.ops)switch(o[0]){
          case"l":end(`${X(o[1])} ${Y(o[2])} m ${X(o[3])} ${Y(o[4])} l`,0,o[6],o[5],o[7],null,!o[7]);break;
          case"r":{const[,x,y,w,h]=o,r=Math.min(o[8],w/2,h/2);let p;if(r){const q=r*.4477;p=`${X(x+r)} ${Y(y)} m ${X(x+w-r)} ${Y(y)} l ${X(x+w-q)} ${Y(y)} ${X(x+w)} ${Y(y+q)} ${X(x+w)} ${Y(y+r)} c ${X(x+w)} ${Y(y+h-r)} l ${X(x+w)} ${Y(y+h-q)} ${X(x+w-q)} ${Y(y+h)} ${X(x+w-r)} ${Y(y+h)} c ${X(x+r)} ${Y(y+h)} l ${X(x+q)} ${Y(y+h)} ${X(x)} ${Y(y+h-q)} ${X(x)} ${Y(y+h-r)} c ${X(x)} ${Y(y+r)} l ${X(x)} ${Y(y+q)} ${X(x+q)} ${Y(y)} ${X(x+r)} ${Y(y)} c h`}else p=`${X(x)} ${Y(y+h)} ${X(w)} ${X(h)} re`;end(p,o[5],o[6],o[7],o[9],o[10]);break}
          case"c":end(circ(o[1],o[2],o[3]),o[4],o[5],o[6],o[7],o[8]);break;
          case"p":end(o[1].map((q,i)=>X(q[0])+" "+Y(q[1])+(i?" l":" m")).join(" ")+(o[5]?"":" h"),o[2],o[3],o[4],0,o[6],o[7]);break;
          case"t":{fi(o[6]);const m=FONT[o[5]].m,h=[...o[3]].map(c=>hex((m[c]||m["?"])[0])).join("");out.push(`BT /${o[5]} ${f(o[4]*K)} Tf ${o[7]?f(o[7]*K)+" Tc ":""}${X(o[1])} ${Y(o[2])} Td <${h}> Tj${o[7]?" 0 Tc":""} ET`);break}
          case"(":out.push("q",`${X(o[1])} ${Y(o[2]+o[4])} ${X(o[3])} ${X(o[4])} re W n`);break;
          case"[":{const[,a,b,c,d,e,g]=o,n=v=>v.toFixed(5);out.push("q",`${n(a)} ${n(-b)} ${n(-c)} ${n(d)} ${f((c*H+e)*K)} ${f((H-d*H-g)*K)} cm`);break}
          case"]":case")":out.push("Q");sc=fc=lw=da=cap=""}};
    // y of a part: from the top of the sheet
    for(const P of S.parts){out.push("q",`${P.rot?-1:1} 0 0 ${P.rot?-1:1} ${f((P.x+(P.rot?P.w:0))*K)} ${f((S.h-P.y-(P.rot?0:P.h))*K)} cm`);part(P);out.push("Q")}
    const n=objs.length+1;kids.push(n+1+" 0 R");put(str(bin(out.join("\n"))));put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(S.w*K)} ${f(S.h*K)}]/Resources ${RES}/Contents ${n} 0 R>>`);
    if(onStep&&!(i++%4)){onStep(i/sheets.length);await new Promise(r=>setTimeout(r))}}
  objs[1]=`<</Type/Pages/Kids[${kids.join(" ")}]/Count ${kids.length}>>`;
  const parts=[bin("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")],off=[];let len=parts[0].length;const add=u=>{parts.push(u);len+=u.length};
  for(let k=0;k<objs.length;k++){off[k]=len;add(bin(k+1+" 0 obj\n"));const o=objs[k];if(typeof o==="function")for(const u of await o())add(u);else add(bin(o));add(bin("\nendobj\n"))}
  const at=len;add(bin("xref\n0 "+(objs.length+1)+"\n0000000000 65535 f \n"+off.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+`trailer<</Size ${objs.length+1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${at}\n%%EOF`));
  return new Blob(parts,{type:"application/pdf"})}
// The same TrueType font with the outlines of the glyphs L only. The numbers of the glyphs stay, so widths and codes stay right
function nurZeichen(u,L){const v=new DataView(u.buffer,u.byteOffset,u.length),T={},n=v.getUint16(4);for(let i=0;i<n;i++){const o=12+16*i;T[String.fromCharCode(...u.subarray(o,o+4))]=u.subarray(v.getUint32(o+8),v.getUint32(o+8)+v.getUint32(o+12))}
  const dv=a=>new DataView(a.buffer,a.byteOffset,a.length),head=T.head.slice(),lang=dv(head).getInt16(50),lo=dv(T.loca),at=i=>lang?lo.getUint32(4*i):2*lo.getUint16(2*i),N=dv(T.maxp).getUint16(4),S=new Set([0,...L]),loca=new Uint8Array(4*(N+1)),lw=dv(loca),P=[];let z=0;
  for(let i=0;i<N;i++){lw.setUint32(4*i,z);if(S.has(i)){const g=T.glyf.subarray(at(i),at(i+1));P.push([z,g]);z+=g.length+3&~3}}lw.setUint32(4*N,z);const glyf=new Uint8Array(z);for(const[o,g]of P)glyf.set(g,o);dv(head).setInt16(50,1);dv(head).setUint32(8,0);
  const O=[["glyf",glyf],["head",head],["hhea",T.hhea],["hmtx",T.hmtx],["loca",loca],["maxp",T.maxp]],k=O.length;let e=12+16*k;const out=new Uint8Array(e+O.reduce((a,[,b])=>a+(b.length+3&~3),0)),w=dv(out);w.setUint32(0,65536);w.setUint16(4,k);w.setUint16(6,64);w.setUint16(8,2);w.setUint16(10,16*k-64);
  O.forEach(([t,b],i)=>{const o=12+16*i;for(let j=0;j<4;j++)out[o+j]=t.charCodeAt(j);out.set(b,e);let s=0;for(let j=e;j<e+b.length;j+=4)s=s+w.getUint32(j)>>>0;w.setUint32(o+4,s);w.setUint32(o+8,e);w.setUint32(o+12,b.length);e+=b.length+3&~3});return out}
