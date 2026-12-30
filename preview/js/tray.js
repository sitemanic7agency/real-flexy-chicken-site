// The wooden tray: where food lands, how it is arranged, and dragging it around.
// Places are in centimetres on the tray floor: x from left to right, y from the front edge to the back.
// The tray picture was made with one camera; the same camera places the food, so everything sits on the wood.
const CAM = { D: 420, s: Math.sin(50 * Math.PI / 180), c: Math.cos(50 * Math.PI / 180), wide: 60, ratio: 1280 / 1800 };
const FLOOR = { x: 20.4, y0: -15.4, y1: 15.2 };
export const place = (x, y) => { const d = CAM.D + y * CAM.c, k = CAM.D / d; return { left: 50 + x * k / CAM.wide * 100, top: 50 - y * CAM.s * k / (CAM.wide * CAM.ratio) * 100, k }; };
const floor = (left, top) => { // the way back: from a point on the picture to the floor
  const u = (left - 50) / 100 * CAM.wide, v = (50 - top) / 100 * CAM.wide * CAM.ratio, y = v * CAM.D / (CAM.s * CAM.D - v * CAM.c), k = CAM.D / (CAM.D + y * CAM.c); return [u / k, y];
};

// w: picture width in cm. max: bottles and bowls keep their real size when the tray is nearly empty. tall: stands at the back. ax, ay: the point of the picture that touches the wood. rx, ry: room it needs. at: its seat at a full table, laid out the way Flexy's own photos are: bowls down the left, chips and rolls leaning on the chicken, bottles at the back. turn: a few degrees, so nothing looks lined up
export const FOOD = {
  full: {w: 21.02, ar: 1.0416, ax: 0.4931, ay: 0.645, hit: [0.002, -0.001, 0.985, 0.977], rx: 10.4, ry: 10.4, at: [-1.5, 0.6], turn: -7},
  half: {w: 21.14, ar: 2.015, ax: 0.4975, ay: 0.5075, hit: [0.002, -0.001, 0.989, 0.915], rx: 10.2, ry: 5.4, at: [9.6, 3.4], turn: 8},
  quarter: {w: 15.48, ar: 1.5051, ax: 0.4212, ay: 0.4464, hit: [0.002, 0.002, 0.933, 0.886], rx: 6.8, ry: 5.4, at: [-3, -10.6], turn: -10},
  burger: {w: 14.48, ar: 1.184, ax: 0.3312, ay: 0.5948, hit: [0.002, 0.002, 0.702, 0.84], rx: 5.2, ry: 4.6, at: [14.6, 9.2]},
  chips: {w: 14.16, ar: 1.4026, ax: 0.4954, ay: 0.4312, hit: [-0.0, 0.001, 0.988, 0.928], rx: 7.2, ry: 5.6, at: [9.8, -7], turn: 14},
  rolls: {w: 12.79, ar: 0.9663, ax: 0.4825, ay: 0.5496, hit: [0.001, 0.001, 0.962, 0.875], rx: 6.4, ry: 5.6, at: [12.6, 6.4], turn: -9},
  pap: {w: 12.08, ar: 1.0526, ax: 0.4957, ay: 0.5584, hit: [0.001, 0.0, 0.989, 0.935], rx: 5.4, ry: 4.9, at: [-14.6, -9.8], max: 1.08},
  slaw: {w: 13.09, ar: 1.0473, ax: 0.408, ay: 0.5182, hit: [0.0, 0.0, 0.816, 0.796], rx: 6, ry: 5.4, at: [-14.4, 7.4], max: 1.08},
  salsa: {w: 13.09, ar: 1.0549, ax: 0.408, ay: 0.5147, hit: [0.0, 0.0, 0.816, 0.795], rx: 6, ry: 5.4, at: [-15.2, -5.2], max: 1.08},
  sauce: {w: 12.5, ar: 0.6762, ax: 0.2056, ay: 0.7217, hit: [0.001, 0.0, 0.409, 0.817], rx: 2.9, ry: 2.9, at: [-4.6, 14], max: 1.02, tall: 1},
  coke: {w: 15.18, ar: 0.7229, ax: 0.2156, ay: 0.7209, hit: [0.001, 0.0, 0.43, 0.81], rx: 3.8, ry: 3.6, at: [3.6, 14], max: 0.94, tall: 1},
  water: {w: 12.46, ar: 0.7085, ax: 0.204, ay: 0.7082, hit: [0.0, 0.0, 0.408, 0.808], rx: 3, ry: 3, at: [9.4, 14], max: 1, tall: 1}
};

// food on a real board touches and overlaps a little: 1 would keep everything apart
const CLOSE = .8;
// A good-looking table for any mix of food: start from the full-table seats, pull in, make room, centre.
export function arrange(kinds, fixed = {}) {
  const n = kinds.length, area = kinds.reduce((a, k) => a + Math.PI * FOOD[k].rx * FOOD[k].ry, 0), size = Math.max(.8, Math.min(1.22, Math.sqrt(1000 / Math.max(1, area)))), pull = Math.min(1, .34 + n * .075);
  const solo = kinds.every((k) => FOOD[k].tall); // only bottles: they stand in the middle
  const P = kinds.map((k) => { const f = FOOD[k], own = fixed[k]; return own ? { k, x: own[0], y: own[1], own: true, f } : { k, x: f.at[0] * pull, y: f.at[1] * (!f.tall ? pull : solo ? .1 : Math.min(1, pull + .4)), f }; });
  const keep = (p) => { const rx = p.f.rx * size * .92, y0 = FLOOR.y0 + p.f.ry * size * .85, y1 = FLOOR.y1 - p.f.ry * size * .7; p.x = Math.max(-FLOOR.x + rx, Math.min(FLOOR.x - rx, p.x)); p.y = Math.max(y0, Math.min(y1, p.y)); };
  for (let t = 0; t < 140; t++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = P[i], b = P[j], gx = (a.f.rx + b.f.rx) * size * CLOSE, gy = (a.f.ry + b.f.ry) * size * CLOSE, dx = (b.x - a.x) / gx || .01, dy = a.f.tall && b.f.tall ? 0 : (b.y - a.y) / gy || .01, d = Math.hypot(dx, dy);
      if (d < 1) { const m = (1 - d) * .5 / d, wa = a.own ? 0 : b.own ? 1 : b.f.rx * b.f.ry / (a.f.rx * a.f.ry + b.f.rx * b.f.ry), wb = b.own ? 0 : 1 - wa; a.x -= dx * gx * m * wa; b.x += dx * gx * m * wb; if (!a.f.tall) a.y -= dy * gy * m * wa; if (!b.f.tall) b.y += dy * gy * m * wb; }
    }
    if (t < 90 && !P.some((p) => p.own)) { const flat = P.filter((p) => !p.f.tall), mid = (list, k, r) => list.length ? (Math.min(...list.map((p) => p[k] - p.f[r] * size)) + Math.max(...list.map((p) => p[k] + p.f[r] * size))) / 2 : 0, mx = mid(P, 'x', 'rx'), my = mid(flat, 'y', 'ry') + (flat.length < n ? 3 : 1); for (const p of P) { p.x -= mx * .16; if (!p.f.tall) p.y -= my * .16; } }
    P.forEach((p) => p.own || keep(p));
  }
  return { size, spots: Object.fromEntries(P.map((p) => [p.k, [p.x, p.y]])) };
}

export function createTray(el, { motion, gsap, onRemove, onMove, names }) {
  const KEY = 'flexy-tray-spots', bits = new Map(), off = el.querySelector('.off1'); let own = {}, size = 1, picked = null, held = false;
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in s) if (FOOD[k] && Array.isArray(s[k]) && s[k].every(Number.isFinite)) own[k] = s[k]; } catch { /* start tidy */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(own)); } catch { /* not kept */ } onMove(Object.keys(own).some((k) => bits.has(k))); };
  const seat = (b, x, y, soft) => {
    b.x = x; b.y = y; const p = place(x, y), f = b.f, w = f.w * Math.min(size, f.max || 9) * p.k / CAM.wide * 100;
    b.el.style.zIndex = 10 + Math.round((20 - y) * 8); b.el.classList.toggle('soft', !!soft);
    b.el.style.width = w + '%'; b.el.style.left = p.left + '%'; b.el.style.top = p.top + '%'; if (picked === b) tag();
  };
  const tag = () => { const r = el.getBoundingClientRect(), q = picked.el.lastElementChild.getBoundingClientRect(); off.style.left = q.left - r.left + q.width * .84 + 'px'; off.style.top = q.top - r.top + q.height * .16 + 'px'; };
  const pick = (b) => { if (picked && picked !== b) picked.el.classList.remove('on'); picked = b; off.hidden = !b; if (b) { b.el.classList.add('on'); off.setAttribute('aria-label', `Take ${names(b.k)} off the tray`); setTimeout(() => picked === b && tag(), 0); } };
  const limit = (b, x, y) => [Math.max(-FLOOR.x + b.f.rx * size * .5, Math.min(FLOOR.x - b.f.rx * size * .5, x)), Math.max(FLOOR.y0 + b.f.ry * size * .5, Math.min(FLOOR.y1 - 1, y))];
  const make = (k) => {
    const b = { k, f: FOOD[k], el: document.createElement('button') }, e = b.el; e.type = 'button'; e.className = 'bit'; e.dataset.kind = k;
    const im = new Image(); im.src = `img/t-${k}.webp`; im.alt = ''; im.draggable = false; im.style.cssText = `left:${-b.f.ax * 100}%;top:${-b.f.ay * 100}%;transform-origin:${b.f.ax * 100}% ${b.f.ay * 100}%;--turn:${b.f.turn || 0}deg`; e.style.aspectRatio = b.f.ar;
    const hit = document.createElement('i'); const [l, t, r, d] = b.f.hit; hit.style.cssText = `left:${(l - b.f.ax) * 100}%;top:${(t - b.f.ay) * 100}%;width:${(r - l) * 100}%;height:${(d - t) * 100}%`; const em = document.createElement('em'); hit.append(em); e.append(im, hit); b.em = em; b.im = im;
    let from = null;
    hit.addEventListener('pointerdown', (ev) => { if (ev.button) return; const r = el.getBoundingClientRect(), p = place(b.x, b.y); from = { dx: ev.clientX - r.left - p.left / 100 * r.width, dy: ev.clientY - r.top - p.top / 100 * r.height, x: ev.clientX, y: ev.clientY, moved: false }; hit.setPointerCapture(ev.pointerId); held = true; pick(b); });
    hit.addEventListener('pointermove', (ev) => {
      if (!from) return; if (!from.moved && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 5) return; if (!from.moved) { from.moved = true; e.classList.add('up'); off.hidden = true; }
      const r = el.getBoundingClientRect(), [x, y] = limit(b, ...floor((ev.clientX - from.dx - r.left) / r.width * 100, (ev.clientY - from.dy - r.top) / r.height * 100)); own[k] = [x, y]; seat(b, x, y); off.hidden = true;
    });
    for (const x of ['pointerup', 'pointercancel']) hit.addEventListener(x, () => { if (!from) return; if (from.moved) { save(); e.classList.remove('up'); off.hidden = picked !== b; if (picked === b) tag(); } from = null; held = false; });
    e.addEventListener('focus', () => pick(b));
    e.addEventListener('keydown', (ev) => {
      const d = { ArrowLeft: [-1.2, 0], ArrowRight: [1.2, 0], ArrowUp: [0, 1.2], ArrowDown: [0, -1.2] }[ev.key];
      if (d) { ev.preventDefault(); const [x, y] = limit(b, b.x + d[0], b.y + d[1]); own[k] = [x, y]; seat(b, x, y, true); save(); } else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); onRemove(k); }
    });
    return b;
  };
  off.addEventListener('click', () => picked && onRemove(picked.k));
  document.addEventListener('pointerdown', (e) => { if (picked && !e.target.closest('.bit,.off1')) pick(null); });
  addEventListener('resize', () => picked && tag());
  return {
    pictures: Object.keys(FOOD).map((k) => `img/t-${k}.webp`),
    // want: { full: 1, chips: 2 }
    show(want, added = []) {
      const kinds = Object.keys(FOOD).filter((k) => want[k]);
      for (const [k, b] of bits) if (!want[k]) { bits.delete(k); if (picked === b) pick(null); delete own[k]; b.el.disabled = true; if (motion) gsap.to(b.im, { opacity: 0, y: -8, duration: .3, ease: 'power1.in', onComplete: () => b.el.remove() }); else b.el.remove(); }
      const set = arrange(kinds, own); size = set.size;
      for (const k of kinds) {
        let b = bits.get(k); const fresh = !b; if (fresh) { b = make(k); bits.set(k, b); el.append(b.el); }
        seat(b, ...set.spots[k], !fresh); b.em.textContent = '×' + want[k]; b.em.hidden = want[k] < 2;
        b.el.setAttribute('aria-label', `${want[k]} ${names(k)} on your tray. Drag it, or use the arrow keys, to move it.`);
        if (motion && (fresh || added.includes(k))) gsap.fromTo(b.im, { y: fresh ? -16 : -6, opacity: fresh ? 0 : 1 }, { y: 0, opacity: 1, duration: fresh ? .6 : .45, ease: 'power2.out', overwrite: 'auto' });
      }
      save();
    },
    tidy() { own = {}; pick(null); const set = arrange([...Object.keys(FOOD)].filter((k) => bits.has(k))); size = set.size; for (const [k, b] of bits) seat(b, ...set.spots[k], true); save(); },
    spots: () => ({ ...own }), restore(s) { own = { ...s }; }
  };
}
