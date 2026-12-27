# Backup into a file ("Spielstände sichern")

Was on the start page for one day (2026-12-27, PR 114) for the move to a new home screen icon. Taken out again and kept here (Jo, 2026-12-27), for example for a later move into the store app.

It puts the whole `localStorage` into a `.txt` file and takes it in again: lists are joined, the rest of a game comes from the side that has played it more. Before using it again, check that the order of the lists still matches `hsAdd()` in the games, and put the texts into `$t()` with all translations.

To put it back, insert these four parts into `index.html`:

## Style, after `#ordr{...}`

```css
/* Umzug (vorübergehend) */#s-umb .rw em{color:var(--tx);font-weight:600}#s-umb .umk{display:block;width:100%;min-height:52px;margin-top:14px;border:var(--bw) solid var(--gold);border-radius:16px;background:var(--main);color:var(--mt);font-size:17px;font-weight:700}#s-umb .um2{margin-top:10px;background:none;color:var(--gold)}/* /Umzug */
```

## Row in the settings, before `<button class="rw" id="orb"`

```html
<!-- Umzug (vorübergehend) --><button class="rw" id="umb" aria-haspopup="true" lang="de"><span>Spielstände sichern</span><svg class="ch" viewBox="0 0 9 15" width="9" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5l6 6-6 6"/></svg></button><!-- /Umzug -->
```

## Small page, before `<div class="sub" id="s-orb"`

```html
<!-- Umzug (vorübergehend) --><div class="sub" id="s-umb" lang="de" hidden>
<div id="um1"><p class="n" style="margin:0 0 12px">Alles aus diesem Symbol kommt in eine Datei: Bestenlisten, Statistiken, Einstellungen und angefangene Rätsel.</p>
<div class="gl"><div class="rw"><span>Gezählte Rätsel</span><em id="uma0"></em></div><div class="rw"><span>Einträge in Bestenlisten</span><em id="uma1"></em></div><div class="rw"><span>Bestenlisten</span><em id="uma2"></em></div><div class="rw"><span>Spiele mit Statistik</span><em id="uma3"></em></div><div class="rw"><span>Angefangene Rätsel</span><em id="uma4"></em></div></div>
<button class="umk" id="ums">Jetzt sichern</button><button class="umk um2" id="umr">Sicherung zurückholen</button>
<p class="n" id="umx" role="alert" style="margin:12px 0 0" hidden>Das ist keine Sicherung von Logitopia. Es wurde nichts geändert.</p><p class="n" id="umf" role="alert" style="margin:12px 0 0" hidden>Das hat nicht geklappt. Auf diesem Gerät ist alles wie vorher.</p></div>
<div id="um2" hidden><p class="n" style="margin:0 0 12px"><b style="color:var(--tx)">Alles angekommen.</b> Das steht jetzt in diesem Symbol. Vergleiche die Zahlen mit dem alten Symbol:</p>
<div class="gl"><div class="rw"><span>Gezählte Rätsel</span><em id="umn0"></em></div><div class="rw"><span>Einträge in Bestenlisten</span><em id="umn1"></em></div><div class="rw"><span>Bestenlisten</span><em id="umn2"></em></div><div class="rw"><span>Spiele mit Statistik</span><em id="umn3"></em></div><div class="rw"><span>Angefangene Rätsel</span><em id="umn4"></em></div></div><button class="umk" id="umo">Fertig</button></div>
<input type="file" id="umi" accept=".txt,text/plain" aria-label="Sicherung auswählen" hidden></div><!-- /Umzug -->
```

## Script, at the very end of the main script, inside its last `}`

```js
// ---- Umzug (vorübergehend, Jo 2026-12-27): everything this home screen icon has stored goes into a file and comes back in another icon.
// To take it out again remove the four parts marked "Umzug". The lists of both sides are joined, their keys and format stay as they are.
{const SKIP=/^dk-(xid|inst)$/,LIST=/^[a-z]{2}-hs-/,CAP=20,
  arr=x=>{try{const a=JSON.parse(x);return Array.isArray(a)?a:null}catch(e){return null}},obj=x=>{try{const o=JSON.parse(x);return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}},
  all=()=>{const d={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!SKIP.test(k))d[k]=localStorage.getItem(k)}return d},
  played=x=>{const o=obj(x);let n=0;if(o)for(const m of[o.a,o.o])for(const q in m||{})n+=m[q].n||0;return n},
  // Puzzles counted, entries, lists, games with statistics, puzzles begun
  sum=d=>{const s=[0,0,0,0,0],li=a=>{if(a&&a.length){s[1]+=a.length;s[2]++}};for(const k in d){
    if(LIST.test(k))li(arr(d[k]));else if(k==='wq-hs')Object.values(obj(d[k])||{}).forEach(a=>li(Array.isArray(a)?a:null));
    else if(/^[a-z]{2}-stat$/.test(k)){const n=played(d[k]);s[0]+=n;if(n)s[3]++}else if((/^[a-z]{2}-game$/.test(k)||k==='wq-st')&&obj(d[k]))s[4]++}return s},
  show=(p,s)=>s.forEach((n,i)=>$(p+i).textContent=n.toLocaleString(TXT.loc)),
  // Same order as hsAdd() in the games; Wordle has its own
  byT=(a,b)=>a.t-b.t,byW=k=>/^zeit:/.test(k)?(a,b)=>b.n-a.n||a.r-b.r:/^(rueck|letzte):/.test(k)?byT:(a,b)=>a.r-b.r||a.t-b.t,
  byK=k=>k.startsWith('zl-hs-')?(a,b)=>a.x!==undefined?b.x-a.x||a.k-b.k:a.t-b.t:k.startsWith('sv-hs-duel')?(a,b)=>a.s-b.s||a.t-b.t:byT,
  join=(a,b,f)=>{const h=new Set();return[...a,...b].filter(e=>{const q=JSON.stringify(e);return!h.has(q)&&h.add(q)}).sort(f).slice(0,CAP)},
  // Hanjie keeps its old 5x5 puzzles as a list of their own behind the others
  joinK=(k,a,b)=>{if(!k.startsWith('hj-hs-'))return join(a,b,byK(k));const o=e=>e.w===5&&e.h===5,n=e=>!o(e);return[...join(a.filter(n),b.filter(n),byT),...join(a.filter(o),b.filter(o),byT)]},
  merge=(L,F)=>{const O={...L};for(const k in F){const p=k.slice(0,3),v=F[k];if(SKIP.test(k)||typeof v!=='string')continue;
    if(!(k in L))O[k]=v;
    else if(LIST.test(k)&&arr(L[k])&&arr(v)){const l=arr(L[k]);O[k]=l.length?JSON.stringify(joinK(k,arr(v),l)):v}
    else if(k==='wq-hs'&&obj(L[k])&&obj(v)){const l=obj(L[k]),f=obj(v),o={...l};for(const q in f)o[q]=Array.isArray(l[q])&&l[q].length?join(f[q],l[q],byW(q)):f[q];O[k]=JSON.stringify(o)}
    // The rest of a game comes from the side that has played it more, so nothing counts twice
    else if(p==='dk-'||!played(L[p+'stat'])||played(L[p+'stat'])<played(F[p+'stat']))O[k]=v}return O},
  err=i=>{$('umx').hidden=i!=='umx';$('umf').hidden=i!=='umf'};
$('umb').onclick=()=>{err();show('uma',sum(all()));$('um1').hidden=false;$('um2').hidden=true;sub('umb');$('prh').textContent=$('umb').textContent};
$('ums').onclick=async()=>{err();const t=new Date(),n='logitopia-'+[t.getFullYear(),t.getMonth()+1,t.getDate()].map(x=>String(x).padStart(2,'0')).join('-')+'.txt',
  f=new File([JSON.stringify({logitopia:1,at:t.toISOString(),d:all()})],n,{type:'text/plain'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
$('umr').onclick=()=>{err();$('umi').value='';$('umi').click()};
$('umi').onchange=async()=>{const f=$('umi').files[0];if(!f)return;let x=null;try{x=obj(await f.text())}catch(e){}
  if(!x||(x.logitopia!==1&&x.logicosmos!==1/* files from 2026-12-27 */)||!x.d||typeof x.d!=='object'){err('umx');return}
  const L=all();try{const O=merge(L,x.d);for(const k in O)if(O[k]!==L[k])localStorage.setItem(k,O[k]);
    for(const k in O)if(localStorage.getItem(k)!==O[k])throw 0;
    show('umn',sum(all()));$('um1').hidden=true;$('um2').hidden=false;$('sbk').hidden=true}
  catch(e){for(const k in x.d)if(!(k in L)&&!SKIP.test(k))localStorage.removeItem(k);for(const k in L)ls.set(k,L[k]);err('umf')}};
// Theme, language and the other settings are read when the page starts
$('umo').onclick=()=>location.reload();
$('prefs').addEventListener('click',e=>{if(!$('um2').hidden&&!$('s-umb').hidden&&(e.target===$('prefs')||e.target.closest('.back')))location.reload()});
}
// ---- /Umzug
```
