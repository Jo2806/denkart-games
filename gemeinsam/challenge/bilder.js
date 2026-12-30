  // ---- Profile pictures (Jo, 2026-12-30): five series of fixed drawings, always on a dark disc like the pictures of the games ----
  // ch-av: the key of the own picture. Only this key goes to the server (av of a player). An unknown one (newer app) or none shows the user symbol (Jo), so keys are only added, never renamed. The first letter tells the series
  const SER={// People in columns of two, he above, she below (Jo, 2026-12-30): young, older, with glasses in blond (b), then grandpa and grandma, then the same in brown and black (s)
    personen:"pkurzb plangb pbartb pdameb pherrb pbrille popa poma pkurz plang pbart pdame pherr pfrau pkurzs plangs pbarts pdames pherrs pfraus".split(" "),lustig:"lzunge lmono lcool lparty lzopf lclown lpirat loh".split(" "),tiere:"tbaer thase tfrosch tfuchs tpinguin taffe thund teule".split(" "),monster:"mauge mhorn mgeist mdrei malien mkrake mstachel mnager".split(" "),figuren:"sbauer skrone sturm swuerfel sfigur spuzzle spik sdomino".split(" ")},
  AV=(()=>{
    const A='var(--a)',W='#ece8df',D='#1b1c1e',M='color-mix(in srgb,var(--a) 55%,#1b1c1e)',L='color-mix(in srgb,var(--a) 55%,#fff)';
    const e=(x,y,r,f,s,x2='')=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${s||r}" fill="${f}" ${x2}/>`,p=(d,f)=>`<path d="${d}" fill="${f}"/>`,l=(d,c=D,w=1.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,r=(x,y,w,h,f,q=0,t='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${t}/>`;
    // Skin and hair as rgb(r g b) without commas: the themes (farbwelt.js) don't map this form, so faces stay natural in every theme
    // ---- people: only heads, small quiet faces (Jo, 2026-12-30)
    const S=['rgb(240 211 184)','rgb(217 169 129)','rgb(168 113 72)'],Q='rgb(238 200 168)',G='rgb(196 194 188)',fa=(y=25,c=D)=>e(20,y,1.300,c)+e(28,y,1.300,c)+l(`M21 ${y+6}q3 2 6 0`,c,1.300),hd=(sk,x='')=>e(12.800,26,2.300,sk,3)+e(35.200,26,2.300,sk,3)+e(24,25,11.200,sk,13.500)+x,
      gl=(y,w=1.400)=>`<circle cx="19.500" cy="${y}" r="4.100" fill="none" stroke="${D}" stroke-width="${w}"/><circle cx="28.500" cy="${y}" r="4.100" fill="none" stroke="${D}" stroke-width="${w}"/>`+l(`M23.500 ${y}h1`,D,w),
      // One set in a hair colour h: young man, young woman, older man (beard, high forehead), older woman (short wavy hair, earrings), man and woman with glasses
      set=h=>[
     hd(Q,fa())+p('M12.300 25C9 12 15 6.500 24 6.500S39 12 35.700 25c-1-6-3-9-6-10.500-5 2.500-10 2.500-13 2-2 2-3.500 5-4.400 8.500z',h),
     p('M9.500 40C8 32 9 27 9.500 21 10 11 16 5.500 24 5.500S38 11 38.500 21c.5 6 1.500 11 0 19-3 2-6 2-8 0H17.500c-2 2-5 2-8 0z',h)+hd(Q,fa())+p('M12.500 25c0-10 5-14 11.500-14s11.500 4 11.500 14c-5-1.500-9-4.500-11.500-9-2.500 4.500-6.500 7.500-11.500 9z',h),
     e(24,19.500,12,h,11.500)+hd(Q,e(20,23,1.300,D)+e(28,23,1.300,D)+l('M17.700 19.600q2.300-1.300 4.300-.2M26 19.400q2-1.100 4.300.2',h,1.500))+p('M12.300 24C9.500 14 14 8 24 8s14.500 6 11.700 16c-.7-4-1.700-6.500-3.200-8.500-2.500-2.500-5.500-3-8.500-3s-6 .5-8.500 3c-1.500 2-2.500 4.500-3.200 8.500z',h)+p('M12.800 26c0 10 5 14.500 11.200 14.500S35.200 36 35.200 26c-1.500 2.500-3.500 3.500-5.700 3.700-3.500-1.200-7.500-1.200-11 0-2.200-.2-4.200-1.200-5.700-3.700z',h)+l('M21 34q3 1.500 6 0',Q,1.600),
     [[12.500,16],[17.500,10.500],[24,8.500],[30.500,10.500],[35.500,16],[11,23],[37,23],[12,30],[36,30]].map(([x,y])=>e(x,y,5.200,h)).join('')+hd(Q,fa(26))+p('M12.800 23c-.5-8 5-12.500 11.200-12.500S35.700 15 35.200 23c-3.500-.5-6.500-2.500-8.500-6-3 3.500-8 5.500-13.900 6z',h)+e(12.600,30.500,1.300,'rgb(222 180 96)')+e(35.400,30.500,1.300,'rgb(222 180 96)'),
     hd(Q,e(19.500,25.500,1.200,D)+e(28.500,25.500,1.200,D)+l('M21.300 32.500q2.700 1.700 5.400 0',D,1.300)+gl(25.500))+p('M12.500 23c-1.500-3-2-6.500-.5-9.500 1-4.500 6-8 13-8 4 0 6-1 7.500-2 .8 2 .5 3.500-.5 4.500 4 2.500 5 8.500 3.500 15-1-3-2-5.500-3.500-7-5 1-11.500 1-16.500-.5-1.500 2-2.500 4.500-3 7.500z',h),
     p('M10.500 35C8.500 14 14 6 24 6s15.500 8 13.500 29q-3 2-6 0h-15q-3 2-6 0z',h)+hd(Q,e(19.500,26,1.200,D)+e(28.500,26,1.200,D)+l('M21.500 33q2.500 1.500 5 0',D,1.300)+gl(26))+p('M12.500 21.500c0-8 5-10.500 11.500-10.500s11.500 2.500 11.500 10.500c-4-3-19-3-23 0z',h)],
      [br,bl,sw]=['rgb(122 78 48)','rgb(224 184 92)','rgb(22 20 23)'].map(set),
      // Black hair needs a lighter disc
      disc=x=>e(24,24,26,'rgb(92 96 106)')+x;
    const personen=[...bl,
     p('M11 27C8.500 24 9 16 13 14l3 12zM37 27c2.500-3 2-11-2-13l-3 12z',G)+hd(Q,e(19.500,24.500,1.200,D)+e(28.500,24.500,1.200,D)+l('M17.500 18.800q2.500-1.500 4.500 0M26 18.800q2-1.500 4.500 0',G,1.800))+gl(24.500,1.300)+p('M24 29.500c-2.500-1.500-6-1-8.500 2.500 3 1.500 6.500 1.500 8.500 0 2 1.500 5.500 1.500 8.500 0-2.500-3.500-6-4-8.500-2.500z',G)+l('M22 34.500q2 1 4 0',D,1.200),
     e(24,6.500,5,G)+hd(Q,fa(26))+p('M12.400 25C10 14 16 9 24 9s14 5 11.600 16c-2-6-6-9-11.600-9s-9.600 3-11.600 9z',G),...br,...sw.map(disc)],
     // Not offered any more, but some may have chosen them
     alt={plocke:[[11,19],[14,12],[20,7.500],[28,7.500],[34,12],[37,19],[10.500,27],[37.500,27]].map(([x,y])=>e(x,y,6,'rgb(58 42 36)')).join('')+hd(Q,fa(26,'rgb(27 15 10)'))+[[16,15],[21,12.500],[27,12.500],[32,15]].map(([x,y])=>e(x,y,4.200,'rgb(58 42 36)')).join(''),phut:hd(Q,fa(27))+p('M12 20h24c0-11-5-15-12-15S12 9 12 20z',W)+p('M5.500 19.500h37q1.500 3.500-2.500 3.500H8q-4 0-2.500-3.500z',W)+r(12,16,24,3.500,M)};
    // ---- funny people: only the face, as large as the disc
    const f=(sk,x)=>e(24,26,17,sk,18)+x,eye=(x,y,q=2)=>e(x,y,q,D),big=(x,y,dx=0,dy=0)=>e(x,y,4.600,'#fff')+e(x+dx,y+dy,2,D);
    const lustig=[
     f(S[0],p('M8 20C8 9 15 5 24 5s16 4 16 15c-5-4-9-5-16-5S13 16 8 20z','rgb(181 86 47)')+big(17.500,24,1,1)+big(30.500,24,-1,1)+p('M16 32h16c0 5-3 8-8 8s-8-3-8-8z',D)+p('M20 35.500h8v5q-1 4.500-4 4.500t-4-4.500z','rgb(216 104 95)')),
     f(S[1],p('M11 15h26l-2-12H13z',D)+r(7,14,34,3,D,1.5)+r(13,11,22,2.500,A)+eye(17.500,25)+`<circle cx="30.500" cy="25" r="5" fill="none" stroke="${W}" stroke-width="1.700"/>`+eye(30.500,25)+l('M35 27.500q3 5 1 12',W,1.2)+p('M24 32c-3-2-9-1-12 3 5 1 10 1 12-1 2 2 7 2 12 1-3-4-9-5-12-3z',D)+l('M21 39q3 1.500 6 0')),
     f(S[2],p('M7 24C6 10 14 4 24 4s18 6 17 20c-3-6-6-9-9-10-6 2-13 2-17 1-4 2-6 5-8 9z','rgb(31 23 21)')+p('M10 21h28l-1 5q-1 4-6 4t-6-6h-2q-1 6-6 6t-6-4z',D)+l('M14 24l3-1.500M29 24l3-1.500',W,1.3)+l('M17 35q8 6 14-1',D,2.2)),
     f(S[0],p('M24-1l9 16H15z',A)+l('M19.500 9l7 3M18 13l4 1.500',W,1.6)+e(24,1.500,3,W)+l('M15 24q2.500-3 5 0M28 24q2.500-3 5 0',D,2)+p('M14 30h20c0 6-4 10-10 10s-10-4-10-10z',D)+r(17,30,14,3,'#fff')+e(24,38,4,'rgb(216 104 95)',2)),
     f(S[1],e(5,30,4,'rgb(122 74 43)',8)+e(43,30,4,'rgb(122 74 43)',8)+p('M7 24C7 11 14 6 24 6s17 5 17 18C35 21 27 17 24 10 21 17 13 21 7 24z','rgb(122 74 43)')+eye(17,26)+eye(31,26)+[[13,31],[16,32.500],[35,31],[32,32.500]].map(([x,y])=>e(x,y,.9,'rgb(160 100 60)')).join('')+p('M16 34h16c-1 5-4 7-8 7s-7-2-8-7z',D)+r(19.500,34,4,3.800,'#fff',.6)+r(25,34,4,3.800,'#fff',.6)),
     f(W,[[7,18],[8,11],[41,18],[40,11],[4.500,24],[43.500,24]].map(([x,y])=>e(x,y,5.500,A)).join('')+l('M17 18v8M13.500 22h7M31 18v8M27.500 22h7',D,1.8)+e(24,29,4.200,'rgb(216 104 95)')+l('M13 34q11 10 22 0',D,2.4)),
     f(S[2],p('M6 17C9 6 16 3 24 3s15 3 18 14c-10-3-26-3-36 0z',M)+e(24,9,2.600,W)+l('M8 19l28 9',D,1.8)+e(31.500,26,5.200,D)+eye(17,26)+l('M17 35q6 5 13 0',D,2.2)+r(26,35.500,3,3,A)),
     f(S[0],p('M9 17l-3-13 8 7 3-10 6 9 6-10 2 10 9-6-3 13c-8-5-20-5-28 0z',A)+big(17,24)+big(31,24)+l('M12 16.500q4-3 8-1M28 15.500q4-2 8 1',D,1.8)+e(24,36,4,D,5))];
    // ---- animals
    const ey=(y=25,d=6,q=1.900)=>e(24-d,y,q,D)+e(24+d,y,q,D);
    const tiere=[
     e(12,13,6,A)+e(36,13,6,A)+e(12,13,3,W)+e(36,13,3,W)+e(24,26,15,A,14)+e(24,32,7,W,5.500)+ey(23)+e(24,30,2.400,D,1.700)+l('M24 31.500v2'),
     e(17,11,4,W,11,'transform="rotate(-8 17 11)"')+e(31,11,4,W,11,'transform="rotate(8 31 11)"')+e(17,11,1.800,A,7.500,'transform="rotate(-8 17 11)"')+e(31,11,1.800,A,7.500,'transform="rotate(8 31 11)"')+e(24,30,13,W,12)+ey(28)+e(24,32,1.900,A,1.400)+l('M24 33.500v2M20.500 36.500q3.500 1.500 7 0'),
     e(14,16,6.500,A)+e(34,16,6.500,A)+e(24,29,17,A,12.500)+e(14,15.500,3.600,W)+e(34,15.500,3.600,W)+e(14,15.500,1.700,D)+e(34,15.500,1.700,D)+l('M13 31q11 8 22 0',D,2.200),
     p('M7 10l12 5h10l12-5-3 18c-2 8-8 13-14 16-6-3-12-8-14-16z',A)+p('M24 44c-6-3-12-8-14-16 5 0 10 3 14 9 4-6 9-9 14-9-2 8-8 13-14 16z',W)+ey(24,7)+e(24,41,2.600,D,2),
     e(24,25,16,D,17)+e(17.500,22,7.500,W)+e(30.500,22,7.500,W)+e(24,35,9.500,W,9)+ey(23,5.500)+p('M20 28h8l-4 6z',A),
     e(9,24,5.500,A,7)+e(39,24,5.500,A,7)+e(24,24,15,A,16)+p('M24 17c4-5 11-2 10 5 3 9-3 15-10 15s-13-6-10-15c-1-7 6-10 10-5z',W)+ey(23,5)+l('M18 31q6 4 12 0',D,2),
     e(24,25,14,W,15)+e(8.500,20,5,M,8)+e(39.500,20,5,M,8)+p('M10 20C10 8 17 8 22 11l-3 12c-3 4-8 3-9-3z',M)+ey(23,6)+e(24,32,3.200,D,2.200)+l('M24 34v3M20 38q4 2 8 0'),
     p('M6 12l11 5h14l11-5-2 14c0 10-7 16-16 16S8 36 8 26z',M)+e(16.500,24,6.500,W)+e(31.500,24,6.500,W)+e(16.500,24,2.800,D)+e(31.500,24,2.800,D)+p('M24 27l3 6h-6z',A)];
    // ---- monsters
    const monster=[
     p('M8 38V24C8 13 15 8 24 8s16 5 16 16v14q0 6-5 6-3 0-4-3-1 3-4 3h-6q-3 0-4-3-1 3-4 3-5 0-5-6z',A)+e(24,22,8,'#fff')+e(24,23,3.600,D)+l('M16 36q8 5 16 0',D,2.200)+p('M19 37.500l2 4 2-3z','#fff'),
     l('M15 14L10 4M33 14l5-10',W,3.200)+e(24,28,16,M,17)+e(17.500,24,4,'#fff')+e(30.500,24,4,'#fff')+eye(18,24.500)+eye(30,24.500)+p('M13 33h22c0 6-5 9-11 9s-11-3-11-9z',D)+p('M15 33l2.500 4 2.500-4zM22 33l2 4 2-4zM28 33l2.500 4 2.500-4z','#fff'),
     p('M9 44V23C9 13 15 7 24 7s15 6 15 16v21l-5-4-5 4-5-4-5 4-5-4z',W)+e(18.500,23,2.800,D,3.800)+e(29.500,23,2.800,D,3.800)+e(24,32,3,D,4),
     l('M24 12V4M14 14L9 6M34 14l5-8',A,2.200)+e(24,4,2.500,W)+e(9,6,2.500,W)+e(39,6,2.500,W)+e(24,29,16,A,15)+[14.500,24,33.500].map(x=>e(x,25,4,'#fff')+eye(x,25.500,1.700)).join('')+l('M17 36q7 4 14 0',D,2.200),
     p('M24 5C35 5 42 13 40 23 38 34 30 43 24 43S10 34 8 23C6 13 13 5 24 5z',L)+e(16.500,24,5.500,D,7.500,'transform="rotate(-24 16.500 24)"')+e(31.500,24,5.500,D,7.500,'transform="rotate(24 31.500 24)"')+e(18,21,1.500,'#fff')+e(30,21,1.500,'#fff')+l('M21 36.500q3 1.500 6 0',D,1.800),
     p('M9 23C9 12 15 6 24 6s15 6 15 17v8c0 8 2 10 5 11-5 3-9 1-10-4-1 7-7 8-10 3-3 5-9 4-10-3-1 5-5 7-10 4 3-1 5-3 5-11z',A)+e(18,22,4,'#fff')+e(30,22,4,'#fff')+eye(18.500,22.500)+eye(29.500,22.500)+l('M20 31q4 3 8 0',D,2),
     [0,45,90,135,180,225,270,315].map(q=>`<path d="M20 12l4-10 4 10z" fill="${W}" transform="rotate(${q} 24 25)"/>`).join('')+e(24,25,14.500,M)+big(18.500,22,1.200,0)+big(29.500,22,-1.200,0)+p('M17 30h14l-2 5h-10z',D)+l('M21 30v5M24 30v5M27 30v5','#fff',1.200),
     p('M14 45c-6-2-5-15 0-21-3-7-1-12 0-15 4 2 6 4 7 7h6c1-3 3-5 7-7 1 3 3 8 0 15 5 6 6 19 0 21q-10 2-20 0z',L)+eye(19,26)+eye(29,26)+e(24,37,8,W,6)+e(24,31,2,D,1.400)+p('M21 34h6v3.500h-6z','#fff')+l('M24 34v3.500',D,.900)];
    // ---- pieces of games
    const figuren=[
     e(24,13,6.500,A)+p('M17 20h14l-3 4c0 7 3 9 5 13H15c2-4 5-6 5-13z',A)+r(12,37.500,24,5,W,2),
     p('M9 15l8 7 7-13 7 13 8-7-3 20H12z',A)+[[9,14],[24,8],[39,14]].map(([x,y])=>e(x,y,2.600,W)).join('')+r(12,37,24,5,W,2),
     p('M12 8h5v4h4.500V8h5v4H31V8h5v10H12z',A)+p('M16 20h16l1.500 16h-19z',A)+r(11,37.500,26,5,W,2)+p('M21 36v-6a3 3 0 0 1 6 0v6z',D),
     r(10,10,28,28,W,6,'transform="rotate(-10 24 24)"')+`<g transform="rotate(-10 24 24)" style="transform-box:view-box;transform-origin:0 0">`+[[17,17],[31,17],[24,24],[17,31],[31,31]].map(([x,y])=>e(x,y,2.900,M)).join('')+'</g>',
     p('M24 6a6.500 6.500 0 0 1 6 9c4 1 10 3 12 6s0 6-3 6h-6c1 5 4 9 5 14H28l-4-8-4 8H10c1-5 4-9 5-14H9c-3 0-5-3-3-6s8-5 12-6a6.500 6.500 0 0 1 6-9z',A),
     p('M9 15h9c-2-6 1-9 5-9s7 3 5 9h10v9c5-2 8 1 8 4.500S43 34 38 32v9H9v-9c5 2 8-1 8-4s-3-6-8-4z',A),
     p('M24 6c5 8 15 12 15 20 0 7-8 9-12 4 0 5 1 8 4 11H17c3-3 4-6 4-11-4 5-12 3-12-4 0-8 10-12 15-20z',W),
     r(14,5,20,38,W,4,'transform="rotate(14 24 24)"')+`<g transform="rotate(14 24 24)" style="transform-box:view-box;transform-origin:0 0">`+l('M17 24h14',M,1.600)+[[19.500,10.500],[28.500,18.500],[24,14.500],[19.500,29.500],[28.500,29.500],[19.500,38],[28.500,38]].map(([x,y])=>e(x,y,2,M)).join('')+'</g>'];
    const o={},V={personen:"-3.500 -3.500 55 55",lustig:"-9 -8 66 66",tiere:"-6 -6 60 60",monster:"-9 -9 66 66",figuren:"-6 -6 60 60"},all={personen,lustig,tiere,monster,figuren};
    for(const n in SER)SER[n].forEach((k,i)=>o[k]='<svg viewBox="'+V[n]+'">'+all[n][i]+"</svg>");for(const k in alt)o[k]='<svg viewBox="'+V.personen+'">'+alt[k]+"</svg>";return o})(),
    myAv=()=>{const k=ls.get("ch-av")||"";return Object.hasOwn(AV,k)?k:""},
    face=(k,n,w)=>'<span class="cav" style="--w:'+w+'px" aria-hidden="true">'+(Object.hasOwn(AV,k||"")?AV[k]:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+I.usr+"</svg>")+"</span>",
    // A player of a challenge; the own picture is always the one chosen now, that of a friend the last one known (v), also in old rankings
    fc=(p,w,me)=>{const f=p.pid&&frs()[p.pid];return face(p.id===me?myAv():f&&f.v!==undefined?f.v:p.av,nm(p),w)};
