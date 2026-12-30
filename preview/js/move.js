// Scrolling, page changes and "come back to where I was", all in one place.
const KEY = 'flexy-place', KEEP = 30 * 60000;
export const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createMove(motion) {
  const { gsap, Lenis } = window;
  const blocks = [...document.querySelectorAll('main > section, body > footer')], veil = document.getElementById('veil'), bar = document.getElementById('bar');
  try { history.scrollRestoration = 'manual'; } catch { /* the browser keeps its own way */ }
  let lenis = null, busy = false, frozen = 0;
  if (motion) {
    lenis = new Lenis({ lerp: .12, wheelMultiplier: .9, autoRaf: false, stopInertiaOnNavigate: true });
    gsap.ticker.lagSmoothing(0); gsap.ticker.sleep(); // it wakes by itself with the first animation
    // the smooth scroll only runs while something moves; a page at rest costs nothing
    let raf = 0, quiet = 0; const run = (t) => { lenis.raf(t); quiet = lenis.isScrolling ? 0 : quiet + 1; raf = quiet < 20 ? requestAnimationFrame(run) : 0; };
    const wake = () => { quiet = 0; if (!raf) { lenis.time = 0; raf = requestAnimationFrame(run); } }; // time 0: a glide after a rest starts at its beginning
    for (const k of ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown', 'scroll', 'resize']) addEventListener(k, wake, { passive: true, capture: true });
    const glide = lenis.scrollTo.bind(lenis); lenis.scrollTo = (...a) => { wake(); return glide(...a); };
  }
  const topOf = (el) => Math.round(el.getBoundingClientRect().top + scrollY);
  const put = (y) => { if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } else scrollTo(0, y); };

  // where the reader is: which section, and how far through it
  const stop = (el) => Math.max(0, topOf(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)); // where a link comes to rest: the navbar stays on larger screens, so the heading has to clear it
  const here = () => { const y = scrollY; let i = 0; blocks.forEach((b, k) => { if (topOf(b) <= y + 2) i = k; }); const r = blocks[i].getBoundingClientRect(); return { i, f: -r.top / r.height }; };
  const back = (p) => { const b = blocks[p.i]; if (b) put(Math.round(topOf(b) + p.f * b.getBoundingClientRect().height)); };
  let at = { i: 0, f: 0 }, timer = 0;
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ ...at, t: Date.now() })); } catch { /* not kept */ } };
  addEventListener('scroll', () => { if (performance.now() < frozen) return; at = here(); clearTimeout(timer); timer = setTimeout(save, 150); }, { passive: true });
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && save());

  // turning a phone or dragging the window keeps the same spot on screen
  let w = innerWidth, rt = 0;
  addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; const p = at; frozen = performance.now() + 320; back(p); clearTimeout(rt); rt = setTimeout(() => { back(p); frozen = 0; at = here(); }, 220); });

  const api = {
    lenis, topOf, back, spot: () => ({ ...at }), get busy() { return busy; },
    // on load: the spot you left, else the #section in the link, else the top
    restore() {
      let p = null; try { p = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* start at the top */ }
      const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (p && Date.now() - p.t < KEEP && (p.i || p.f > .01)) { at = { i: p.i, f: p.f }; back(at); return true; }
      if (el && el.id !== 'top') { put(stop(el)); at = here(); return true; }
      put(0); return false;
    },
    // near: glide there. far: a soft colour fade, so the page never races past five sections
    go(el, y0) {
      const y = y0 ?? stop(el);
      if (busy) return; const away = Math.abs(y - scrollY);
      if (!motion) { scrollTo(0, y); return; }
      if (away < innerHeight * 1.4 && el.id !== 'rate') { lenis.scrollTo(y, { duration: .9 + away / innerHeight * .3, easing: ease }); return; }
      busy = true; veil.style.background = getComputedStyle(el).getPropertyValue('--veil') || '#BE1C07'; veil.classList.add('on');
      setTimeout(async () => {
        put(y0 === undefined ? stop(el) : y);
        // the colour lifts once the pictures behind it are there, or after a sixth of a second
        const seen = [...el.querySelectorAll('img')].filter((im) => { const r = im.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
        await Promise.race([Promise.allSettled(seen.map((im) => { im.loading = 'eager'; return im.decode(); })), new Promise((ok) => setTimeout(ok, 160))]);
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.classList.toggle('up', innerWidth <= 820 && el.id !== 'top'); veil.classList.remove('on'); setTimeout(() => { busy = false; }, 120); }));
      }, 130);
    }
  };
  return api;
}
