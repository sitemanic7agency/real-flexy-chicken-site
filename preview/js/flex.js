// The letters flex. Anton, drawn as outlines whose middle can grow or shrink while the strokes keep their thickness,
// so a letter can stand 30 pixels or 800 pixels tall and still look like the same typeface.
import { CAP, GLYPHS } from './glyphs.js';

const parsed = {};
const glyph = (ch) => parsed[ch] ||= (() => {
  const [w, d, keep] = GLYPHS[ch] || GLYPHS[' '], cmds = [];
  d.replace(/([MLQCZ])([^MLQCZ]*)/g, (_, c, n) => { cmds.push([c, n.trim() ? n.trim().split(/\s+/).map(Number) : []]); });
  return { w, cmds, keep, fixed: keep.reduce((a, [p, q]) => a + q - p, 0) };
})();
const LEAST = .3; // the middle never gets thinner than this; below it the whole letter shrinks

// outline of one letter: x = left edge, u = pixels per font unit, h = height in pixels. The baseline is y = 0, up is negative
export function outline(ch, x, u, h) {
  const g = glyph(ch); if (!g.cmds.length) return '';
  const T = Math.max(1, h) / u, loose = CAP - g.fixed; let k = (T - g.fixed) / loose, q = 1;
  if (k < LEAST) { k = LEAST; q = T / (g.fixed + LEAST * loose); }
  const up = (y) => {
    if (y <= 0) return y * q; let at = 0, out = 0;
    for (const [a, b] of g.keep) { if (y <= a) return (out + (y - at) * k) * q; out += (a - at) * k; if (y <= b) return (out + y - a) * q; out += b - a; at = b; }
    return (out + y - at) * q;
  };
  let d = '';
  for (const [c, n] of g.cmds) { d += c; for (let i = 0; i < n.length; i += 2) d += (i ? ' ' : '') + (x + n[i] * u).toFixed(1) + ' ' + (-up(n[i + 1]) * u || 0).toFixed(1); }
  return d;
}
export const widthOf = (t) => [...t].reduce((a, c) => a + glyph(c).w, 0);

const NS = 'http://www.w3.org/2000/svg';
// A word made of flexing letters. fit(width) sets the size, set(i, height) or all(height) flexes it.
export class Word {
  constructor(host, text, cls = '') {
    this.text = [...text.toUpperCase()]; this.units = widthOf(this.text.join(''));
    const s = this.svg = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'fx ' + cls); s.setAttribute('aria-hidden', 'true');
    this.g = document.createElementNS(NS, 'g'); s.append(this.g);
    this.paths = this.text.map(() => { const p = document.createElementNS(NS, 'path'); this.g.append(p); return p; });
    this.h = this.text.map(() => -1); host.append(s);
  }
  fit(width, box = 0) { this.u = width / this.units; this.width = width; this.cap = CAP * this.u; let x = 0; this.x = this.text.map((c) => { const a = x; x += glyph(c).w * this.u; return a; }); this.w = this.text.map((c) => glyph(c).w * this.u); this.svg.setAttribute('width', Math.ceil(width)); if (box) this.base(box); this.h.fill(-1); return this; }
  base(px) { this.svg.setAttribute('height', Math.ceil(px)); this.g.setAttribute('transform', `translate(0 ${px})`); }
  set(i, h) { if (Math.abs(h - this.h[i]) < .15) return; this.h[i] = h; this.paths[i].setAttribute('d', outline(this.text[i], this.x[i], this.u, h)); }
  all(h) { for (let i = 0; i < this.text.length; i++) this.set(i, h); }
}
// one soft spring, used for everything that flexes
export class Spring {
  constructor(v = 0, k = 90, c = 15) { this.v = this.t = v; this.s = 0; this.k = k; this.c = c; }
  step(dt) { for (let n = Math.ceil(dt / .012), d = dt / n; n > 0; n--) { this.s += ((this.t - this.v) * this.k - this.s * this.c) * d; this.v += this.s * d; } if (Math.abs(this.t - this.v) < .05 && Math.abs(this.s) < .5) { this.v = this.t; this.s = 0; } return this.v; }
  get still() { return this.v === this.t && !this.s; }
  jump(v) { this.v = this.t = v; this.s = 0; }
}
