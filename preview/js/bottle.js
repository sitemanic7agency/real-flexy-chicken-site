// The Flexy Sauce bottle. The glass is a studio render; only the label turns, wrapped live around it,
// so it looks like a photo from every side and stays light: two small pictures, no 3D library.
import { drawLabel } from './label.js';
import { picture } from './pic.js';

// the camera the glass was rendered with, in centimetres
const CAM = { D: 90, tilt: 4 * Math.PI / 180, mid: 9.55, span: 20.3, ratio: 620 / 1600, r: 2.525, z0: 1.75, z1: 8.75 };
const VS = `#version 300 es
in vec2 p;out vec2 uv;uniform vec2 px,at,size;uniform float rot;
void main(){uv=p;vec2 q=(p-.5)*size;float c=cos(rot),s=sin(rot);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+at;gl_Position=vec4(q/px*2.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D glass,lit,label;uniform float spin;uniform vec4 box;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
  vec4 g=texture(glass,vec2(uv.x,1.-uv.y));vec3 col=lin(g.rgb);
  // follow the line of sight to the label and read the ink there
  float x=(uv.x-.5)*${(CAM.span * CAM.ratio).toFixed(4)},y=(uv.y-.5)*${CAM.span.toFixed(4)};
  const float ct=${Math.cos(CAM.tilt).toFixed(6)},st=${Math.sin(CAM.tilt).toFixed(6)},D=${CAM.D.toFixed(1)},R=${CAM.r.toFixed(4)};
  vec3 C=vec3(0.,-D*ct,${CAM.mid.toFixed(2)}+D*st),d=vec3(x,D*ct+y*st,-D*st+y*ct);
  float a=dot(d.xy,d.xy),b=dot(C.xy,d.xy),q=b*b-a*(dot(C.xy,C.xy)-R*R);
  if(q>0.){
    vec3 h=C+d*((-b-sqrt(q))/a);float v=(h.z-${CAM.z0.toFixed(2)})/${(CAM.z1 - CAM.z0).toFixed(2)},e=fwidth(v);
    float m=smoothstep(-e,e,v)*smoothstep(-e,e,1.-v)*smoothstep(0.,.35,sqrt(q));
    if(m>0.){float t=atan(h.x,-h.y)/6.2831853+.5+spin/6.2831853;
      vec2 w=vec2(t,1.-v);
      vec2 dx=dFdx(h.xy),dy=dFdy(h.xy);float gu=max(length(dx),length(dy))/(6.2831853*R);
      vec3 ink=lin(textureGrad(label,w,vec2(gu,0.)*.8,vec2(0.,e*.5)*.8).rgb),li=lin(texture(lit,(vec2(uv.x,1.-uv.y)-box.xy)/box.zw).rgb);
      col+=ink*li*1.12*m;}
  }
  o=vec4(pow(min(col,1.),vec3(1./2.2))*g.a,g.a);
}`;
const load = (src) => picture(src, { premultiplyAlpha: 'none' }), pause = () => new Promise((ok) => setTimeout(ok, 0));

export async function createBottle(canvas, { icon, glass, lit, box }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error('no WebGL2');
  const [G, T, L] = await Promise.all([load(glass), load(lit), drawLabel(icon)]); await pause();
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = (n) => gl.getUniformLocation(pr, n), u = { px: U('px'), at: U('at'), size: U('size'), rot: U('rot'), spin: U('spin') };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  for (const [i, [im, name, mip, wrap]] of [[G, 'glass', true, false], [T, 'lit', false, false], [L, 'label', true, true]].entries()) {
    await pause();
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    if (an && wrap) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.uniform1i(U(name), i);
  }
  gl.uniform4fv(U('box'), box); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  let W = 1, H = 1;
  return {
    size(w, h, dpr = 1) { W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u.px, w, h); },
    // x, y: from the middle, in CSS pixels, y up. tall: bottle height in CSS pixels. spin and rot in radians
    draw({ x = 0, y = 0, tall = H * .9, spin = 0, rot = 0 }) {
      const h = tall * CAM.span / 19.1; gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.at, x, y); gl.uniform2f(u.size, h * CAM.ratio, h); gl.uniform1f(u.rot, rot); gl.uniform1f(u.spin, spin); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
