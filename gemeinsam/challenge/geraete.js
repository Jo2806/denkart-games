// ---- "Meine Geräte" (Jo's wish, 2026-12-30): one person on several devices without an account. From gemeinsam/challenge/geraete.js; how it works: challenge.md, "Connected devices" ----
  // gv-d: {i: this device, gid, tok: its group on the server, h: mark of the data sent last, H: {device: mark of the data known}, dv: [{i, n, t}] all devices, ok: last sync, z: lists that had entries}; without gid: not connected, i stays
  // gv-m: {device: {n: number, c: counters}} of the others, already added to the counters of this device. gv-n: {n, h} number of the own counters. gv-x: {list: when it was deleted}. gv-t: {key: [value, when changed]}
  // Counting twice is not possible: own counters = what is stored here minus gv-m, and everybody passes on the counters of each device by itself
  const GV=(()=>{const P3=Object.values(SXP),num=v=>+v||0,PL=["n","p","k","s","w","v","y"],js=JSON.stringify,has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),hi=(a,b)=>js(a)>=js(b)?a:b,
    // Mark of a text (cyrb53)
    mark=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0,c;i<s.length;i++){c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)},
    // What a key of a game holds: st statistics, n counter, du duels won and lost, b best time, l high scores, L all high scores of Wordle and Kalkule, d daily puzzles, D word of the day, R its series
    kind=k=>{if(!P3.includes(k.slice(0,3)))return"";const r=k.slice(3),w=/^(wq|sh)-/.test(k);if(r==="stat")return"st";if(/^n-/.test(r))return"n";if(/^duel3?-/.test(r))return"du";if(/^b-/.test(r))return"b";if(/^hs-/.test(r)&&k!=="sv-hs-m")return"l";if(r==="daily")return"d";if(w&&r==="hs")return"L";if(w&&/^day(-..)?$/.test(r))return"D";if(w&&/^ser(-..)?$/.test(r))return"R";return""},
    keys=()=>{const a=[];for(let i=0;i<localStorage.length;i++)a.push(localStorage.key(i));return a.sort()},
    wk0=()=>{const d=new Date;return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5+3)/7)-60},
    // ---- Counters: s = 1 adds, s = -1 takes away. Shortest, longest and best are not added, so nothing is taken away there
    rec=(a,b,s)=>{const o=Object.assign({},a);for(const f of PL)if(a[f]||b[f])o[f]=Math.max(0,num(a[f])+s*num(b[f]));if(s>0){if(a.l||b.l)o.l=Math.min(a.l||1/0,b.l||1/0);for(const f of["h","x"])if(a[f]||b[f])o[f]=Math.max(a[f]||0,b[f]||0)}
      if(a.r||b.r){o.r={};for(const q of new Set([...Object.keys(a.r||{}),...Object.keys(b.r||{})])){const v=num((a.r||{})[q])+s*num((b.r||{})[q]);if(v>0)o.r[q]=v}}return o},
    map2=(a,b,f)=>{const o={};for(const q of[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].sort()){const v=f((a||{})[q],(b||{})[q],q);if(v!==undefined)o[q]=v}return o},
    recs=(a,b,s)=>map2(a,b,(x,y)=>{const r=rec(x||{n:0,p:0,k:0,s:0},y||{},s);return r.n>0?r:undefined}),nums=(a,b,s)=>map2(a,b,(x,y)=>{const v=num(x)+s*num(y);return v>0?v:undefined}),
    cnt=(a,b,s)=>map2(a,b,(x,y,k)=>{const t=kind(k);if(t==="n")return num(x)+s*num(y)||undefined;if(t==="du")return nums(x,y,s);x=x||{};y=y||{};return{a:recs(x.a,y.a,s),o:recs(x.o,y.o,s),w:nums(x.w,y.w,s),ow:nums(x.ow,y.ow,s)}}),
    others=M=>Object.values(M).reduce((s,e)=>cnt(s,e.c,1),{}),
    local=()=>{const c={};for(const k of keys()){const t=kind(k);if(t==="n")c[k]=num(ls.get(k));else if(t==="du"){const o=obj(k);c[k]={w:num(o.w),l:num(o.l)}}else if(t==="st"){const o=obj(k);if(o.a)c[k]={a:o.a,o:o.o||{},w:o.w||{},ow:o.ow||{}}}}return c},
    own=()=>cnt(local(),others(obj("gv-m")),-1),
    // <only the start page>
    // ---- Lists: joined, sorted like hsAdd() in the games, 20 places
    byT=(a,b)=>a.t-b.t,byK=k=>/^zl-/.test(k)?(a,b)=>a.x!==undefined?b.x-a.x||a.k-b.k:a.t-b.t:/^sv-hs-duel/.test(k)?(a,b)=>a.s-b.s||a.t-b.t:byT,byW=q=>/^zeit:/.test(q)?(a,b)=>b.n-a.n||a.r-b.r:/^(rueck|letzte):/.test(q)?byT:(a,b)=>a.r-b.r||a.t-b.t,
    uni=(a,b,f)=>{const h=new Set;return[...a||[],...b||[]].filter(e=>{const q=js(e);return e&&!h.has(q)&&h.add(q)}).sort((x,y)=>f(x,y)||num(x.d)-num(y.d)||(js(x)<js(y)?-1:1)).slice(0,20)},
    // Hanjie keeps its old 5x5 puzzles as a list of their own behind the others
    join=(k,a,b)=>{if(!k.startsWith("hj-"))return uni(a,b,byK(k));const o=e=>e.w===5&&e.h===5,c=(f,g)=>uni((a||[]).filter(f),(b||[]).filter(f),byT);return[...c(e=>!o(e)),...c(o)]},
    // Days solved; the series counts back from the last day, a longer one that a device still knows stays
    days=(a,b)=>{if(!a||!b)return a||b;const d=map2(a.d,b.d,(x,y)=>x&&y?hi(x,y):x||y),K=Object.keys(d).sort(),last=K[K.length-1]||"";let n=0;for(let t=last;t&&d[t];n++){const p=new Date(t+"T12:00:00");p.setDate(p.getDate()-1);t=p.getFullYear()+"-"+String(p.getMonth()+1).padStart(2,"0")+"-"+String(p.getDate()).padStart(2,"0")}
      for(const o of[a,b])if(o.last===last)n=Math.max(n,num(o.streak));return Object.assign({},hi(a,b),{d,last,streak:n})},
    // </only the start page>
    // ---- Challenges and friends
    idx=e=>Object.assign({c:e.c,k:e.k,me:e.me,s:e.s},e.h?{h:e.h}:{},e.x?{x:1}:{},e.z?{z:1}:{},e.d?{d:1}:{},e.g||e.G?{G:1}:{}),
    // <only the start page>
    chl=(a,b)=>{const m=new Map(a.map(e=>[e.c,e]));for(const f of b||[]){if(!f||!f.c||!f.s)continue;const e=m.get(f.c);if(!e){m.set(f.c,f);continue}if(e.k!==f.k){if(f.k&&(!e.k||f.me<e.me))m.set(f.c,f);continue}
        const n=Object.assign({},e),w=num(f.s.now)>num(e.s.now)?f:e;n.s=w.s;if(w.x)n.x=1;else delete n.x;if(f.z)n.z=1;if(f.d&&!open(n))n.d=1;if(f.G&&!e.g)n.G=1;if(f.h)n.h=f.h;m.set(f.c,n)}return[...m.values()].sort((p,q)=>p.s.start-q.s.start).slice(-60)},
    // What was changed later counts, by equal times the same choice on every device
    late=(x,y,t,f)=>num(x[t])!==num(y[t])?num(x[t])>num(y[t])?x:y:js(f.map(k=>x[k]))>=js(f.map(k=>y[k]))?x:y,
    frd=(a,b)=>map2(a,b,(x,y)=>{if(!x||!y)return x||y;const u=late(x,y,"u",["a","b","r"]),w=late(x,y,"t",["n","v"]),o={n:w.n,t:num(w.t)};if(w.v!==undefined)o.v=w.v;for(const k of["a","b","r","u"])if(u[k])o[k]=u[k];return o}),
    evm=(a,b)=>map2(a,b,(x,y)=>{if(!x||!y)return x||y;const o=Object.assign({},hi(x,y));for(const k of["o","r","x"])if(x[k]||y[k])o[k]=1;if(x.to||y.to)o.to=[...new Set([...x.to||[],...y.to||[]])].sort();o.f=x.f||y.f||"";return o}),
    // The same challenge under two IDs (both devices took part, before they were connected): the better place counts
    stm=(a,b)=>map2(a,b,(x,y)=>!x||!y?x||y:x.i!==y.i?x.i<y.i?x:y:hi(x,y)),dxm=(a,b)=>map2(a,b,(x,y)=>[...new Set([...x||[],...y||[]])].sort()),
    // </only the start page>
    // ---- The data of this device, as the others get it
    lists=()=>{const o={};for(const k of keys()){const t=kind(k);if(t==="l"){const a=arr(k);if(a.length)o[k]=a}else if(t==="L"){const h=obj(k);for(const q in h)if(Array.isArray(h[q])&&h[q].length)o[k+"|"+q]=h[q]}}return o},
    build=(first)=>{const d=obj("gv-d"),n=Date.now(),L=lists(),x=obj("gv-x"),T=obj("gv-t");let y=false;
      for(const k of d.z||[])if(!L[k]&&!(x[k]>num(d.ok))){x[k]=n;y=true}if(y)ls.set("gv-x",js(x));
      for(const k of["ch-name","ch-av"]){const v=ls.get(k)||"";if(!T[k]||T[k][0]!==v)T[k]=[v,first?1:v||T[k]?n:0]}ls.set("gv-t",js(T));
      const c=own(),h=mark(js(c)),me=obj("gv-n");if(me.h!==h){me.h=h;me.n=num(me.n)+1;ls.set("gv-n",js(me))}
      const B={f:1,n:me.n,c,m:obj("gv-m"),x,t:T,l:L,b:{},d:{},ch:{ids:[ls.get("ch-id"),...arr("gv-i")].filter(Boolean),p:selfs(),l:load().map(idx),st:kept(),ev:evs(),dx:obj("ch-dx"),fr:frs()}};delete B.ch.st[""];
      for(const k of keys()){const t=kind(k);if(t==="b"&&num(ls.get(k)))B.b[k]=num(ls.get(k));if(/^[dDR]$/.test(t)&&ls.get(k))B.d[k]=obj(k)}return B},
    // <only the start page>
    // Joins the data of the others with what is here. Answer: {key: new value}, nothing is stored yet
    merge=(blobs,me)=>{const O={},put=(k,v)=>{v=typeof v==="string"?v:js(v);if(v!==(ls.get(k)||""))O[k]=v},L=Object.values(blobs).filter(b=>b&&b.f&&b.c),M=obj("gv-m"),C=own();
      for(const i in blobs){const b=blobs[i];if(!b||!b.c)continue;for(const[k,e]of[[i,{n:b.n,c:b.c}],...Object.entries(b.m||{})])if(k!==me&&e&&(!M[k]||num(M[k].n)<num(e.n)))M[k]={n:e.n,c:e.c}}
      const S=cnt(C,others(M),1),w0=wk0();for(const k in S){const t=kind(k);if(t==="n")put(k,String(S[k]));else if(t==="du")put(k,{w:0,l:0,...S[k]});else if(t==="st"){const o=obj(k),s=S[k];for(const f of["w","ow"])for(const q in s[f])if(+q<w0)delete s[f][q];const n=o.a?Object.assign({},o,{a:s.a,w:s.w}):{d:Date.now(),a:s.a,w:s.w,o:{},ow:{},i:ls.get("dk-imp")||""};if(n.o||Object.keys(s.o).length){n.o=s.o;n.ow=s.ow}put(k,n)}}
      put("gv-m",M);
      let x=obj("gv-x"),T=obj("gv-t"),A=lists(),mine=Object.assign({},A),b1={},d1={},st=kept(),ev=evs(),dx=obj("ch-dx"),fr=frs(),l=load(),ids=[],pp=[];delete st[""];
      for(const b of L){x=map2(x,b.x,(p,q)=>Math.max(num(p),num(q)));T=map2(T,b.t,(p,q)=>!p||!q?p||q:p[1]===q[1]?hi(p,q):p[1]>q[1]?p:q);
        for(const k in b.l)if(/^(l|L)$/.test(kind(k.split("|")[0])))A[k]=k.includes("|")?uni(A[k],b.l[k],byW(k.split("|")[1])):join(k,A[k],b.l[k]);for(const k in b.b)if(kind(k)==="b")b1[k]=Math.min(b1[k]||num(ls.get(k))||1/0,b.b[k]);
        for(const k in b.d){const t=kind(k),v=b.d[k],o=d1[k]||obj(k);if(t==="d")d1[k]=o.d?days(o,v):v;else if(t==="D")d1[k]=map2(o,v,(p,q)=>map2(p,q,(p,q)=>p&&q?hi(p,q):p||q));else if(t==="R")d1[k]=map2(o,v,(p,q)=>!p||!q?p||q:p.l===q.l?num(p.n)>=num(q.n)?p:q:p.l>q.l?p:q)}
        const c=b.ch||{};ids.push(...c.ids||[]);pp.push(...c.p||[]);l=chl(l,c.l);st=stm(st,c.st);ev=evm(ev,c.ev);dx=dxm(dx,c.dx);fr=frd(fr,c.fr)}
      // Deleted lists stay deleted, on every device
      for(const k in A)if(x[k])A[k]=A[k].filter(e=>num(e.d)>x[k]);const W={};for(const k in A){const[p,q]=k.split("|");if(q===undefined){if(A[k].length||mine[k])put(k,A[k])}else(W[p]=W[p]||obj(p))[q]=A[k]}for(const p in W){for(const q in W[p])if(!W[p][q].length)delete W[p][q];put(p,W[p])}
      for(const k in b1)put(k,String(b1[k]));for(const k in d1)put(k,d1[k]);
      if(js(x)!==js(obj("gv-x")))put("gv-x",x);put("gv-t",T);for(const k of["ch-name","ch-av"])if(T[k])put(k,T[k][0]);
      const id=ls.get("ch-id"),mi=ls.get("ch-me");ids=[...new Set([...arr("gv-i"),...ids])].filter(i=>i!==id).sort();if(ids.length)put("gv-i",ids);pp=[...new Set([...arr("gv-p"),...pp])].filter(i=>i&&i!==mi).sort();if(pp.length)put("gv-p",pp);for(const i of pp)delete fr[i];
      if(Object.keys(st).length)put("ch-st",st);if(Object.keys(ev).length)put("ch-ev",ev);if(Object.keys(dx).length)put("ch-dx",dx);if(l.length)put("ch-l",l);if(Object.keys(fr).length||ls.get("ch-fr"))put("ch-fr",fr);return O},
    // All or nothing: with a full memory everything stays as it was
    store=O=>{const old={};try{for(const k in O){old[k]=localStorage.getItem(k);localStorage.setItem(k,O[k])}return true}catch(e){for(const k in old)try{old[k]==null?localStorage.removeItem(k):localStorage.setItem(k,old[k])}catch(e){}return false}},
    // </only the start page>
    // ---- Packed for the way: "z" + base64
    b64=u=>{let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},
    pack=async o=>{const s=js(o);if(typeof CompressionStream==="undefined")return"j"+s;return"z"+b64(new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()))},
    // <only the start page>
    unpack=async s=>{try{return JSON.parse(s[0]==="j"?s.slice(1):await new Response(new Blob([Uint8Array.from(atob(s.slice(1)),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}catch(e){return null}},
    // </only the start page>
    // ---- Device and group
    A62="23456789ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz",dev=()=>{const d=obj("gv-d");if(!d.i){d.i=[...crypto.getRandomValues(new Uint32Array(16))].map(x=>A62[x%A62.length]).join("");ls.set("gv-d",js(d))}return d},save=o=>{const d=Object.assign(dev(),o);ls.set("gv-d",js(d));return d},on=()=>!!obj("gv-d").gid,
    // <only the start page>
    what=()=>{const u=navigator.userAgent;return/iPad/.test(u)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1?"iPad":/iPhone|iPod/.test(u)?"iPhone":/Android/.test(u)?/Mobile/.test(u)?$t("Android-Handy"):$t("Android-Tablet"):$t("Computer")},
    // </only the start page>
    call=(p,b)=>{const d=dev();return api("g/"+p,Object.assign(d.gid?{gid:d.gid,tok:d.tok}:{},b))},
    // <only the start page>
    // Leaves the group here. What came together stays, and gv-m too: whoever connects again later is not counted twice
    quit=()=>{const d=dev();delete d.gid;delete d.tok;delete d.dv;delete d.h;delete d.H;delete d.z;ls.set("gv-d",js(d));ls.set("ch-pa","")},
    after=()=>{usr();badge();own1();if(PAINT)PAINT()},own1=()=>frSet(frs());
  let run=null,last=0;
  // Sends what is new here and takes in what is new there. Answer: true, false (no connection) or "gone" (disconnected by another device)
  const once=async()=>{if(!on())return false;last=Date.now();const d=dev(),B=build(),h=mark(js(B)),b={have:d.H||{}};if(h!==d.h){b.h=h;b.b=await pack(B)}
      const o=await call("sync",b);if(o.error){if(o.error==="gone"&&obj("gv-d").gid===d.gid){quit();return"gone"}return false}if(obj("gv-d").gid!==d.gid)return false;
      const X={},H=Object.assign({},d.H);for(const i in o.blobs||{}){const v=await unpack(o.blobs[i].b);if(v){X[i]=v;H[i]=o.blobs[i].h}}
      const same=mark(js(build()))===h;let y=false;if(Object.keys(X).length){const O=merge(X,d.i);if(!store(O))return false;y=Object.keys(O).length>0}
      const N=build();save({dv:o.devs||d.dv,ok:Date.now(),h:same?mark(js(N)):h,H,z:Object.keys(N.l)});if(y)after();return true},
    sync=()=>run=run||once().catch(()=>false).finally(()=>{run=null});
  return{on,dev,sync,what,call,build,merge,store,unpack,quit,save,mark,cnt,others,
    // The first device makes the group and gets a player ID, so that the others can take it over
    async start(){if(on())return true;myId();const o=await call("new",{dev:dev().i,n:what()});if(!o.gid)return o.error||"net";save({gid:o.gid,tok:o.tok,dv:o.devs,H:{},h:""});ls.set("ch-pa","");build();return await sync()===true||"net"},
    // Numbers for the preview: this device, the others, together
    async look(code){const o=await call("look",{code});if(o.error)return o;const X={};for(const i in o.blobs){const v=await unpack(o.blobs[i]);if(v)X[i]=v}const i=dev().i;build(true);
      const O=merge(X,i),F=x=>{const s={};for(const k in x)if(/^(st|n|du)$/.test(kind(k)))s[k]=x[k];return played(k=>has(s,k)?s[k]:kind(k)?null:ls.get(k),Object.keys(s)).n},tx=c=>{const s={};for(const k in c)s[k]=typeof c[k]==="number"?String(c[k]):js(c[k]);return s},M=JSON.parse(O["gv-m"]||ls.get("gv-m")||"{}"),all=cnt(own(),others(M),1);
      return{X,devs:o.devs,a:F(tx(own())),b:F(tx(others(M))),c:F(tx(all)),name:((Object.values(X)[0]||{}).t||{})["ch-name"]}},
    async join(code,X){const o=await call("join",{code,dev:dev().i,n:what()});if(!o.gid)return o.error||"net";const d=dev().i,F=Object.values(X).find(b=>b.ch&&b.ch.ids&&b.ch.ids[0]),was=ls.get("ch-id"),wm=ls.get("ch-me");build(true);
      // From now on the same player as the others; the former ID stays valid for friends and open challenges
      const id=F&&F.ch.ids[0],keep0={};for(const k of["ch-id","ch-me","gv-i","gv-p","gv-t"])keep0[k]=localStorage.getItem(k);if(id&&id!==was){const l=arr("gv-i").filter(i=>i!==id);if(was)l.push(was);ls.set("ch-id",id);ls.set("gv-i",js(l));ls.set("gv-p",js([...new Set([...arr("gv-p"),wm].filter(Boolean))]));ls.set("ch-me","")}
      if(!store(merge(X,d))){for(const k in keep0)keep0[k]==null?localStorage.removeItem(k):localStorage.setItem(k,keep0[k]);await call("off",{gid:o.gid,tok:o.tok,i:d});return"full0"}
      save({gid:o.gid,tok:o.tok,dv:o.devs,H:{},h:""});ls.set("ch-pa","");after();if(ls.get("ch-id"))inbox(true);await sync();return true},
    tick(){if(on()&&!document.hidden&&Date.now()-last>18e4)sync()},now(){if(on())sync()}}})();
  // ---- Pages: quiet rows in "Mein Profil", small windows for the code, no heavy keys (Jo's taste) ----
  const DVI=n=>S(/iPad|Tablet|태블릿|タブレット/i.test(n)?'<rect x="4.500" y="3" width="15" height="18" rx="2.200"/><path d="M10.500 18h3"/>':/iPhone|Handy|phone|móvil|mobile|téléphone|スマホ|휴대폰/i.test(n)?'<rect x="7" y="2.500" width="10" height="19" rx="2.400"/><path d="M10.800 18.700h2.400"/>':'<rect x="3" y="4.500" width="18" height="12" rx="1.800"/><path d="M8.500 20h7M12 16.500V20"/>',24,1.7),
    GX=t=>t==="unknown"?$t("Dieser Code gilt nicht oder nicht mehr."):t==="full"?$t("Es sind schon acht Geräte verbunden."):t==="full0"?$t("Der Speicher dieses Geräts ist voll. Es wurde nichts geändert."):ERR(t),
    gwin=(t,h,f,back)=>{const b=dlg('<button class="pfz" data-c="back" aria-label="'+$t("Zurück zum Profil")+'">'+S('<path d="M6 6l12 12M18 6L6 18"/>',22,1.9)+'</button><h2 id="pft">'+t+"</h2>"+h,(k,q)=>k==="back"?(back||profil)():f&&f(k,q),null,"pfw gvw")||box;b.setAttribute("aria-labelledby","pft");const c=b.onclick;b.onclick=e=>{if(e.target===b)(back||profil)();else c(e)};b.onkeydown=e=>{if(e.key==="Escape"){e.stopPropagation();(back||profil)()}};return b},
    six=(c,l)=>'<div class="co6'+(l?" l":"")+'" role="text" aria-label="'+[...c].join(" ")+'">'+[...c].map(x=>"<i>"+x+"</i>").join("")+"</div>";
  // Rows of the profile
  const gvRows=(ren)=>{const d=GV.dev(),L=GV.on()?[...d.dv||[]].sort((a,b)=>(b.i===d.i)-(a.i===d.i)||b.t-a.t):[],row=(k,t)=>'<button class="gvr" data-c="'+k+'"><span>'+t+"</span>"+S(I.fwd,16,2.4)+"</button>";
    return"<h5>"+$t("Meine Geräte")+(L.length>1?" <u>"+L.length+"</u>":"")+"</h5>"+(L.length?L.map(e=>'<div class="pfr"><span class="gvi">'+DVI(e.n)+"</span>"+(ren===e.i?'<div><input id="gvn" maxlength="20" autocomplete="off" enterkeyhint="done" aria-label="'+$t("Name")+'" value="'+esc(e.n)+'"></div>':"<div><b>"+esc(e.n)+"</b><small>"+(e.i===d.i?$t("Dieses Gerät"):$t("abgeglichen {wann}",{wann:gvT(e.t)}))+'</small></div><button class="pfd" data-c="gm" data-n="'+e.i+'" aria-haspopup="menu" aria-expanded="false" aria-label="'+$t("{name} bearbeiten",{name:esc(e.n)})+'">'+S(DOTS,20,3.4)+"</button>")+"</div>").join("")+row("ga",$t("Weiteres Gerät verbinden"))+row("gw",$t("Wiederherstellungscode"))
      :'<p class="gvp">'+$t("Spiele auf mehreren Geräten als dieselbe Person. Statistik, Bestenlisten, Freunde und Challenges kommen zusammen.")+"</p>"+row("ga",$t("Weiteres Gerät verbinden"))+row("ge",$t("Code eingeben")))},
    gvT=t=>same(t,now())?$t("heute, {zeit}",{zeit:clock(t)}):same(t,now()-864e5)?$t("gestern, {zeit}",{zeit:clock(t)}):$t("am {tag}",{tag:new Date(t).toLocaleDateString(TXT.loc,{day:"numeric",month:"short"})});
  // This device shows a code and waits for the other one
  async function gvShow(){const w=gwin($t("Gerät verbinden"),'<p class="gvt">'+$t("Öffne Logitopia auf dem anderen Gerät. Tippe dort oben auf das runde Profilbild, dann unter „Meine Geräte“ auf „Code eingeben“.")+'</p><div id="gvc"><p class="gvt">'+$t("Der Code wird geholt …")+"</p></div>"+ERP+'<p class="gvs">'+$t("Zum Abgleichen liegen deine Statistik, Bestenlisten, Freunde und Challenges auf unserem Server, bis du alle Geräte trennst oder sie ein Jahr nicht benutzt.")+"</p>",k=>{if(k==="new")gvShow()});
    const s=await GV.start();if(box!==w)return;if(s!==true){$("gvc").innerHTML='<button class="pfo" data-c="new">'+$t("Noch einmal versuchen")+"</button>";return er(GX(s))}
    const o=await GV.call("code",{});if(box!==w)return;if(!o.code){$("gvc").innerHTML='<button class="pfo" data-c="new">'+$t("Noch einmal versuchen")+"</button>";return er(GX(o.error))}
    const n=o.devs.length;$("gvc").innerHTML=six(o.code)+'<p class="gvt c" id="gvz">&nbsp;</p>';let q=Date.now(),b=false;
    const t=setInterval(async()=>{if(box!==w)return clearInterval(t);const r=o.x-now();if(r<=0){clearInterval(t);$("gvc").innerHTML='<p class="gvt c">'+$t("Der Code ist abgelaufen.")+'</p><button class="pfo" data-c="new">'+$t("Neuer Code")+"</button>";return}
      $("gvz").textContent=$t("Gilt noch {zeit}",{zeit:Math.floor(r/6e4)+":"+String(Math.floor(r/1e3)%60).padStart(2,"0")});
      if(b||document.hidden||Date.now()-q<3500)return;b=true;await GV.sync();b=false;q=Date.now();const d=GV.dev();if(box===w&&(d.dv||[]).length>n){clearInterval(t);const e=d.dv.reduce((x,y)=>y.t>x.t&&y.i!==d.i||x.i===d.i?y:x);await GV.sync();if(box===w){profil();say($t("{name} ist verbunden",{name:e.n}))}}},500)}
  // The other device: six characters, or the long recovery code
  function gvEnter(long){let last="",wait=false;const n=long?16:6,b=gwin(long?$t("Wiederherstellungscode"):$t("Code eingeben"),'<p class="gvt">'+(long?$t("Gib die 16 Zeichen ein, die du dir aufgeschrieben hast."):$t("Der Code steht auf dem anderen Gerät, in „Mein Profil“ unter „Weiteres Gerät verbinden“."))+'</p><div class="co6'+(long?" l":"")+'"><input id="gvx" type="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="'+$t("Code")+'">'+"<i></i>".repeat(n)+"</div>"+ERP+'<button class="pfo" data-c="sw">'+(long?$t("Sechs Zeichen eingeben"):$t("Wiederherstellungscode eingeben"))+"</button>",k=>{if(k==="sw")gvEnter(!long)}),i=$("gvx"),
      draw=()=>b.querySelectorAll(".co6 i").forEach((x,k)=>{x.textContent=i.value[k]||"";x.className=k===Math.min(i.value.length,n-1)?"on":""}),
      go=async()=>{const c=i.value;if(c.length<n||c===last||wait)return;last=c;wait=true;er("");const o=await GV.look(c).catch(()=>({error:"net"}));wait=false;if(box!==b)return;if(o.error){last="";return er(GX(o.error))}gvAsk(c,o,long)};
    i.oninput=()=>{i.value=i.value.toUpperCase().replace(/[^2-9A-HJKMNP-Z]/g,"").slice(0,n);er("");draw();go()};i.onselect=i.onclick=()=>i.setSelectionRange(n,n);i.addEventListener("keydown",e=>{if(e.key==="Enter")i.value.length<n?er(long?$t("Der Code hat 16 Zeichen."):$t("Der Code hat sechs Zeichen.")):go()});draw();i.focus()}
  // What will come together, before anything is changed
  function gvAsk(c,o,long){const nm1=o.devs.length>1?$t("{n} Geräte",{n:o.devs.length}):o.devs[0].n,cell=(p,n,t,g)=>'<div'+(g?' class="gvo"':"")+">"+p+"<b>"+xN(n)+"</b><small>"+t+"</small></div>",li=(a,b)=>"<li><span>"+a+"</span><em>"+b+"</em></li>";
    gwin($t("Zusammenführen?"),'<p class="gvt">'+$t("Gespielte Rätsel")+'</p><div class="gvq">'+cell(DVI(o.devs[0].n),o.b,esc(nm1))+"<u>+</u>"+cell(DVI(GV.what()),o.a,$t("Dieses Gerät"))+"<u>=</u>"+cell(S(I.ok,24,2.2),o.c,$t("zusammen"),1)+'</div><ul class="gvl">'+(o.name&&o.name[0]?li($t("Name"),esc(o.name[0])):"")+li($t("Bestenlisten"),$t("die besten beider Geräte"))+li($t("Freunde, Challenges"),$t("auf allen Geräten"))+li($t("Begonnene Rätsel"),$t("bleiben auf ihrem Gerät"))+li($t("Farben, Sprache"),$t("bleiben, wie sie sind"))+"</ul>"
      +ERP+'<button class="pfo gvy" data-c="ok">'+$t("Zusammenführen")+"</button>",async(k,q)=>{if(k!=="ok"||q.disabled)return;const w=box;q.disabled=true;q.textContent=$t("Einen Moment …");const r=await GV.join(c,o.X).catch(()=>"net");if(r===true){if(box===w)profil();return say($t("Verbunden. Ab jetzt gleichen sich deine Geräte ab."))}if(box!==w)return;q.disabled=false;q.textContent=$t("Zusammenführen");er(GX(r))},()=>gvEnter(long))}
  async function gvRec(){const w=gwin($t("Wiederherstellungscode"),'<p class="gvt">'+$t("Damit holst du alles zurück, falls du alle Geräte verlierst. Schreibe ihn auf und zeige ihn niemandem.")+'</p><div id="gvc"></div>'+ERP,async(k,q)=>{if(k!=="cp")return;try{await navigator.clipboard.writeText(q.dataset.v);q.textContent=$t("Kopiert")+" ✓"}catch(e){}});
    const o=await GV.call("rec",{});if(box!==w)return;if(!o.rec)return er(GX(o.error));$("gvc").innerHTML=six(o.rec,1)+'<button class="pfo" data-c="cp" data-v="'+o.rec+'">'+$t("Code kopieren")+"</button>"}
  // Asks first, like for a friend (Jo, 2026-12-30)
  function askD(i,f,no){const d=GV.dev(),L=d.dv||[],e=L.find(e=>e.i===i);if(!e)return no();const w={name:esc(e.n)},one=L.length<2;
    dlg(X+'<h3 class="o">'+$t("{name} trennen?##Gerät",w)+'</h3><ul class="xdw">'
      +xli("xdr",'<circle cx="12" cy="12" r="8.500"/><path d="M8 12h8"/>',$t("Kein Abgleich mehr"),one?$t("Deine Daten auf unserem Server werden gelöscht, auch der Wiederherstellungscode gilt dann nicht mehr."):$t("{name} bekommt nichts Neues mehr und gibt nichts mehr weiter.",w))
      +xli("xdk",'<path d="M5 12.5l4.5 4.5L19 7.5"/>',$t("Das bleibt"),one?$t("Auf diesem Gerät bleibt alles, wie es ist."):$t("Auf jedem Gerät bleibt alles, was bis jetzt zusammengekommen ist."))
      +xli("",'<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4"/>',$t("Du kannst wieder verbinden"),$t("Mit einem neuen Code geht das jederzeit. Doppelt gezählt wird dabei nichts."))
      +'</ul><div class="cha"><button data-c="x">'+$t("Abbrechen")+'</button><button class="r" data-c="ok">'+$t("Trennen##Gerät")+"</button></div>",(q,b)=>{if(q==="ok"){b.disabled=true;f()}else if(q==="x")no()});
    const b=box;b.onkeydown=e=>{if(e.key==="Escape"){e.stopPropagation();no()}};const c=b.onclick;b.onclick=e=>{if(e.target===b)no();else c(e)}}
  // Takes a device out of the group. Its counters stay with the others; the last one deletes everything on the server
  async function gvOff(i){const me=GV.dev().i;if(await GV.sync()==="gone")return"gone";const o=await GV.call("off",{i});if(o.error&&o.error!=="gone")return say(ERR(o.error));if(i===me||o.error)GV.quit();else GV.save({dv:o.devs});return true}
  if(!CUR&&SRV){setTimeout(GV.now,600);setInterval(GV.tick,5000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)GV.now()})}
