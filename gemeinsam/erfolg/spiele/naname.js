// Drehung: a wave runs over the board, every stroke turns once around itself and lights up
const make=()=>{const D=cells("#brd .nnc").map(o=>({...o,g:W(o.e)})),x0=Math.min(...D.map(o=>o.cx)),y0=Math.min(...D.map(o=>o.cy)),m=Math.max(...D.map(o=>o.cx-x0+o.cy-y0))||1;
  return wave(D,o=>(o.cx-x0+o.cy-y0)/m,{span:1100,len:900,rest:200,f(o,u,r){const b=bump(r);mv(o.g,{r:360*io(u),s:1+.22*b});if(r>0&&r<1)glow(o.cx,o.cy,CS*.6,b*.5)}})};
