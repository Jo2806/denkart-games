// ---- Texts (Jo, 2026-12-27): from gemeinsam/texte/, put in by einbauen.py. Do not change it here ----
// The German text is the key: $t("Rätsel bereit"), $t("Heute, {d}",{d:...}), $n(3,"{n} Tipp","{n} Tipps") for one and many. Guide: gemeinsam/texte.md
// "Mittel##Größe": the part after ## is never shown, it only tells two meanings of the same word apart.
// L holds the translations this page needs (empty here, einbauen.py fills it). TXT.loc is the language for dates and numbers
// NW holds "Was ist neu": {"":[languages],"German text":[one translation for each language]}. The start page reads it out of the text of a game (news() in index.html)
const TXT=(()=>{const L=/*SPRACHEN*/{}/*ENDE*/,NW=/*NEUES*/{}/*ENDE*/;let lang="de";const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  try{const l=localStorage.getItem("dk-lang");if(l&&own(L,l))lang=l}catch(e){}
  const D=L[lang]||{},loc=lang==="de"?"de-DE":lang,rule=new Intl.PluralRules(loc),get=k=>own(D,k)?D[k]:null,
    fill=(s,p)=>s.replace(/##.*$/s,"").replace(/\{(\w+)\}/g,(m,k)=>p&&own(p,k)?p[k]:m),
    t=(k,p)=>{const v=get(k);return fill(typeof v==="string"?v:k,p)},
    n=(c,one,many,p)=>{const v=get(many);return fill(v&&typeof v==="object"?v[rule.select(c)]||v.other:c===1?one:many,{n:c,...p})},
    no="script,style,svg,h1,.gs-wm,.cr,[data-nm],[lang]",one=s=>s.replace(/\s+/g," ").trim(),put=(s,c)=>{const v=get(one(s)+(c?"##"+c:""));return typeof v==="string"?fill(v):null},
    neu=s=>own(NW,s)&&NW[s][NW[""].indexOf(lang)]||s;
  // The texts written in the HTML of the page. data-t: the element is one text together with its markup, data-tc: the part after ##
  function page(){if(lang==="de")return;document.documentElement.lang=lang;
    // Lines break between words in Korean, in Japanese at phrases where the browser can do it
    if(lang==="ko"||lang==="ja"){const s=document.documentElement.style;s.wordBreak=lang==="ko"?"keep-all":"auto-phrase";s.overflowWrap="break-word";s.lineBreak="strict"}
    go(document.body)}
  // Also for HTML that a script puts in later, like the pictures in "Was ist neu"
  function go(e){if(lang==="de")return;
    for(const a of["aria-label","title","placeholder","alt","data-h"])if(e.hasAttribute(a)){const v=put(e.getAttribute(a));if(v!==null)e.setAttribute(a,v)}
    if(e.matches(no))return;const c=e.dataset.tc;
    if("t"in e.dataset){const v=put(e.innerHTML,c);if(v!==null)e.innerHTML=v;return}
    for(const x of[...e.childNodes])if(x.nodeType===1)go(x);else if(x.nodeType===3&&x.data.trim()){const v=put(x.data,c);if(v!==null)x.data=x.data.replace(/\S[^]*\S|\S/,()=>v)}}
  page();return{lang,loc,t,n,neu,go}})(),$t=TXT.t,$n=TXT.n;
// ---- End of the texts ----
