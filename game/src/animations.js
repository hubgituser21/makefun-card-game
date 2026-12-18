// Motion: cards that slide between hand and sky (FLIP), a dealt hand that lands with weight,
// flips, snapped strings that fall, floating damage numbers, and the victory confetti of tiny kites.

let scale = 1;
let instant = false;

export function setStageScale(k) { scale = k || 1; }
export function setInstant(on) { instant = on; }
export const isInstant = () => instant;

export function wait(ms) {
  return instant ? Promise.resolve() : new Promise((r) => setTimeout(r, ms));
}

function rects(root) {
  const map = new Map();
  for (const el of root.querySelectorAll('.card[data-uid]')) map.set(el, el.getBoundingClientRect());
  return map;
}

/**
 * Change the table inside `mutate`, then slide every card from where it was to where it is now.
 * Cards that were not on the table before fly in from `enterFrom` (a point in page pixels), as if dealt.
 */
export function flipCards(root, mutate, { enterFrom = null, stagger = 70, duration = 420 } = {}) {
  const before = rects(root);
  mutate();
  if (instant) return Promise.resolve();
  const anims = [];
  let n = 0;
  for (const el of root.querySelectorAll('.card[data-uid]')) {
    const last = el.getBoundingClientRect();
    if (!last.width) continue;
    const first = before.get(el);
    if (first) {
      const dx = (first.left + first.width / 2 - (last.left + last.width / 2)) / scale;
      const dy = (first.top + first.height / 2 - (last.top + last.height / 2)) / scale;
      const s = first.width / last.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.01) continue;
      anims.push(el.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${s})` },
        { transform: 'translate(0, 0) scale(1)' },
      ], { duration, easing: 'cubic-bezier(.2,.9,.25,1.05)' }).finished.catch(() => {}));
    } else if (enterFrom) {
      const from = typeof enterFrom === 'function' ? enterFrom(el) : enterFrom;
      if (!from) continue;
      const dx = (from.x - (last.left + last.width / 2)) / scale;
      const dy = (from.y - (last.top + last.height / 2)) / scale;
      const delay = n++ * stagger;
      anims.push(el.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(-25deg) scale(0.6)`, opacity: 0.2 },
        { transform: 'translate(0, -24px) rotate(4deg) scale(1.05)', opacity: 1, offset: 0.8 },
        { transform: 'translate(0, 0) rotate(0) scale(1)', opacity: 1 },
      ], { duration: duration + 120, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }).finished.catch(() => {}));
    }
  }
  return Promise.all(anims);
}

/** Flip face-down cards face up, one after another. */
export async function revealCards(els, onEach) {
  for (const [i, el] of els.entries()) {
    el.classList.remove('down');
    if (onEach) onEach(i);
    await wait(140);
  }
  await wait(instant ? 0 : 300);
}

export function floatText(layer, x, y, text, cls = '') {
  const el = document.createElement('div');
  el.className = `float-text ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  if (instant) { el.classList.add('frozen'); return el; }
  el.animate([
    { transform: 'translate(-50%, 0) scale(0.6)', opacity: 0 },
    { transform: 'translate(-50%, -26px) scale(1.25)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -70px) scale(1)', opacity: 0 },
  ], { duration: 1400, easing: 'ease-out' }).finished.then(() => el.remove(), () => el.remove());
  return el;
}

/** A won sky: a banner sweeps across it. */
export function laneBanner(laneEl, text, cls) {
  const el = document.createElement('div');
  el.className = `lane-banner ${cls}`;
  el.innerHTML = text;
  laneEl.appendChild(el);
  if (instant) return el;
  el.animate([
    { transform: 'translate(-50%, -50%) scale(0.3) rotate(-8deg)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.15) rotate(-3deg)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%, -50%) scale(1) rotate(-3deg)', opacity: 1 },
  ], { duration: 520, easing: 'ease-out' });
  return el;
}

/** A string snaps: the kite shakes, then tumbles out of the sky. */
export function cutKite(el, dir = 1) {
  if (instant) return Promise.resolve();
  // The card goes back to the deck and may be drawn again later: once it has fallen,
  // take it off the table and clear the animation so it comes back looking whole.
  el.dataset.falling = '1';
  const fall = el.animate([
    { transform: 'translate(0,0) rotate(0)', opacity: 1, filter: 'none' },
    { transform: 'translate(-6px,0) rotate(-4deg)', offset: 0.08 },
    { transform: 'translate(6px,0) rotate(4deg)', offset: 0.16 },
    { transform: 'translate(0,-10px) rotate(0)', offset: 0.28, filter: 'grayscale(0.6)' },
    { transform: `translate(${dir * 120}px, 260px) rotate(${dir * 160}deg) scale(0.6)`, opacity: 0, filter: 'grayscale(1)' },
  ], { duration: 950, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
  return fall.finished.then(() => { el.remove(); fall.cancel(); delete el.dataset.falling; }, () => { delete el.dataset.falling; });
}

export function shake(el, strength = 8) {
  if (instant || !el) return;
  el.animate([
    { transform: 'translate(0,0)' }, { transform: `translate(${-strength}px, ${strength / 2}px)` },
    { transform: `translate(${strength}px, ${-strength / 2}px)` }, { transform: 'translate(0,0)' },
  ], { duration: 260 });
}

const CONFETTI_COLORS = ['#e0473a', '#2f86d6', '#3aa357', '#e9a722', '#f4f1de', '#ff8fb1'];

/**
 * Tiny paper kites raining down. With `frozenAt` (0..1) the animation is paused at that point,
 * which is how the screenshot scenes show a win mid-celebration.
 */
export function kiteConfetti(container, count = 70, seed = 3, frozenAt = null) {
  let s = seed;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-kite';
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const size = 10 + r() * 16;
    el.style.cssText = `left:${r() * 100}%;width:${size}px;height:${size * 1.3}px;--c:${color};--sway:${(r() - 0.5) * 160}px;--spin:${(r() - 0.5) * 720}deg;animation-duration:${3 + r() * 3}s;animation-delay:${-r() * 6}s`;
    if (frozenAt !== null) {
      el.style.animationPlayState = 'paused';
      el.style.animationDelay = `${-(frozenAt + r()) * 5}s`;
    }
    container.appendChild(el);
  }
}
