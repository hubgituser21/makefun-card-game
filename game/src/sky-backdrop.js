// The festival sky behind the table: a monsoon dusk over the sea, rice terraces and hills,
// with far-off kites on their lines. Painted once onto a canvas; the mood changes per scene.

const MOODS = {
  day: ['#2b5f8a', '#5fa3c7', '#f2c98a', '#f08a5d'],
  dusk: ['#1d2b53', '#43477a', '#c9677a', '#f7b267'],
  storm: ['#141821', '#2b3140', '#4b5563', '#7a6a5a'],
  gold: ['#3a2a5a', '#7a4f8a', '#f0a35e', '#ffd889'],
};

function rand(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function paintKiteSilhouette(c, x, y, size, color, r) {
  c.save();
  c.translate(x, y);
  c.rotate((r() - 0.5) * 0.6);
  c.beginPath(); c.moveTo(0, -size); c.lineTo(size * 0.75, 0); c.lineTo(0, size * 1.2); c.lineTo(-size * 0.75, 0); c.closePath();
  c.fillStyle = color; c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.stroke();
  c.beginPath(); c.moveTo(0, size * 1.2);
  for (let i = 1; i < 8; i++) c.lineTo(Math.sin(i) * size * 0.4, size * 1.2 + i * size * 0.35);
  c.strokeStyle = color; c.lineWidth = 1.5; c.stroke();
  c.restore();
  c.beginPath(); c.moveTo(x, y + size); c.quadraticCurveTo(x + 40, y + 200, x + 80 + r() * 60, 800);
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1; c.stroke();
}

export function paintBackdrop(canvas, mood = 'dusk', kites = 9) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const [top, mid, low, horizon] = MOODS[mood] || MOODS.dusk;
  const sky = c.createLinearGradient(0, 0, 0, H * 0.75);
  sky.addColorStop(0, top);
  sky.addColorStop(0.45, mid);
  sky.addColorStop(0.8, low);
  sky.addColorStop(1, horizon);
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  const r = rand(7);

  // sun and its halo
  const sx = W * 0.72;
  const sy = H * 0.72;
  const halo = c.createRadialGradient(sx, sy, 10, sx, sy, 380);
  halo.addColorStop(0, 'rgba(255,236,180,0.75)');
  halo.addColorStop(0.25, 'rgba(255,200,130,0.25)');
  halo.addColorStop(1, 'rgba(255,200,130,0)');
  c.fillStyle = halo;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffe6a8';
  c.beginPath(); c.arc(sx, sy, 56, 0, Math.PI * 2); c.fill();

  // stars, faint, high up
  c.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(r() * W, r() * H * 0.3, r() * 1.3, 0, Math.PI * 2); c.fill(); }

  // banded monsoon clouds
  for (let i = 0; i < 14; i++) {
    const y = 60 + r() * H * 0.45;
    const x = r() * W;
    const w = 120 + r() * 260;
    c.fillStyle = `rgba(255,${200 + Math.floor(r() * 40)},${190 + Math.floor(r() * 40)},${0.08 + r() * 0.12})`;
    c.beginPath(); c.ellipse(x, y, w, 14 + r() * 18, 0, 0, Math.PI * 2); c.fill();
  }

  // distant kites
  const colors = ['#e0473a', '#2f86d6', '#3aa357', '#e9a722', '#f4f1de'];
  for (let i = 0; i < kites; i++) paintKiteSilhouette(c, 40 + r() * (W - 80), 40 + r() * H * 0.35, 8 + r() * 10, colors[i % colors.length], r);

  // the sea and its glitter
  const seaY = H * 0.74;
  const sea = c.createLinearGradient(0, seaY, 0, H);
  sea.addColorStop(0, '#f2a66a');
  sea.addColorStop(0.3, '#3d5a80');
  sea.addColorStop(1, '#1b2a41');
  c.fillStyle = sea;
  c.fillRect(0, seaY, W, H - seaY);
  c.fillStyle = 'rgba(255,230,170,0.5)';
  for (let i = 0; i < 60; i++) c.fillRect(sx - 120 + r() * 240, seaY + 4 + r() * 60, 10 + r() * 30, 2);

  // hills and terraces in front
  c.fillStyle = '#25324a';
  c.beginPath(); c.moveTo(0, H * 0.78);
  for (let x = 0; x <= W * 0.45; x += 20) c.lineTo(x, H * 0.72 - Math.sin(x / 90) * 30 - x * 0.05);
  c.lineTo(W * 0.45, H); c.lineTo(0, H); c.closePath(); c.fill();
  c.fillStyle = '#1c2638';
  c.beginPath(); c.moveTo(W, H * 0.8);
  for (let x = W; x >= W * 0.6; x -= 20) c.lineTo(x, H * 0.76 - Math.sin(x / 70) * 22);
  c.lineTo(W * 0.6, H); c.lineTo(W, H); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(160,210,140,0.18)';
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    for (let x = 0; x <= W * 0.42; x += 20) c.lineTo(x, H * 0.8 + i * 18 - Math.sin(x / 90 + i) * 6);
    c.stroke();
  }
  // palms
  for (const [px, py, s] of [[W * 0.9, H * 0.77, 1], [W * 0.95, H * 0.79, 0.8], [W * 0.05, H * 0.74, 0.9]]) {
    c.strokeStyle = '#131a28'; c.lineWidth = 6 * s;
    c.beginPath(); c.moveTo(px, H); c.quadraticCurveTo(px - 20 * s, py + 60, px, py); c.stroke();
    c.fillStyle = '#131a28';
    for (let a = 0; a < 7; a++) {
      const ang = (a / 7) * Math.PI * 2;
      c.beginPath(); c.moveTo(px, py);
      c.quadraticCurveTo(px + Math.cos(ang) * 40 * s, py + Math.sin(ang) * 20 * s - 20 * s, px + Math.cos(ang) * 70 * s, py + Math.sin(ang) * 30 * s + 10 * s);
      c.lineTo(px + Math.cos(ang) * 60 * s, py + Math.sin(ang) * 30 * s + 16 * s);
      c.closePath(); c.fill();
    }
  }
}
