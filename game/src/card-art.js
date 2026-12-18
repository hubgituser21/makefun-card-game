// Card illustrations, painted with canvas at load time: every kite has its own frame shape,
// pattern and tail, coloured by its suit. Images are cached as data URLs per card id.
import { SUITS } from './suits.js';

const W = 240;
const H = 172;
const cache = new Map();

/** Body outline for each kite shape, drawn around (0,0) at unit size ~1. */
const SHAPES = {
  bird(c) { c.moveTo(0, -0.9); c.quadraticCurveTo(0.35, -0.3, 1.1, -0.35); c.quadraticCurveTo(0.6, 0.05, 0.25, 0.25); c.lineTo(0.18, 0.85); c.lineTo(0, 0.6); c.lineTo(-0.18, 0.85); c.lineTo(-0.25, 0.25); c.quadraticCurveTo(-0.6, 0.05, -1.1, -0.35); c.quadraticCurveTo(-0.35, -0.3, 0, -0.9); },
  delta(c) { c.moveTo(0, -0.95); c.lineTo(1.05, 0.55); c.quadraticCurveTo(0.5, 0.35, 0, 0.75); c.quadraticCurveTo(-0.5, 0.35, -1.05, 0.55); c.closePath(); },
  hawk(c) { c.moveTo(0, -0.85); c.lineTo(0.3, -0.45); c.lineTo(1.15, -0.55); c.lineTo(0.75, -0.1); c.lineTo(1.0, 0.1); c.lineTo(0.3, 0.2); c.lineTo(0.35, 0.9); c.lineTo(0, 0.7); c.lineTo(-0.35, 0.9); c.lineTo(-0.3, 0.2); c.lineTo(-1.0, 0.1); c.lineTo(-0.75, -0.1); c.lineTo(-1.15, -0.55); c.lineTo(-0.3, -0.45); c.closePath(); },
  dragon(c) { c.moveTo(0, -0.95); c.lineTo(0.35, -0.65); c.lineTo(0.95, -0.75); c.lineTo(0.7, -0.35); c.lineTo(1.15, -0.1); c.lineTo(0.55, 0.05); c.lineTo(0.75, 0.45); c.lineTo(0.2, 0.35); c.lineTo(0, 0.95); c.lineTo(-0.2, 0.35); c.lineTo(-0.75, 0.45); c.lineTo(-0.55, 0.05); c.lineTo(-1.15, -0.1); c.lineTo(-0.7, -0.35); c.lineTo(-0.95, -0.75); c.lineTo(-0.35, -0.65); c.closePath(); },
  fish(c) { c.moveTo(0, -0.95); c.bezierCurveTo(0.75, -0.6, 0.8, 0.2, 0.2, 0.5); c.lineTo(0.65, 0.95); c.lineTo(0, 0.7); c.lineTo(-0.65, 0.95); c.lineTo(-0.2, 0.5); c.bezierCurveTo(-0.8, 0.2, -0.75, -0.6, 0, -0.95); },
  ray(c) { c.moveTo(0, -0.75); c.bezierCurveTo(0.5, -0.7, 0.9, -0.2, 1.15, 0.15); c.bezierCurveTo(0.6, 0.15, 0.3, 0.4, 0, 0.6); c.bezierCurveTo(-0.3, 0.4, -0.6, 0.15, -1.15, 0.15); c.bezierCurveTo(-0.9, -0.2, -0.5, -0.7, 0, -0.75); },
  serpent(c) { c.moveTo(0, -0.95); c.bezierCurveTo(0.6, -0.95, 0.65, -0.35, 0.2, -0.2); c.bezierCurveTo(0.8, 0, 0.7, 0.6, 0.1, 0.95); c.bezierCurveTo(0.35, 0.5, 0.15, 0.2, -0.2, 0.1); c.bezierCurveTo(-0.75, -0.1, -0.6, -0.95, 0, -0.95); },
  box(c) { c.rect(-0.55, -0.9, 1.1, 0.75); c.rect(-0.55, 0.1, 1.1, 0.75); },
  octagon(c) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; const x = Math.cos(a) * 0.95; const y = Math.sin(a) * 0.95; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); },
  crane(c) { c.moveTo(0, -0.95); c.lineTo(0.15, -0.35); c.bezierCurveTo(0.6, -0.6, 1.0, -0.4, 1.2, -0.05); c.bezierCurveTo(0.8, 0, 0.45, 0.1, 0.2, 0.25); c.lineTo(0.1, 0.95); c.lineTo(-0.1, 0.95); c.lineTo(-0.2, 0.25); c.bezierCurveTo(-0.45, 0.1, -0.8, 0, -1.2, -0.05); c.bezierCurveTo(-1.0, -0.4, -0.6, -0.6, -0.15, -0.35); c.closePath(); },
  crown(c) { c.moveTo(-0.95, 0.75); c.lineTo(-1.0, -0.55); c.lineTo(-0.5, -0.1); c.lineTo(0, -0.95); c.lineTo(0.5, -0.1); c.lineTo(1.0, -0.55); c.lineTo(0.95, 0.75); c.quadraticCurveTo(0, 0.45, -0.95, 0.75); },
  star(c) { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 0.42 : 1.0; const x = Math.cos(a) * r; const y = Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); },
  moth(c) { c.moveTo(0, -0.6); c.bezierCurveTo(0.4, -1.0, 1.15, -0.85, 1.05, -0.2); c.bezierCurveTo(1.0, 0.15, 0.6, 0.2, 0.3, 0.1); c.bezierCurveTo(0.75, 0.4, 0.6, 0.95, 0.12, 0.8); c.lineTo(0, 0.95); c.lineTo(-0.12, 0.8); c.bezierCurveTo(-0.6, 0.95, -0.75, 0.4, -0.3, 0.1); c.bezierCurveTo(-0.6, 0.2, -1.0, 0.15, -1.05, -0.2); c.bezierCurveTo(-1.15, -0.85, -0.4, -1.0, 0, -0.6); },
  crescent(c) { c.arc(0, 0, 0.95, -Math.PI * 0.85, Math.PI * 0.85, false); c.bezierCurveTo(-0.2, 0.45, -0.2, -0.45, Math.cos(-Math.PI * 0.85) * 0.95, Math.sin(-Math.PI * 0.85) * 0.95); },
  phoenix(c) { c.moveTo(0, -0.95); c.bezierCurveTo(0.25, -0.6, 0.6, -0.9, 1.2, -0.75); c.bezierCurveTo(0.9, -0.4, 1.1, -0.1, 0.8, 0.1); c.bezierCurveTo(0.5, 0.1, 0.4, 0.3, 0.25, 0.35); c.lineTo(0.5, 0.95); c.lineTo(0, 0.6); c.lineTo(-0.5, 0.95); c.lineTo(-0.25, 0.35); c.bezierCurveTo(-0.4, 0.3, -0.5, 0.1, -0.8, 0.1); c.bezierCurveTo(-1.1, -0.1, -0.9, -0.4, -1.2, -0.75); c.bezierCurveTo(-0.6, -0.9, -0.25, -0.6, 0, -0.95); },
  spool(c) { c.ellipse(0, -0.7, 0.75, 0.22, 0, 0, Math.PI * 2); c.rect(-0.45, -0.7, 0.9, 1.4); c.ellipse(0, 0.7, 0.75, 0.22, 0, 0, Math.PI * 2); },
  hand(c) { c.moveTo(-0.5, 0.95); c.lineTo(-0.55, 0); c.lineTo(-0.75, -0.45); c.lineTo(-0.5, -0.5); c.lineTo(-0.3, -0.15); c.lineTo(-0.3, -0.85); c.lineTo(-0.05, -0.85); c.lineTo(-0.05, -0.2); c.lineTo(0.05, -0.95); c.lineTo(0.3, -0.95); c.lineTo(0.3, -0.2); c.lineTo(0.4, -0.8); c.lineTo(0.62, -0.75); c.lineTo(0.6, 0.1); c.lineTo(0.45, 0.95); c.closePath(); },
  gust(c) { c.arc(0, 0, 0.9, 0, Math.PI * 2); },
  reel(c) { c.arc(0, 0, 0.9, 0, Math.PI * 2); c.moveTo(0.35, 0); c.arc(0, 0, 0.35, 0, Math.PI * 2, true); },
};

function patternFill(ctx, pattern, suit, size) {
  const s = SUITS[suit];
  ctx.save();
  ctx.strokeStyle = s.light;
  ctx.fillStyle = s.light;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = size * 0.05;
  const R = size * 1.3;
  switch (pattern) {
    case 'chevron':
      for (let y = -R; y < R; y += size * 0.35) { ctx.beginPath(); ctx.moveTo(-R, y + size * 0.3); ctx.lineTo(0, y); ctx.lineTo(R, y + size * 0.3); ctx.stroke(); }
      break;
    case 'bolt':
      ctx.beginPath(); ctx.moveTo(size * 0.1, -size * 0.8); ctx.lineTo(-size * 0.3, size * 0.05); ctx.lineTo(size * 0.05, size * 0.05); ctx.lineTo(-size * 0.15, size * 0.8); ctx.lineTo(size * 0.4, -size * 0.15); ctx.lineTo(size * 0.05, -size * 0.15); ctx.closePath(); ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff6c8'; ctx.fill();
      break;
    case 'feather':
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, -size * 0.2); ctx.quadraticCurveTo(i * size * 0.15, size * 0.1, i * size * 0.28, size * 0.9); ctx.stroke(); }
      break;
    case 'scales':
      for (let y = -R; y < R; y += size * 0.22) for (let x = -R; x < R; x += size * 0.3) { ctx.beginPath(); ctx.arc(x + ((y / (size * 0.22)) % 2 ? size * 0.15 : 0), y, size * 0.15, 0, Math.PI); ctx.stroke(); }
      break;
    case 'waves':
      for (let y = -R; y < R; y += size * 0.25) { ctx.beginPath(); for (let x = -R; x <= R; x += size * 0.1) ctx.lineTo(x, y + Math.sin(x / (size * 0.12)) * size * 0.06); ctx.stroke(); }
      break;
    case 'rings':
      for (let r = size * 0.2; r < R; r += size * 0.22) { ctx.beginPath(); ctx.arc(0, size * 0.1, r, 0, Math.PI * 2); ctx.stroke(); }
      break;
    case 'leaf':
      for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate((i / 6) * Math.PI * 2); ctx.beginPath(); ctx.ellipse(0, -size * 0.45, size * 0.12, size * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      break;
    case 'weave':
      for (let x = -R; x < R; x += size * 0.2) { ctx.beginPath(); ctx.moveTo(x, -R); ctx.lineTo(x + R, R); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, R); ctx.lineTo(x + R, -R); ctx.stroke(); }
      break;
    case 'dots':
      for (let y = -R; y < R; y += size * 0.24) for (let x = -R; x < R; x += size * 0.24) { ctx.beginPath(); ctx.arc(x, y, size * 0.05, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'petals':
      for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate((i / 8) * Math.PI * 2); ctx.beginPath(); ctx.ellipse(0, -size * 0.32, size * 0.1, size * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, size * 0.1, 0, Math.PI * 2); ctx.fill();
      break;
    case 'rays':
      for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate((i / 12) * Math.PI * 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size * 0.08, -R); ctx.lineTo(size * 0.08, -R); ctx.closePath(); ctx.fill(); ctx.restore(); }
      break;
    case 'glass':
      for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(Math.sin(i * 7.3) * size * 0.5, Math.cos(i * 3.1) * size * 0.8, size * 0.03, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      for (let y = -size * 0.6; y < size * 0.7; y += size * 0.12) { ctx.beginPath(); ctx.moveTo(-size * 0.45, y); ctx.lineTo(size * 0.45, y + size * 0.06); ctx.stroke(); }
      break;
    case 'loop':
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, size * (0.25 + i * 0.2), size * (0.15 + i * 0.12), i, 0, Math.PI * 2); ctx.stroke(); }
      break;
    case 'swirl':
      ctx.beginPath(); for (let t = 0; t < 18; t += 0.1) ctx.lineTo(Math.cos(t) * t * size * 0.05, Math.sin(t) * t * size * 0.05); ctx.globalAlpha = 1; ctx.lineWidth = size * 0.08; ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

function paintSky(ctx, suit) {
  const s = SUITS[suit];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, s.light);
  g.addColorStop(1, '#fff8ea');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [x, y, r] of [[40, 130, 26], [70, 138, 20], [190, 40, 18], [212, 46, 14], [20, 30, 12]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(W * 0.5, H * 0.45, 80, 0, Math.PI * 2); ctx.fill();
}

function paintTail(ctx, suit, count, size) {
  const s = SUITS[suit];
  for (let t = 0; t < count; t++) {
    ctx.beginPath();
    const off = (t - (count - 1) / 2) * size * 0.25;
    ctx.moveTo(off * 0.3, size * 0.75);
    for (let i = 1; i <= 12; i++) {
      const y = size * 0.75 + i * size * 0.09;
      const x = off + Math.sin(i * 0.9 + t) * size * 0.15 + i * size * 0.04 * (t % 2 ? -1 : 1);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = t % 2 ? s.dark : s.color;
    ctx.lineWidth = size * 0.06;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 3; i <= 12; i += 3) {
      const y = size * 0.75 + i * size * 0.09;
      const x = off + Math.sin(i * 0.9 + t) * size * 0.15 + i * size * 0.04 * (t % 2 ? -1 : 1);
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.6);
      ctx.fillStyle = i % 2 ? '#fff' : s.light; ctx.fillRect(-size * 0.06, -size * 0.04, size * 0.12, size * 0.08);
      ctx.restore();
    }
  }
}

/** Paint the kite (or trick) of a card onto a canvas and return it as a data URL. */
export function cardArt(card) {
  const key = card.id;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const s = SUITS[card.suit];
  paintSky(ctx, card.suit);
  const size = 62;
  const cx = W / 2;
  const cy = H / 2 - 12;

  // the flying line, down to the hand that holds it
  ctx.strokeStyle = 'rgba(60,40,30,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.quadraticCurveTo(cx + 60, cy + 70, W - 10, H); ctx.stroke();

  const tilt = card.type === 'kite' ? -0.12 : 0;
  const bodyPath = () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(size, size);
    ctx.beginPath();
    SHAPES[card.art.shape](ctx);
    ctx.restore();
  };
  if (card.art.tail) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    paintTail(ctx, card.suit, card.art.tail, size);
    ctx.restore();
  }
  bodyPath();

  // body: gradient fill, pattern clipped inside, dark outline
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  const g = ctx.createRadialGradient(cx - 15, cy - 20, 5, cx, cy, size * 1.2);
  g.addColorStop(0, s.light);
  g.addColorStop(0.45, s.color);
  g.addColorStop(1, s.dark);
  ctx.fillStyle = g;
  ctx.fill(card.art.shape === 'reel' ? 'evenodd' : 'nonzero');
  ctx.restore();

  ctx.save();
  ctx.clip(card.art.shape === 'reel' ? 'evenodd' : 'nonzero');
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  patternFill(ctx, card.art.pattern, card.suit, size);
  // bamboo spars
  if (card.type === 'kite') {
    ctx.strokeStyle = 'rgba(80,50,20,0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(0, size); ctx.moveTo(-size * 1.2, -size * 0.2); ctx.quadraticCurveTo(0, -size * 0.5, size * 1.2, -size * 0.2); ctx.stroke();
  }
  ctx.restore();

  bodyPath();
  ctx.strokeStyle = s.dark;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // a little eye for the creature kites
  if (['bird', 'hawk', 'dragon', 'fish', 'serpent', 'crane', 'phoenix', 'ray'].includes(card.art.shape)) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 6, cy - size * 0.55, 5, 0, Math.PI * 2); ctx.arc(cx + 8, cy - size * 0.57, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath(); ctx.arc(cx - 5, cy - size * 0.55, 2.4, 0, Math.PI * 2); ctx.arc(cx + 9, cy - size * 0.57, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/** The painted back of a card: a woven kite-paper pattern with a diamond kite emblem. */
export function cardBackArt() {
  if (cache.has('__back')) return cache.get('__back');
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 252;
  const c = canvas.getContext('2d');
  const g = c.createLinearGradient(0, 0, 180, 252);
  g.addColorStop(0, '#7b2d26');
  g.addColorStop(1, '#3b1430');
  c.fillStyle = g;
  c.fillRect(0, 0, 180, 252);
  c.strokeStyle = 'rgba(255,214,140,0.22)';
  c.lineWidth = 2;
  for (let x = -252; x < 252; x += 16) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 252, 252); c.stroke();
    c.beginPath(); c.moveTo(x + 252, 0); c.lineTo(x, 252); c.stroke();
  }
  c.strokeStyle = '#f3c76b';
  c.lineWidth = 5;
  c.strokeRect(10, 10, 160, 232);
  c.save();
  c.translate(90, 118);
  c.beginPath(); c.moveTo(0, -62); c.lineTo(44, -8); c.lineTo(0, 52); c.lineTo(-44, -8); c.closePath();
  c.fillStyle = '#f3c76b'; c.fill();
  c.strokeStyle = '#3b1430'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(0, -62); c.lineTo(0, 52); c.moveTo(-44, -8); c.lineTo(44, -8); c.stroke();
  c.beginPath(); c.moveTo(0, 52); c.bezierCurveTo(16, 70, -16, 86, 6, 104); c.strokeStyle = '#f3c76b'; c.lineWidth = 3; c.stroke();
  c.restore();
  const url = canvas.toDataURL('image/png');
  cache.set('__back', url);
  return url;
}
