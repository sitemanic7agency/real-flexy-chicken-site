// The two things on the page you swipe: the review cards and the menu. Fingers use the browser's own scrolling;
// a mouse can drag, and buttons and arrow keys move one step.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function dragging(el, onEnd) {
  let from = null, far = false, v = 0;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('button,a')) return; from = { x: e.clientX, left: el.scrollLeft }; far = false; v = 0; });
  addEventListener('pointermove', (e) => { if (!from) return; const d = e.clientX - from.x; if (!far && Math.abs(d) < 5) return; far = true; el.classList.add('drag', 'run'); v = v * .7 + e.movementX * .3; el.scrollLeft = from.left - d; });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (!from) return; const start = from.left; from = null; if (far) onEnd(v, start); });
  el.addEventListener('dragstart', (e) => e.preventDefault());
}

// Cards: css decides how many fit (one to four) and makes them fill the row exactly, so a resting row never shows half a card.
export function swiper(el, arrows, motion) {
  const cards = [...el.children], n = cards.length, step = () => cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left, fit = () => Math.max(1, Math.round(el.clientWidth / step())), last = () => n - fit();
  let cur = 0, idle = 0;
  const mark = () => { arrows[0].disabled = cur <= 0; arrows[1].disabled = cur >= last(); arrows.forEach((b) => { b.style.opacity = b.disabled ? .35 : 1; }); };
  const go = (i, smooth = motion) => { cur = clamp(i, 0, last()); el.scrollTo({ left: cur * step(), behavior: smooth ? 'smooth' : 'instant' }); mark(); };
  arrows.forEach((b) => b.addEventListener('click', () => go(cur + b.dataset.rev * fit())));
  el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(cur + d); } });
  const rest = () => { if (el.classList.contains('drag')) return; const at = el.scrollLeft / step(); cur = clamp(Math.round(at), 0, last()); if (Math.abs(at - cur) > .01) go(cur); mark(); };
  el.addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(rest, 140); }, { passive: true });
  // another width can mean another number of cards: stay on the same first card, lined up again
  new ResizeObserver(() => go(cur, false)).observe(el);
  dragging(el, (v, start) => { const s = step(), d = (el.scrollLeft - start) / s, i = Math.round(start / s); go(Math.abs(d) < .12 ? i : d > 0 ? Math.max(i + 1, Math.round(el.scrollLeft / s)) : Math.min(i - 1, Math.round(el.scrollLeft / s))); setTimeout(() => el.classList.remove('drag', 'run'), motion ? 520 : 0); });
}

export function reel(sec, { motion, gsap, onScreen }) {
  const el = $('#reel', sec), slides = $$('.slide', el), ticks = $$('#dots button', sec), n = slides.length; let cur = -1, tween = null, to = 0;
  const parts = slides.map((s) => ({ s, a: $('.huge span', s), b: $$('.huge span', s)[1], food: $('.food', s) }));
  const paint = () => {
    const w = el.clientWidth || 1, p = el.scrollLeft / w, i = clamp(Math.round(p), 0, n - 1);
    if (i !== cur) {
      cur = i; const d = slides[i].dataset; sec.style.setProperty('--f', d.field); sec.style.setProperty('--ink', d.ink); sec.style.backgroundColor = d.field; sec.classList.toggle('pure', d.field === '#000000');
      ticks.forEach((b, k) => b.setAttribute('aria-current', k === i)); const t = ticks[i], row = t.parentNode; row.scrollTo({ left: t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2, behavior: motion ? 'smooth' : 'auto' });
      slides.forEach((s, k) => { s.inert = k !== i; s.classList.toggle('is', k === i); });
    }
    if (motion) parts.forEach((o, k) => { const d = k - p, near = Math.abs(d) < 1.05; o.s.style.visibility = near ? '' : 'hidden'; if (!near) return; o.a.style.transform = `translateX(${d * -46}%)`; o.b.style.transform = `translateX(${d * 30}%)`; o.food.style.transform = `translateX(${d * 26}%) rotate(${d * 38}deg) scale(${1 - Math.min(1, Math.abs(d)) * .16})`; });
  };
  // one step takes 380 ms, and a second tap does not wait for the first one to finish
  const go = (i) => {
    to = (i + n) % n; tween?.kill(); const x = to * el.clientWidth; if (!motion) { el.scrollLeft = x; paint(); return; }
    el.classList.add('run'); const o = { x: el.scrollLeft }; tween = gsap.to(o, { x, duration: Math.abs(x - o.x) > el.clientWidth * 1.5 ? .52 : .38, ease: 'power3.out', onUpdate() { el.scrollLeft = o.x; paint(); }, onComplete() { tween = null; el.scrollLeft = x; el.classList.remove('run'); } });
  };
  const stop = () => { if (tween) { tween.kill(); tween = null; el.classList.remove('run'); } };
  el.addEventListener('scroll', () => { if (!tween) { to = Math.round(el.scrollLeft / el.clientWidth); requestAnimationFrame(paint); } }, { passive: true }); el.addEventListener('touchstart', stop, { passive: true });
  addEventListener('resize', () => { stop(); el.scrollLeft = cur * el.clientWidth; paint(); });
  $$('[data-go]', sec).forEach((b) => b.addEventListener('click', () => go((tween ? to : cur) + +b.dataset.go))); ticks.forEach((b, i) => b.addEventListener('click', () => go(i)));
  el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go((tween ? to : cur) + d); } });
  dragging(el, (v, start) => { const i = Math.round(start / el.clientWidth), d = el.scrollLeft - start; el.classList.remove('drag'); go(clamp(Math.abs(d) > 40 ? i + Math.sign(d) : i, 0, n - 1)); });
  paint();
}
