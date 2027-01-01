const GL=async(g,main)=>{const c=document.createElement("canvas");c.width=c.height=S;const l=c.getContext("webgl2",{preserveDrawingBuffer:true});const sh=(t,s)=>{const o=l.createShader(t);l.shaderSource(o,s);l.compileShader(o);if(!l.getShaderParameter(o,l.COMPILE_STATUS))throw Error(l.getShaderInfoLog(o));return o};const p=l.createProgram();l.attachShader(p,sh(l.VERTEX_SHADER,"#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}"));l.attachShader(p,sh(l.FRAGMENT_SHADER,`#version 300 es
precision highp float;out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`+main));l.linkProgram(p);l.useProgram(p);l.enable(l.SCISSOR_TEST);l.viewport(0,0,S,S);for(let y=0;y<S;y+=150)for(let x=0;x<S;x+=300){l.scissor(x,y,300,150);l.drawArrays(l.TRIANGLES,0,3);l.finish();await new Promise(r=>setTimeout(r))}g.drawImage(c,0,0)};
