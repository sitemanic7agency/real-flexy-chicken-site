import { SHOP, ITEMS, FEEDS, RATE, PAY, canOrder } from './data.js';
import { createMove } from './move.js';
import { createTray } from './tray.js';
import { Word, Spring } from './flex.js';
import { susan } from './susan.js';
import { swiper, reel } from './swipe.js';
import { createDrip } from './drip.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, { gsap } = window;
let motion = root.classList.contains('motion') && !!gsap && !!window.Lenis;
if (motion && !document.createElement('canvas').getContext('webgl2')) motion = false; // the plain, stacked page
if (!motion) root.classList.remove('motion');
const move = createMove(motion);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const rand = (n) => 'R' + Math.round(n).toLocaleString('en-ZA').replace(/[,\u00a0]/g, ' ');
const phone = () => innerWidth <= 820 && !(innerHeight <= 480 && innerWidth >= 560); // upright phones and small tablets
const wa = (text) => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
const onScreen = (el, fn, margin = '0px') => new IntersectionObserver((e) => fn(e[e.length - 1].isIntersecting), { rootMargin: margin }).observe(el);
const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
const nowSA = () => { const d = new Date(); return (d.getUTCHours() * 60 + d.getUTCMinutes() + 120) % 1440; }; // South African time, in minutes
const openAt = (m) => m >= SHOP.open * 60 && m <= SHOP.lastOrder * 60; // can you still order? The kitchen itself closes at SHOP.close

const breathe = () => new Promise((ok) => setTimeout(ok, 0)); // lets a tap or a paint through between the sections below

// loops that nobody can see are paused, so the page rests and phones save battery
for (const s of $$('.belt,.delivery')) { s.classList.add('rest'); onScreen(s, (v) => s.classList.toggle('rest', !v), '100px 0px'); }

/* ---------- links inside the page ---------- */
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return; const el = document.getElementById(a.getAttribute('href').slice(1)); if (!el) return; e.preventDefault(); if (a.dataset.order !== undefined && count()) { drawer(true); return; } move.go(el, el.id === 'top' ? 0 : undefined); if (a.classList.contains('skip')) { el.tabIndex = -1; el.focus({ preventScroll: true }); } });

await breathe();
/* ---------- open or closed, and when the food would arrive ---------- */
{
  const tick = () => {
    if (!SHOP.dailyOrders) return; const m = nowSA(), open = openAt(m);
    $$('[data-status]').forEach((s) => { s.classList.toggle('shut', !open); $('[data-word]', s).textContent = open ? 'Open now' : m > SHOP.lastOrder * 60 ? 'Orders closed' : 'Closed'; $('.long', s).textContent = open ? ', last order 11 PM' : ', back at 8 AM'; });
    $('[data-eta]').textContent = open ? `Order now, eat by ${clock(m + SHOP.maxMinutes)}.` : m > SHOP.lastOrder * 60 ? 'Last order was at 11 PM. We are back at 8 AM.' : 'We open at 8 AM. Build your order now.';
  };
  tick(); setInterval(tick, 20000);
}

await breathe();
/* ---------- the tray ---------- */
const KEY = 'flexy-tray';
let bag = {};
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in s) if (ITEMS[k] && canOrder(k) && s[k] > 0) bag[k] = Math.min(20, s[k] | 0); } catch { /* a private window: start empty */ }
const count = () => Object.values(bag).reduce((a, b) => a + b, 0);
const food = () => Object.entries(bag).reduce((a, [k, q]) => a + ITEMS[k].price * q, 0);
const field = (n) => $(`#form [name=${n}]:checked`)?.value || '';
const ANY = SHOP.dailyOrders || SHOP.sauceOrders; // is anything for sale besides events?
const fee = () => (field('area') === 'Somewhere else' ? null : SHOP.delivery);

// what each thing on the tray is called when a screen reader or a message names it
const CALLED = { full: 'full chicken', half: 'half chicken', quarter: 'quarter chicken', burger: 'chicken burger', chips: 'chips', rolls: 'six rolls', pap: 'pap', slaw: 'coleslaw', salsa: 'salsa', sauce: 'Flexy sauce', coke: 'Coke', water: 'Flexy Water' };
const tray = createTray($('#tray'), {
  motion, gsap, names: (k) => CALLED[k],
  // taking something off: the item that is only that comes off first, else the meal it belongs to
  onRemove(kind) { const has = Object.keys(bag).filter((k) => ITEMS[k].on.includes(kind)), k = has.find((i) => ITEMS[i].on.length === 1) || has.at(-1); if (k) undoable(`${ITEMS[k].name} taken off`, () => change(k, -1)); },
  onMove(moved) { $('#tidy').hidden = !moved; }
});
let near = ANY; // the sample tray is laid out when you come close, not while the page opens
const drawTray = (added) => { if (!near) return; const want = {}; for (const [k, q] of Object.entries(ANY ? bag : FEEDS[2].bag)) for (const o of ITEMS[k].on) want[o] = (want[o] || 0) + q; tray.show(want, added ? ITEMS[added].on : []); $('#empty').classList.toggle('off', !ANY || !!count()); for (const id of ['clear', 'clear2']) $('#' + id).hidden = !count(); $('#trayhint').hidden = ANY && !count(); };

let shown = 0;
function total(to) {
  const el = $('#tot'); if (!motion || to === shown) { shown = to; el.textContent = rand(to); return; }
  const o = { v: shown }; shown = to; gsap.to(o, { v: to, duration: .6, ease: 'power2.out', overwrite: true, onUpdate: () => { el.textContent = rand(o.v); } });
}
function text() {
  const f = fee(), v = (id) => $('#' + id).value.trim(), L = ['*FLEXY CHICKEN ORDER*', ''];
  for (const [k, q] of Object.entries(bag)) L.push(`${q} x ${ITEMS[k].name}  ${rand(ITEMS[k].price * q)}`);
  L.push('', `Food: ${rand(food())}`, `Delivery: ${f === null ? 'please confirm' : rand(f) + ' (within 5 km)'}`, `*TOTAL: ${rand(food() + (f || 0))}${f === null ? ' + delivery' : ''}*`, '', `Name: ${v('cname')}`, `Deliver to: ${v('caddr')}, ${field('area')}`, ...(field('pay') ? [`Paying by: ${field('pay')}`] : []));
  if (PAY.find((p) => p.value === field('pay'))?.reference) L.push(`Payment reference: ${v('cname')}`);
  if (v('cnote')) L.push(`Note: ${v('cnote')}`);
  return L.join('\n');
}
function draw(added) {
  $$('.feed.dark button').forEach((b, i) => { const f = FEEDS[i].bag, on = Object.keys(f).length === Object.keys(bag).length && Object.entries(f).every(([k, q]) => bag[k] === q); b.classList.toggle('is', on); b.setAttribute('aria-pressed', on); });
  const ul = $('#lines'); ul.textContent = '';
  if (!count()) { const li = document.createElement('li'); li.className = 'none'; li.textContent = 'Nothing here yet. The chips are lonely.'; ul.append(li); }
  for (const [k, q] of Object.entries(bag)) {
    const li = document.createElement('li'), n = document.createElement('span'), w = document.createElement('span'), p = document.createElement('b'); n.textContent = ITEMS[k].name; w.className = 'q'; p.textContent = rand(ITEMS[k].price * q);
    for (const [d, i, l] of [[-1, 'remove', 'One less'], [0], [1, 'add', 'One more']]) {
      if (!d) { const s = document.createElement('span'); s.textContent = q; w.append(s); continue; }
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${l} ${ITEMS[k].name}`); b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`; b.addEventListener('click', () => change(k, d)); w.append(b);
    }
    li.append(n, w, p); ul.append(li);
    if (motion && k === added && q === 1) gsap.from(li, { height: 0, opacity: 0, duration: .48, ease: 'power2.out' });
  }
  $$('[data-qty]').forEach((o) => { o.textContent = bag[o.dataset.qty] || 0; });
  $$('[data-less]').forEach((b) => { b.disabled = !bag[b.dataset.less]; b.style.opacity = b.disabled && ANY ? .35 : ''; });
  $$('[data-bag]').forEach((b) => { b.hidden = !count(); b.textContent = count(); });
  const f = fee(), n = food(), all = n ? n + (f || 0) : 0; $('#fab').classList.toggle('full', !!n); root.classList.toggle('has', !!n); $('.receipt dl').hidden = !n; $('#fab').setAttribute('aria-label', n ? `View my order, ${count()} items, ${rand(all)}` : 'Open your order'); $$('[data-total]').forEach((e) => { e.textContent = rand(all); }); $('#send').firstElementChild.textContent = n ? 'Send my order on WhatsApp' : 'Pick some food first'; $('#sub').textContent = rand(n); $('#del').textContent = f === null ? 'We confirm' : rand(f); total(all);
  const next = count() && ['sa', 'ch', 'ck'].find((k) => canOrder(k) && !bag[k] && !(k === 'ch' && Object.keys(bag).some((m) => ITEMS[m].on.includes('chips')))), up = $('#upsell');
  up.hidden = !next;
  if (next) { up.dataset.add = next; up.textContent = ''; const im = new Image(); im.src = `img/${ITEMS[next].img}.webp`; im.alt = ''; const s = document.createElement('span'), b = document.createElement('b'); s.textContent = { sa: 'Take a bottle of the sauce too?', ch: 'Large chips with that?', ck: 'Something cold with that?' }[next]; b.textContent = '+ ' + rand(ITEMS[next].price); up.append(im, s, b); }
  $('#send').href = wa(text()); drawTray(added);
  try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* not saved, still works */ }
}
function change(k, d) { if (!canOrder(k)) return; bag[k] = clamp((bag[k] || 0) + d, 0, 20); if (!bag[k]) delete bag[k];
  // the order slip above gets longer; if you are past it, the page stays exactly where you are looking
  const later = $('#sauce'), top = later.getBoundingClientRect().top; draw(d > 0 ? k : '');
  if (top <= 0) { const by = later.getBoundingClientRect().top - top; if (Math.abs(by) > 1) { if (move.lenis) move.lenis.scrollTo(scrollY + by, { immediate: true, force: true }); else scrollBy(0, by); } }
}

if (!ANY) { const o = new IntersectionObserver((e) => { if (e.at(-1).isIntersecting) { o.disconnect(); near = true; drawTray(); } }, { rootMargin: '900px 0px' }); o.observe($('#order')); }

let toastT;
const toast = (t, undo) => { const e = $('#toast'), b = e.lastElementChild; e.firstElementChild.textContent = t; b.hidden = !undo; b.onclick = () => { e.classList.remove('on'); undo?.(); }; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), undo ? 6000 : 2200); };
// anything that takes food away can be taken back
const undoable = (label, act) => { const was = { ...bag }, spots = tray.spots(); act(); toast(label, () => { bag = was; tray.restore(spots); draw(); }); };
const clear = () => { undoable('Order cleared', () => { bag = {}; draw(); }); $('#sent').hidden || $('#edit').click(); };
$('#clear').addEventListener('click', clear); $('#clear2').addEventListener('click', clear); $('#tidy').addEventListener('click', () => tray.tidy());
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add],[data-less]'); if (!b) return;
  if (b.dataset.less) return change(b.dataset.less, -1);
  const k = b.dataset.add, it = ITEMS[k]; change(k, 1);
  if (b.closest('.order,.drawer')) return;
  noted(it); if (b.classList.contains('add')) said(b); else if (b.classList.contains('plus')) { b.classList.add('ok'); said(b, b.lastElementChild); }
});
// adding is quiet: the button says so for a second, and a small label shows next to the order button
let chipT; const noted = (it) => { const c = $('#chip'), im = c.firstElementChild; im.src = `img/${it.on[0]}.webp`; c.lastElementChild.textContent = `${it.name} added`; c.classList.add('on'); clearTimeout(chipT); chipT = setTimeout(() => c.classList.remove('on'), 1900); };
const said = (b, t = b.firstElementChild) => { b._was ||= t.textContent; b.style.minWidth = b.offsetWidth + 'px'; t.textContent = 'Added'; clearTimeout(b._t); b._t = setTimeout(() => { t.textContent = b._was; }, 1300); };

/* "How many are eating?" fills the tray in one tap */
$$('[data-feed]').forEach((b) => b.addEventListener('click', () => {
  const f = FEEDS[b.dataset.feed]; undoable(`${f.label}: tray filled`, () => { bag = { ...f.bag }; draw(); });
  if (!b.closest('.order')) move.go($('#order'));
}));

/* the order slip opens from anywhere. It is the same slip that sits next to the tray, carried over and back */
const drawer = (on) => {
  const d = $('#drawer'), form = $('#form'); if (d.classList.contains('on') === on) return;
  if (on) { drawer.from = document.activeElement; d.append(form); } d.classList.toggle('on', on); $('#shade').classList.toggle('on', on); d.inert = !on;
  for (const e of [$('main'), $('#bar'), $('body > footer'), $('#fab')]) e.inert = on;
  if (on) { move.lenis?.stop(); root.style.overflow = 'hidden'; $('#shut').focus({ preventScroll: true }); } else { move.lenis?.start(); root.style.overflow = ''; drawer.from?.focus?.({ preventScroll: true }); setTimeout(() => { if (!d.classList.contains('on')) $('#dock').append(form); }, motion ? 640 : 0); }
};
$('#fab').addEventListener('click', () => drawer(true)); $('#shut').addEventListener('click', () => drawer(false)); $('#shade').addEventListener('click', () => drawer(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape') drawer(false); });
$('#drawer').addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });

/* the form */
const areaHint = () => { $('#areahint').textContent = field('area') === 'Somewhere else' ? 'Send it anyway. We check the distance and confirm the fee first.' : 'R30 within 5 km. Up to 45 minutes.'; };
$('#form').addEventListener('input', (e) => { e.target.closest('.f')?.classList.remove('bad'); if (e.target.name === 'area') { areaHint(); draw(); } else $('#send').href = wa(text()); });
$('#form').addEventListener('submit', (e) => { e.preventDefault(); $('#send').click(); });
$('#send').addEventListener('click', (e) => {
  const err = $('#err'); err.textContent = '';
  if (!count()) { e.preventDefault(); drawer(false); setTimeout(() => move.go($('#menu')), 60); return; }
  let first; for (const id of ['cname', 'caddr']) { const i = $('#' + id), bad = !i.value.trim(); i.closest('.f').classList.toggle('bad', bad); i.setAttribute('aria-invalid', bad); if (bad && !first) first = i; }
  if (first) { e.preventDefault(); first.focus(); if (motion) gsap.fromTo('.f.bad input', { x: -6 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); return; }
  $('#send').href = wa(text()); $('#msg').textContent = text();
  setTimeout(() => { $('.paper').hidden = true; const s = $('#sent'); s.hidden = false; s.focus({ preventScroll: true }); if ($('#drawer').classList.contains('on')) $('#drawer').scrollTo({ top: 0, behavior: 'smooth' }); else move.go($('.receipt'), Math.max(0, move.topOf($('.receipt')) - 108)); if (motion) gsap.from(s, { clipPath: 'inset(0 0 100% 0)', duration: .8, ease: 'power2.out', clearProps: 'clipPath' }); }, 250);
});
$('#edit').addEventListener('click', () => { $('#sent').hidden = true; $('.paper').hidden = false; });
$('#copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#msg').textContent); toast('Message copied'); } catch { const s = getSelection(); s.selectAllChildren($('#msg')); toast('Selected. Now copy it'); } });
// keep what was typed if the page reloads, only in this tab
for (const id of ['cname', 'caddr', 'cnote']) { const i = $('#' + id); try { i.value ||= sessionStorage.getItem('flexy-' + id) || ''; } catch { /* fine */ } i.addEventListener('input', () => { try { sessionStorage.setItem('flexy-' + id, i.value); } catch { /* fine */ } }); }
draw();

await breathe();
/* ---------- header and round order button ---------- */
{
  let last = 0, inOrder = false; const bar = $('#bar'), fab = $('#fab');
  const ev = $('#evfab'), hide = new Set(); if (ev) for (const s of ['#plan', '.later', '#rate', '.last', 'body > footer']) onScreen($(s), (v) => { hide[v ? 'add' : 'delete'](s); f(); }, s === '#plan' ? '-30% 0px' : '0px');
  const next = $('#top').nextElementSibling; // on a phone the order bar stays away from the opening, which has buttons of its own
  const f = () => { const y = scrollY, end = next.getBoundingClientRect().top, past = end < innerHeight * .4; root.classList.toggle('past', past); ev?.classList.toggle('off', !past || !!hide.size); // past the opening the notice leaves, and the header moves up to the edge
    if (Math.abs(y - last) > 6 || !past) { bar.classList.toggle('up', innerWidth <= 820 && y > last && past); last = y; } fab.classList.toggle('off', inOrder || !count() || (phone() && !past)); if (inOrder) $('#chip').classList.remove('on'); };
  addEventListener('scroll', f, { passive: true }); document.addEventListener('click', () => setTimeout(f, 0)); onScreen($('#order'), (v) => { inOrder = v; f(); }, '-45% 0px');
  f();
}

await breathe();
/* ---------- the opening, and back to where you were ---------- */
{
  let own = false; for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { own = true; }, { once: true, passive: true });
  const kept = move.restore() && move.spot(), board = susan({ move, calm: !motion });
  // the page can still change height while it loads: settle on the same spot again
  const again = () => { if (kept && !own) { move.back(kept); board.snap(); } }; addEventListener('load', again); document.fonts?.ready.then(again);
  requestAnimationFrame(() => root.classList.remove('back'));
}
// on a phone the crew line starts on the owner. The arrows and one small sway show that there are more people on both sides
{ const line = $('.crewline ul'), boss = $('.boss', line), go = $$('[data-crew]');
  const mark = () => { const end = line.scrollWidth - line.clientWidth; go[0].classList.toggle('gone', line.scrollLeft < 12); go[1].classList.toggle('gone', line.scrollLeft > end - 12); };
  line.addEventListener('scroll', mark, { passive: true }); go.forEach((b) => b.addEventListener('click', () => line.scrollBy({ left: b.dataset.crew * line.clientWidth * .58, behavior: motion ? 'smooth' : 'auto' }))); setTimeout(mark, 300);
  if (motion) { const o = new IntersectionObserver((e) => { if (!e.at(-1).isIntersecting) return; o.disconnect(); if (line.scrollWidth > line.clientWidth + 40) for (const li of line.children) li.animate([{ translate: '0' }, { translate: '-34px', offset: .3 }, { translate: '26px', offset: .68 }, { translate: '0' }], { duration: 1500, delay: 250, easing: 'ease-in-out' }); }, { threshold: .7 }); o.observe(line); }
  const centre = () => { line.scrollLeft = boss.offsetLeft + boss.offsetWidth / 2 - line.clientWidth / 2; }; centre(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; centre(); } }); }

await breathe();
/* ---------- reviews and the menu both swipe ---------- */
swiper($('#cards'), $$('[data-rev]'), motion);
await breathe();
reel($('#menu'), { motion, gsap, onScreen });

let bottleStart = null; // set below, so the bottle can be made ready before you reach it
await breathe();
/* ---------- sauce: thick runs down from the top while the bottle swings across and turns twice ---------- */
{
  if ($('#shipsend')) $('#shipsend').href = wa('Hi Flexy! I would like Flexy sauce posted to me.\nBottles: \nTown: ');
  const sec = $('#sauce'), wet = $('#drips'); let drip = null; try { drip = createDrip(wet); drip?.size(); } catch (e) { console.warn(e); }
  if (!motion) { drip?.draw(1, 0); addEventListener('resize', () => { drip?.size(); drip?.draw(1, 0); }); }
  if (motion) {
    const cv = $('#bottle'), copy = $$('.sc', sec); let foot = 0; new ResizeObserver(() => { foot = copy[2].offsetHeight; }).observe(copy[2]);
    const at = [[-1, -.5, .2, .3], [.38, .47, .56, .65], [.75, .84, 2, 3]], behind = new Word($('#behind'), 'FLEXY'); let b = null, p = 0, on = false, drag = 0, vel = 0, down = null, started = false, was = '', ooze = 0;
    const size = () => { const f = $('#behind'); behind.fit(Math.min(f.clientWidth * .96, f.clientHeight * 1.5), f.clientHeight); b?.size(cv.clientWidth, cv.clientHeight, Math.min(devicePixelRatio || 1, 2)); drip?.size(); was = ''; }; size();
    const start = bottleStart = async () => {
      if (started) return; started = true;
      try { const m = await import('./bottle.js'); b = await m.createBottle(cv, { icon: 'img/v3-icon.svg', glass: 'img/glass.webp', lit: 'img/glass-lit.webp', box: [0, 0.53, 1, 0.38] }); size(); } catch (e) { console.warn(e); sec.classList.add('nogl'); }
    };
    let wakeBottle = null; onScreen(sec, (v) => { on = v; if (v) { start(); wakeBottle?.(); } }, '900px 0px'); addEventListener('resize', size);
    cv.addEventListener('pointerdown', (e) => { down = e.clientX; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', (e) => { if (down === null) return; vel = (e.clientX - down) * .011; drag += vel; down = e.clientX; });
    for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, () => { down = null; cv.style.cursor = ''; });
    let then = 0, raf = 0; const frame = (now) => {
      raf = on ? requestAnimationFrame(frame) : 0; if (!on || document.hidden) return;
      const vh = cv.parentNode.clientHeight, r = sec.getBoundingClientRect(), tp = clamp(-r.top / Math.max(1, r.height - vh)), en = 1 - clamp(r.top / vh), dt = clamp((now - then) / 1000, 0, .1); then = now; p += (tp - p) * (1 - Math.exp(-dt * 9));
      if (r.top > vh || r.bottom < 0) return;
      // the sauce keeps its own pace: it follows the scroll slowly, the way something thick would
      ooze += (clamp(en * .55 + p * .6) - ooze) * (1 - Math.exp(-dt * 1.7)); drip?.draw(ooze, now / 1000);
      if (down === null) { drag += vel; vel *= .94; drag += (Math.round(drag / (Math.PI * 2)) * Math.PI * 2 - drag) * .02; }
      copy.forEach((el, k) => { const [a, b, c, d] = at[k], o = (k ? 1 : ss(.4, .8, en)) * ss(a, b, p) * (1 - ss(c, d, p)); el.style.opacity = o; el.style.visibility = o > .01 ? 'visible' : 'hidden'; el.style.transform = `translateY(${(ss(a, b, p) - 1 + ss(c, d, p)) * -36}px)`; });
      behind.text.forEach((_, i) => behind.set(i, vh * (.5 + .22 * Math.sin(p * 4.6 - i * 1.05 + .6)) * (.35 + .65 * ss(0, .9, en)))); // the word stretches in a wave as the bottle turns
      if (!b) return;
      const P = phone(), spin = Math.PI * 2 * (ss(.12, .52, p) + ss(.52, .92, p)) + drag, W = cv.clientWidth, side = (P ? .05 : .2) * Math.cos(Math.PI * 2 * ss(.14, .88, p)), h = cv.clientHeight,
        // on a phone the bottle gets a little smaller for the last words, so its base stays clear of them
        tall = P ? Math.min(.47, .47 + (Math.min(.47, (h - foot - 46) / h - .1) - .47) * ss(.64, .78, p)) : .83, key = [spin, en, p, tall].map((n) => n.toFixed(4)).join(); if (key === was) return; was = key;
      b.draw({ x: side * W, y: ((1 - en) * -.5 + (P ? .4 - tall / 2 : -.045)) * h, tall: h * tall, spin: (1 - en) * 2.4 - spin, rot: -.1 * Math.cos(Math.PI * 2 * ss(.14, .88, p)) + .035 * Math.sin(p * 9) });
    }; wakeBottle = () => { if (!raf) raf = requestAnimationFrame(frame); }; wakeBottle();
  }
}

await breathe();
/* ---------- delivery: Umhlanga from the first order at 8 AM to the last at 11 PM, behind the words ---------- */
{
  const END = SHOP.lastOrder * 60, inp = $('#hour'), sec = $('#delivery'), dusk = $('.dusk'), night = $('.night'), beam = $('.beam'), sp = new Spring(0, 60, 15.5); let raf = 0, then = 0;
  const paint = (m) => { const h = m / 60, d = ss(15.5, 18, h), n = ss(18.3, 20, h); dusk.style.opacity = d; night.style.opacity = n; beam.style.opacity = n * .9; };
  const words = (v) => { $('#t0').textContent = clock(v); $('#t1').textContent = clock(v + SHOP.maxMinutes); inp.style.setProperty('--v', (v - 480) / (END - 480) * 100 + '%'); inp.setAttribute('aria-valuetext', `Order at ${clock(v)}, eat by ${clock(v + SHOP.maxMinutes)}`); };
  const loop = (now) => { paint(sp.step(clamp((now - then) / 1000, 0, .05))); then = now; raf = sp.still ? 0 : requestAnimationFrame(loop); };
  const set = (jump) => { const v = +inp.value; words(v); sp.t = v; if (jump || !motion) { sp.jump(v); paint(v); } else if (!raf) { then = performance.now(); raf = requestAnimationFrame(loop); } };
  const m = nowSA(), home = openAt(m) ? Math.min(END, Math.ceil(m / 5) * 5) : 1140; inp.value = home; set(true);
  inp.addEventListener('input', () => set());
}

await breathe();
/* ---------- events: the planner writes the message ---------- */
{
  const inp = $('#heads'), types = $$('#etype button'), day = $('#edate'), spot = $('#eplace'), wish = $$('#wish input'); let type = types[0].textContent;
  const set = () => { const v = +inp.value; $('#hn').textContent = v; $('#ht').textContent = rand(v * SHOP.eventPerHead); inp.style.setProperty('--v', (v - 20) / 4.8 + '%'); inp.setAttribute('aria-valuetext', `${v} people, ${rand(v * SHOP.eventPerHead)}`); $('#esend').href = wa(`Hi Flexy! I would like to book an event.\nType: ${type}\nPeople: ${v}\nEstimate: ${rand(v * SHOP.eventPerHead)} at R${SHOP.eventPerHead} a head\nDate: ${day.value ? new Date(day.value + 'T12:00').toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'not sure yet'}${spot.value.trim() ? `\nWhere: ${spot.value.trim()}` : ''}${wish.some((w) => w.checked) ? `\nOn the table: ${wish.filter((w) => w.checked).map((w) => w.value).join(', ')}` : ''}\n\nPlease send me a quote.`); };
  types.forEach((b) => b.addEventListener('click', () => { types.forEach((o) => o.setAttribute('aria-pressed', o === b)); type = b.textContent; set(); }));
  day.addEventListener('input', () => day.classList.toggle('set', !!day.value)); if (day.value) day.classList.add('set');
  day.min = new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
  for (const i of [inp, day, spot, ...wish]) i.addEventListener('input', set);
  set();
}

await breathe();
/* ---------- reviews: slap a sticker on the takeaway bag. Tap one, or drag it with a mouse ---------- */
{
  const sec = $('.slap'), bag = $('.sbag', sec), stk = $$('.stk', sec), form = $('#rform'), say = $('.say', sec), more = $('.more', sec); let cur = -1, spot = null, n = 0;
  const REST = [.64, .82]; // where a tapped sticker lands, as a share of the bag
  const place = (i) => { // moves sticker i from the sheet to its spot on the bag
    const a = stk[i].getBoundingClientRect(), b = bag.getBoundingClientRect(), v = $('svg', stk[i]).style, big = innerWidth >= 900 ? 1.4 : .95;
    v.setProperty('--x', b.left + b.width * spot[0] - a.left - a.width / 2 + 'px'); v.setProperty('--y', b.top + b.height * spot[1] - a.top - a.height / 2 + 'px'); v.setProperty('--k', big);
  };
  const home = (i) => { stk[i].classList.remove('on'); for (const p of ['--x', '--y', '--k']) $('svg', stk[i]).style.removeProperty(p); };
  const thud = () => { if (motion) bag.animate([{ transform: 'none' }, { transform: 'translateY(5px) rotate(1.4deg) scale(.985)' }, { transform: 'rotate(-.7deg)' }, { transform: 'none' }], { duration: 380, delay: 230, easing: 'cubic-bezier(.4,0,.2,1)' }); };
  const slapped = (v, src) => {
    n = v; $('input', stk[v - 1]).checked = true; say.textContent = RATE[v - 1]; more.classList.add('open');
    if (cur >= 0 && cur !== v - 1) home(cur); cur = v - 1; if (src === 'tap' || !spot) spot = REST; stk[cur].classList.add('on'); place(cur); thud();
  };
  addEventListener('resize', () => cur >= 0 && place(cur));
  stk.forEach((el, i) => {
    const v = $('svg', el).style; let x0, y0, bx, by, down = false, moved = false;
    el.addEventListener('pointerdown', (e) => { if (e.button || e.pointerType === 'touch') return; down = true; moved = false; el.setPointerCapture(e.pointerId); x0 = e.clientX; y0 = e.clientY; bx = parseFloat(v.getPropertyValue('--x')) || 0; by = parseFloat(v.getPropertyValue('--y')) || 0; });
    el.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (!moved && Math.hypot(dx, dy) < 7) return; if (!moved) { moved = true; el.classList.add('drag'); v.setProperty('--k', innerWidth >= 900 ? 1.4 : 1); } v.setProperty('--x', bx + dx + 'px'); v.setProperty('--y', by + dy + 'px'); });
    const end = (e) => {
      if (!down) return; down = false; if (!moved) return; el.classList.remove('drag');
      const b = bag.getBoundingClientRect(), a = el.getBoundingClientRect(), u = (a.left + a.width / 2 + parseFloat(v.getPropertyValue('--x')) - b.left) / b.width, w = (a.top + a.height / 2 + parseFloat(v.getPropertyValue('--y')) - b.top) / b.height;
      if (e.type === 'pointerup' && u > -.05 && u < 1.05 && w > .1 && w < 1.05) { spot = [clamp(u, .15, .85), clamp(w, .32, .86)]; slapped(i + 1, 'drag'); } else if (i === cur) place(i); else home(i);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }); el.addEventListener('dragstart', (e) => e.preventDefault());
  });
  stk.forEach((el, i) => $('input', el).addEventListener('change', () => slapped(i + 1, 'tap')));
  form.addEventListener('submit', (e) => { e.preventDefault(); $('#ratesend').click(); });
  $('#ratesend').addEventListener('click', (e) => {
    const t = $('#rtext').value.trim(), w = $('#rname').value.trim();
    e.currentTarget.href = wa([`*FLEXY REVIEW: ${n} out of 5, ${$('.vh', stk[n - 1]).textContent.split(',')[0]}*`, t, w && `From: ${w}`].filter(Boolean).join('\n')); say.textContent = 'WhatsApp is open with your review. Press send there.';
  });
}

await breathe();
/* ---------- the last word ---------- */
{
  const host = $('#hungry'), w = new Word(host, 'HUNGRY?');
  const size = () => { w.fit(Math.min(host.clientWidth, 1180), host.clientHeight); paint(p); }; let p = motion ? 0 : 1;
  const paint = (v) => { p = v; w.text.forEach((_, i) => w.set(i, host.clientHeight * (.3 + .7 * ss(0, 1, clamp(v * 1.7 - i * .1)) * (.74 + .26 * Math.sin(i * 1.9 + 1.2))))); };
  size(); addEventListener('resize', size); if (motion) {
    // the letters grow from when the section shows its first strip until its last line is on screen
    const sec = $('.last'), follow = () => { const r = sec.getBoundingClientRect(), v = clamp((innerHeight * .88 - r.top) / Math.max(1, r.height - innerHeight * .12)); if (v !== p) paint(v); };
    onScreen(sec, (v) => { removeEventListener('scroll', follow); follow(); if (v) addEventListener('scroll', follow, { passive: true }); }, '80px 0px');
  }
}

/* ---------- lazy loading: a photo is fetched when you are about a screen and a half away from it, so it is there when you arrive and never holds up the start ---------- */
{
  const near = (el, fn, far) => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: `${far}% 0px` }); o.observe(el); };
  const start = () => {
    for (const s of $$('main > :not(.susan)')) near(s, () => { s.classList.add('near'); for (const im of $$('img', s)) if (!im.closest('.reel,.line-up')) im.loading = 'eager'; }, 150);
    near($('.line-up'), () => $$('.line-up img').forEach((im) => { im.loading = 'eager'; }), 150);
    // the menu: the first two plates, then always the next one along
    const plates = $$('.reel img'), row = $('#reel'), some = () => { const k = Math.round(row.scrollLeft / (row.clientWidth || 1)); plates.forEach((im, i) => { if (Math.abs(i - k) < 2) im.loading = 'eager'; }); };
    near(row, () => { some(); row.addEventListener('scroll', some, { passive: true }); }, 150);
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
}

/* ---------- the colour behind Safari's address bar, and past the ends of the page: always the colour of what is next to it ---------- */
{
  const parts = $$('main > section, body > footer').map((el) => [el, el.matches('footer') ? '#000' : getComputedStyle(el).getPropertyValue('--edge').trim()]), menu = $('#menu'); let was = '', due = 0;
  const f = () => { due = 0; const h = innerHeight; let c = '#000'; for (const [el, edge] of parts) { const r = el.getBoundingClientRect(); if (r.top < h - 2 && r.bottom >= h - 2) { c = el === menu ? menu.style.getPropertyValue('--f') || edge : edge; break; } }
    if (c && c !== was) { was = c; root.style.backgroundColor = document.body.style.backgroundColor = c; } };
  const ask = () => { due ||= requestAnimationFrame(f); }; for (const e of ['scroll', 'resize']) addEventListener(e, ask, { passive: true }); $('#reel').addEventListener('scroll', ask, { passive: true }); f();
}
