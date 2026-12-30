// Thick, wet sauce running down from the top edge. It is lit like the real thing: a soft window reflected in it,
// darker where it is deep, brighter at the thin edges, with flecks of spice moving along inside.
const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 px;uniform float dpr,t,go,unit;
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
// how far a run of sauce has come: it swells, lets go, slows down, and never quite stops
float len(float i){float a=h1(i+3.),d=h1(i+17.)*.45,g=clamp((go-d)/(1.-d),0.,1.);g=g*g*(3.-2.*g);float full=mix(46.,250.,a*a*a+.10*h1(i+40.));return full*g*(1.+.05*sin(t*.23+i*2.1))+6.*sin(t*.31+i);}
float rad(float i){return mix(8.5,15.,h1(i+9.));}
// distance to the sauce, in design pixels; negative inside
float field(vec2 q){
  float edge=20.+9.*sin(q.x*.011+.6)+6.*sin(q.x*.027+2.)+3.*sin(q.x*.061+t*.12);
  float d=q.y-edge*mix(.35,1.,smoothstep(0.,.35,go)),sp=86.,c=floor(q.x/sp);
  for(float k=-1.;k<=1.;k++){float i=c+k;if(h1(i+77.)<.26)continue;
    float x=(i+.5+(h1(i)-.5)*.62)*sp,L=len(i)+edge,r=rad(i),y=q.y;
    x+=1.6*sin(y*.019+i*3.);                       // nothing runs perfectly straight
    float s=clamp(y/max(L,1.),0.,1.),w=r*mix(.98,.66,smoothstep(.05,.6,s));w=mix(w,r*1.16,smoothstep(.62,1.,s)); // thin in the middle, a heavy bead at the end
    float e=length(vec2(q.x-x,max(y-L,0.)*.86))-w;
    d=smin(d,e,44.);}
  return d;
}
float high(vec2 q){float d=field(q),R=15.,e=clamp(-d/R,0.,1.);float h=R*sqrt(max(0.,1.-(1.-e)*(1.-e)));return h+1.5*(vn(q*vec2(.03,.018)+vec2(0,-t*.02))-.5)*e+.35*(vn(q*.16)-.5)*e;}
float box(vec2 p,vec2 c,vec2 s,float b){vec2 d=abs(p-c)-s;return 1.-smoothstep(-b,b,max(d.x,d.y));}
void main(){
  vec2 q=vec2(gl_FragCoord.x,px.y-gl_FragCoord.y)/dpr/unit;float d=field(q),aa=1./(dpr*unit);
  float a=1.-smoothstep(-aa,aa,d);
  // the shadow it throws on the wall behind
  float sh=(1.-smoothstep(-9.,15.,field(q-vec2(7.,11.))))*.42+(1.-smoothstep(-3.,4.,field(q-vec2(2.,3.))))*.22;
  if(a<.002){o=vec4(vec3(.16,.012,.0)*sh*.55,sh);return;}
  float E=.8,h=high(q);vec3 n=normalize(vec3(h-high(q+vec2(E,0)),h-high(q+vec2(0,E)),E));
  vec3 v=vec3(0,0,1),r=reflect(-v,n);float thick=h/15.,fres=.028+.972*pow(1.-max(n.z,0.),5.);
  // body: light goes in, scatters and comes back golden where it is thin
  vec3 deep=vec3(.60,.20,.006),mid=vec3(.80,.292,.010),thin=vec3(.88,.37,.038);
  vec3 col=mix(thin,mid,smoothstep(.0,.5,thick));col=mix(col,deep,smoothstep(.72,1.05,thick)*.55);
  float key=max(dot(n,normalize(vec3(-.45,-.62,.64))),0.);col*=mix(vec3(.46,.36,.30),vec3(1.32),key);
  col+=vec3(.46,.24,.02)*pow(max(dot(n,normalize(vec3(.55,.6,.42))),0.),2.)*.55; // light leaking through from below
  // flecks of spice and seed, carried down with the flow
  vec2 g=q*vec2(.155,.13)+vec2(0,-t*.030);vec2 id=floor(g);float hs=h2(id);vec2 fc=fract(g)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.55;float an=hs*6.28;fc=mat2(cos(an),-sin(an),sin(an),cos(an))*fc;
  float fl=1.-smoothstep(.06,.13,length(fc*vec2(1.,1.9)));if(hs>.86)col=mix(col,hs>.955?vec3(.90,.62,.22):vec3(.30,.10,.012),fl*.62*smoothstep(.25,.7,thick));
  // what the wet surface mirrors: a tall window up on the left, a strip light on the right, a dim room
  vec2 R=r.xy/(r.z+1.);float win=box(R,vec2(-.30,-.26),vec2(.115,.40),.035);win*=1.-.7*box(R,vec2(-.30,-.30),vec2(.3,.010),.010);
  float strip=box(R,vec2(.52,-.02),vec2(.028,.30),.03),sky=smoothstep(.2,-.8,R.y);
  vec3 env=vec3(1.,.95,.88)*win*8.+vec3(1.,.80,.62)*strip*5.+vec3(.5,.36,.18)*sky*.35;
  col+=env*(fres*.8+.022);
  col=col/(1.+col*.16);col=pow(clamp(col,0.,1.),vec3(1./2.2));
  o=vec4(mix(vec3(.16,.012,0.)*.55,col,1.)*a+vec3(.16,.012,0.)*sh*.55*(1.-a),a+sh*(1.-a));
}`;
export function createDrip(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['px', 'dpr', 't', 'go', 'unit'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  return {
    size() { const r = Math.min(devicePixelRatio || 1, 2.25), w = canvas.clientWidth, h = canvas.clientHeight; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u.px, canvas.width, canvas.height); gl.uniform1f(u.dpr, r); gl.uniform1f(u.unit, Math.max(.62, Math.min(1.5, h / 330))); },
    draw(go, t) { gl.uniform1f(u.go, go); gl.uniform1f(u.t, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  };
}
