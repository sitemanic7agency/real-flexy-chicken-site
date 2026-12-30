import { CAP, GLYPHS } from './glyphs.js';
// The Lazy Susan in the opening: half of a round wooden board. Scrolling turns it, one dish at a time. The dishes are in DISHES (data.js), their pictures and words are written into the page by build.mjs.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
// n stops with a rest at each one: 0..n-1, holding still for part of the way
const stops = (p, n, rest) => { const x = p * (n - 1), i = Math.min(n - 2, Math.floor(x)); return i + ease(clamp((x - i - rest / 2) / (1 - rest))); };
// Each dish sits half a turn after the last one, so only the front one is ever on the half you can see.
const TURN = 180;
// The board has weight: it eases into a turn, never goes much faster than SPEED, and settles on a whole dish when the scrolling stops.
const SPEED = 2.7, SOFT = .2; // half turns a second; seconds to ease in and out

// A name along the rim, drawn as one outline. (Safari cuts letters off when text on a curve has a colour gradient.) s: letter size, 514: radius of the line it stands on
const wide = (w) => [...w].reduce((a, c) => a + GLYPHS[c][0], 0) / 2048;
function rim(w, s) {
  const u = s * .86 / CAP; let x = -[...w].reduce((a, c) => a + GLYPHS[c][0], 0) / 2, out = '';
  for (const ch of w) {
    const [g, d] = GLYPHS[ch], t = (x + g / 2) * u / 514, c = Math.cos(t), k = Math.sin(t); x += g;
    out += d.replace(/([MLQC])([^MLQCZ]*)/g, (_, m, n) => { const p = n.trim().split(/\s+/).map(Number); let r = m; for (let i = 0; i < p.length; i += 2) { const a = (p[i] - g / 2) * u, b = p[i + 1] * u + 514; r += `${i ? ' ' : ''}${(500 + a * c + b * k).toFixed(1)} ${(500 + a * k - b * c).toFixed(1)}`; } return r; });
  }
  return out;
}

export function susan({ move, calm }) {
  const sec = $('.susan'), pin = $('.pin', sec), copy = $('.copy', sec), box = $('.ground', sec), board = $('.wheel.deck', sec), names = $('.wheel.names', sec), fold = $('.fold', sec), say = $('#dish'), bar = $('#bar'), note = $('#note');
  const dishes = $$('.dish', board), words = $$('g', names), sh = dishes.map((d) => $('.sh', d)), go = $$('[data-turn]', sec), n = dishes.length;
  function fit() { // every name gets as large as the room around the rim allows, and slides along it to stay on screen
    const R = box.offsetWidth / 2, u = 500 / R, W = pin.clientWidth, H = fold.offsetHeight;
    const side = innerWidth > 820 || innerWidth > innerHeight, cx = box.offsetLeft + R, low = box.offsetTop + R - H; // low: how far the middle of the board is below the screen
    const cap = Math.max(40, Math.min(((H + low - R) - (side ? bar.offsetHeight + (note?.offsetHeight || 0) + 10 : copy.offsetTop + copy.offsetHeight + 18)) * u - 14, 260) / .86);
    const lens = words.map((g) => wide(g.dataset.word));
    words.forEach((g, i) => { const len = lens[i]; let s = cap, half, L, Rr;
      for (;; s -= 2) { const out = (514 + s * .86) / u; half = len * s / 1028; L = Math.min(Math.asin(Math.min(1, (cx - 14) / out)), Math.acos(Math.min(1, (low + 12) / R))); Rr = Math.asin(Math.min(1, (W - cx - 14) / out)); if (s < 32 || half * 2 <= L + Rr) break; }
      g.firstElementChild.setAttribute('d', rim(g.dataset.word, s));
      const lean = Math.min(Rr - half, Math.max(half - L, side ? -.42 : 0)); g.setAttribute('transform', `rotate(${i * TURN + lean * 180 / Math.PI} 500 500)`);
      const st = $('#dg' + i).children; st[0].setAttribute('offset', 514 / 700); st[1].setAttribute('offset', Math.min(1, (514 + s * .86) / 700)); });
    names.classList.add('fit');
  }
  let at = -1;
  function draw(x) {
    const a = -x * TURN; board.style.transform = names.style.transform = `rotate(${a}deg)`;
    dishes.forEach((d, i) => { const on = Math.abs(x - i) < .98; d.style.visibility = words[i].style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      // the sun stays put while the board turns, so the shadow keeps falling to the lower right
      const r = -(a + i * TURN) * Math.PI / 180, dx = 2, dy = 2.8; sh[i].style.transform = `translate(${dx * Math.cos(r) - dy * Math.sin(r)}%,${dx * Math.sin(r) + dy * Math.cos(r)}%)`; });
    const k = clamp(Math.round(x), 0, n - 1); if (k === at) return; if (at >= 0) say.textContent = dishes[k].dataset.name; at = k; dishes.forEach((d, i) => d.setAttribute('aria-hidden', i !== k)); go[0].disabled = !k;
  }
  let x = 0, v = 0, raf = 0, last = 0, moved = 0, want = null;
  const top = () => Math.round(sec.getBoundingClientRect().top + scrollY), len = () => sec.offsetHeight - pin.offsetHeight, where = () => clamp((scrollY - top()) / Math.max(1, len()));
  const snap = () => { v = 0; x = Math.round(where() * (n - 1)); draw(x); };
  function step(t) {
    raf = 0; if (sec.getBoundingClientRect().bottom <= 0) { want = null; if (x !== n - 1 || v) snap(); return; } // out of sight: nothing to turn
    if (move.busy) { snap(); return; } // behind the colour fade of a long jump
    const dt = Math.min(.05, Math.max(.004, (t - last) / 1000)); last = t;
    const still = t - moved > 120, s = stops(where(), n, .15), goal = want !== null ? want : still || calm ? Math.round(s) : s;
    const far = Math.abs(goal - x), max = SPEED * (1 + Math.max(0, far - 1) * 1.4), w = 2 / SOFT, e = 1 / (1 + w * dt + .48 * (w * dt) ** 2 + .235 * (w * dt) ** 3);
    const c = clamp(x - goal, -max * SOFT, max * SOFT), aim = x - c, q = (v + w * c) * dt; v = (v - w * q) * e; x = aim + (c + q) * e;
    if (calm) { x = goal; v = 0; }
    if (still && Math.abs(goal - x) < .0006 && Math.abs(v) < .004) { x = goal; v = 0; want = null; draw(x); return; }
    draw(x); raf = requestAnimationFrame(step);
  }
  const kick = () => { moved = performance.now(); if (!raf) { last = moved; raf = requestAnimationFrame(step); } };
  let seen = scrollY; // the slow tail of a scroll does not hold the board back: it settles as soon as the page has nearly stopped
  addEventListener('scroll', () => { const d = Math.abs(scrollY - seen), was = moved; seen = scrollY; kick(); if (d < 6) moved = was; }, { passive: true });
  addEventListener('resize', () => { fit(); kick(); });
  for (const e of ['wheel', 'touchmove']) addEventListener(e, () => { want = null; }, { passive: true });
  go.forEach((b) => b.addEventListener('click', () => {
    const k = clamp((want ?? Math.round(where() * (n - 1))) + +b.dataset.turn, 0, n); if (k === n) { move.go(sec.nextElementSibling); return; }
    want = k; const y = top() + len() * k / (n - 1); if (move.lenis) move.lenis.scrollTo(y, { duration: .9, easing: ease }); else scrollTo(0, y); kick();
  }));
  fit(); snap();
  // the other dishes load just after the first screen is up, or at the first touch of the page
  let asked = false; const rest = () => { if (asked) return; asked = true; $$('[data-src],[data-srcset]', board).forEach((m) => { if (m.dataset.src) m.src = m.dataset.src; else m.srcset = m.dataset.srcset; }); };
  for (const e of ['scroll', 'pointerdown', 'wheel', 'keydown', 'pointermove']) addEventListener(e, rest, { once: true, passive: true });
  const soon = () => setTimeout(rest, 700); if (document.readyState === 'complete') soon(); else addEventListener('load', soon);
  return { snap };
}
