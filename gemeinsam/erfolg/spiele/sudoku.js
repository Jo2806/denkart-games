// Sudoku: "Zeile, Spalte, Block". Ein Schein gleitet über alle Zeilen, dann über alle Spalten, zuletzt leuchten die Blöcke. Alles stimmt.
// Works for every size; the areas of Jigsaw light up cell by cell, because they are no rectangles
const make=()=>{const n=P.N,C=cells(".c").sort((a,b)=>Math.abs(a.cy-b.cy)>a.h/2?a.cy-b.cy:a.cx-b.cx),Q=[...Array(n)].map(()=>[]);
  C.forEach((c,i)=>{c.r=i/n|0;c.k=i%n;Q[P.reg?P.reg[i]:(c.r/P.br|0)*P.br+(c.k/P.bc|0)].push(c)});
  const B=Q.map(L=>{const x=Math.min(...L.map(c=>c.x)),y=Math.min(...L.map(c=>c.y)),X=Math.max(...L.map(c=>c.x+c.w)),Y=Math.max(...L.map(c=>c.y+c.h));return{L,x,y,w:X-x,h:Y-y}}),
    x0=C[0].cx,y0=C[0].cy,z=C[C.length-1],S=760/Math.max(1,n-1);
  return{d:3300,f(t){C.forEach(c=>{const b=Math.max(bump((t-c.r*S)/420),bump((t-1000-c.k*S)/420));mv(c.e,{s:1+.035*b});rr(c.x,c.y,c.w,c.h,3,b*.45,WH)});
    B.forEach(o=>{const b=bump((t-2050-((o.x+o.w/2-x0)/(z.cx-x0)+(o.y+o.h/2-y0)/(z.cy-y0))*250)/700);
      if(P.reg)o.L.forEach(c=>rr(c.x,c.y,c.w,c.h,3,b*.5,WH));else{rr(o.x+2,o.y+2,o.w-4,o.h-4,5,b,WH,3);rr(o.x,o.y,o.w,o.h,4,b*.2,WH)}})}}};
