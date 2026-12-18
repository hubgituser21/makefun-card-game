// The four winds a kite can ride, and the wheel that decides which one cuts which.
// Each suit is told apart by colour AND by the shape of its icon, never by text alone.

export const SUITS = {
  storm: { id: 'storm', name: 'Badai', english: 'Storm', color: '#e0473a', dark: '#8e1f17', light: '#ffb2a8', shape: 'triangle' },
  rain: { id: 'rain', name: 'Hujan', english: 'Rain', color: '#2f86d6', dark: '#123f73', light: '#a9d4ff', shape: 'drop' },
  bamboo: { id: 'bamboo', name: 'Bambu', english: 'Bamboo', color: '#3aa357', dark: '#175a2a', light: '#b5ecc0', shape: 'diamond' },
  dusk: { id: 'dusk', name: 'Senja', english: 'Dusk', color: '#e9a722', dark: '#86560a', light: '#ffe3a1', shape: 'sun' },
  string: { id: 'string', name: 'Benang', english: 'String', color: '#8d7bb8', dark: '#3f3260', light: '#ddd2f5', shape: 'spool' },
};

export const KITE_SUITS = ['storm', 'rain', 'bamboo', 'dusk'];

// Badai > Bambu > Hujan > Senja > Badai: storm snaps bamboo, bamboo drinks the rain,
// rain drowns the dusk, and the calm of dusk stills the storm.
export const BEATS = { storm: 'bamboo', bamboo: 'rain', rain: 'dusk', dusk: 'storm' };

export function beats(a, b) {
  return BEATS[a] === b;
}

/** The suit that beats `suit` on the wheel. */
export function counterOf(suit) {
  return Object.keys(BEATS).find((s) => BEATS[s] === suit);
}

/** SVG markup for a suit's icon, sized to `size` pixels. */
export function suitIconSVG(suitId, size = 24, stroke = '#fff') {
  const s = SUITS[suitId];
  const c = s.color;
  const w = 2;
  let body;
  switch (s.shape) {
    case 'triangle':
      body = `<path d="M12 2 L22.5 20.5 L1.5 20.5 Z" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>
        <path d="M13.5 6 L9 13 L12.5 13 L10.5 18.5 L15.5 11 L12 11 Z" fill="#fff" opacity=".9"/>`;
      break;
    case 'drop':
      body = `<path d="M12 1.5 C16 8 20 11.5 20 15.5 A8 8 0 0 1 4 15.5 C4 11.5 8 8 12 1.5 Z" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>
        <path d="M8.5 15 A3.5 3.5 0 0 0 11 19" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".85"/>`;
      break;
    case 'diamond':
      body = `<path d="M12 1.5 L22.5 12 L12 22.5 L1.5 12 Z" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>
        <path d="M12 5 L12 19 M8 12 L16 12" stroke="#fff" stroke-width="1.6" opacity=".8"/>`;
      break;
    case 'sun': {
      let rays = '';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const x1 = 12 + Math.cos(a) * 7.5, y1 = 12 + Math.sin(a) * 7.5;
        const x2 = 12 + Math.cos(a) * 11, y2 = 12 + Math.sin(a) * 11;
        rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;
      }
      body = `${rays}<circle cx="12" cy="12" r="6.2" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
      break;
    }
    default:
      body = `<rect x="5" y="2.5" width="14" height="3.5" rx="1.5" fill="${c}" stroke="${stroke}" stroke-width="1.5"/>
        <rect x="5" y="18" width="14" height="3.5" rx="1.5" fill="${c}" stroke="${stroke}" stroke-width="1.5"/>
        <rect x="7.5" y="6" width="9" height="12" fill="${s.light}" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M7.5 8 L16.5 10 M7.5 11 L16.5 13 M7.5 14 L16.5 16" stroke="${c}" stroke-width="1.3"/>`;
  }
  return `<svg class="suit-icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-label="${s.english}">${body}</svg>`;
}
