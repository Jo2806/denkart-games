const S=900;let _s=1;const seed=n=>{_s=n>>>0||1},rnd=()=>{_s=(_s+0x6D2B79F5)|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0];
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-v)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*v};
const fbm=(x,y,o=5)=>{let a=.5,s=0,t=0;for(let i=0;i<o;i++){s+=a*ns(x,y);t+=a;x=x*2.03+17;y=y*2.03+5;a*=.5}return s/t};
const cv=(w=S,h=S)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d",{willReadFrequently:true})};
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mix=(a,b,t)=>{a=hex(a);b=hex(b);return"#"+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,"0")).join("")},
ramp=(c,t)=>{t=Math.max(0,Math.min(.9999,t))*(c.length-1);const i=t|0;return mix(c[i],c[i+1],t-i)},cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const lg=(g,x0,y0,x1,y1,...c)=>{const q=g.createLinearGradient(x0,y0,x1,y1);c.forEach((k,i)=>Array.isArray(k)?q.addColorStop(k[0],k[1]):q.addColorStop(i/(c.length-1),k));return q},rg=(g,x,y,r,...c)=>{const q=g.createRadialGradient(x,y,0,x,y,r);c.forEach((k,i)=>Array.isArray(k)?q.addColorStop(k[0],k[1]):q.addColorStop(i/(c.length-1),k));return q};
const poly=(g,p,f,s,w)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w||2;g.stroke()}};
const pth=(g,d,f,s,w)=>{const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=w||2;g.stroke(p)}return p};
const circ=(g,x,y,r,f,s,w)=>{g.beginPath();g.arc(x,y,r,0,7);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w||2;g.stroke()}};
const grain=(g,a,sc=1)=>{const d=g.getImageData(0,0,S,S),p=d.data;for(let i=0;i<p.length;i+=4){const x=(i/4)%S,y=(i/4/S)|0,n=(h2(x/sc|0,y/sc|0)-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0)};
const px=(g,f)=>{const d=g.getImageData(0,0,S,S),p=d.data;for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i+=4){const c=f(x,y,p[i],p[i+1],p[i+2]);p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2];p[i+3]=255}g.putImageData(d,0,0)};
const pine=(g,x,y,h,f)=>{const w=h*.3,p=[[x,y-h]],n=7;for(let i=1;i<=n;i++){const q=i/n;p.push([x+w*q*rr(.85,1.1),y-h+h*.93*q]);p.push([x+w*q*.5,y-h+h*.93*q-h*.03])}p.push([x+h*.025,y-h*.07],[x+h*.025,y+4],[x-h*.025,y+4],[x-h*.025,y-h*.07]);for(let i=n;i>0;i--){const q=i/n;p.push([x-w*q*.5,y-h+h*.93*q-h*.03]);p.push([x-w*q*rr(.85,1.1),y-h+h*.93*q])}poly(g,p,f)};
const ST={};
