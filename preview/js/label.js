// The Flexy bottle label ("House No. 01"), drawn once and wrapped around the glass.
import { picture } from './pic.js';
const RED = '#BE1C07', BONE = '#FFFFFF', FLAME = '#F8B929';
const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function drawLabel(iconUrl, water = false) {
  await Promise.all([document.fonts.load('80px Anton'), document.fonts.load('700 30px Figtree'), document.fonts.load('500 30px Figtree')]);
  if (!water) return picture('img/label.webp', { resizeWidth: 2048, resizeHeight: 904, premultiplyAlpha: 'none' });
  const icon = await loadImage(iconUrl), W = 2048, H = 904, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), M = W / 2;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const caps = (t, x, y, size, col, sp) => { g.font = `700 ${size}px Figtree`; g.fillStyle = col; g.letterSpacing = sp + 'px'; g.fillText(t, x + sp / 2, y); g.letterSpacing = '0px'; };
  // two thin rules run all the way round
  g.fillStyle = BONE; g.fillRect(0, 26, W, 5); g.fillRect(0, H - 31, W, 5);
  // front
  g.textAlign = 'center';
  g.drawImage(icon, M - 128, 74, 256, 256);
  g.fillStyle = BONE; g.font = '276px Anton'; g.fillText('FLEXY', M, 632);
  caps(water ? 'WATER' : 'SAUCE', M, 720, 66, BONE, 34);
  caps(water ? 'STILL, ICE COLD' : 'NO. 01, THE HOUSE SAUCE', M, 812, water ? 34 : 29, FLAME, 4);
  // red bands with the volume and the line
  const band = (x, t, size) => { g.fillStyle = RED; g.fillRect(x, 31, 178, H - 62); g.save(); g.translate(x + 92, H / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillStyle = BONE; g.font = `${size}px Anton`; g.fillText(t, 0, 6); g.restore(); };
  band(1478, water ? '500 ML' : '125 ML', 124); band(392, water ? 'ICE COLD' : 'FLAME FIRST', 112);
  // back copy
  g.textAlign = 'left';
  caps('MADE IN UMHLANGA', 1716, 300, 27, FLAME, 1);
  g.font = '500 34px Figtree'; g.fillStyle = BONE;
  (water ? ['KwaZulu-Natal.', 'For everyone', 'who asked for', 'extra sauce.'] : ['KwaZulu-Natal.', 'For everything', 'we grill, and', 'everything', 'you cook.']).forEach((l, i) => g.fillText(l, 1716, 362 + i * 48));
  g.drawImage(icon, 70, 330, 244, 244);
  return c;
}
