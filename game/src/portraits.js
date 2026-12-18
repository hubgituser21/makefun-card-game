// Rival and player portraits, drawn as small SVG faces with each rival's hat and colours.

export function portraitSVG(palette, kind = 'rival', size = 96) {
  const { skin, hat, cloth } = palette;
  const hats = {
    rival: `<path d="M14 40 Q48 4 82 40 Z" fill="${hat}" stroke="#2a1a10" stroke-width="2"/><rect x="10" y="38" width="76" height="7" rx="3" fill="${hat}" stroke="#2a1a10" stroke-width="2"/>`,
    band: `<path d="M22 34 Q48 14 74 34 L74 40 Q48 28 22 40 Z" fill="${hat}" stroke="#2a1a10" stroke-width="2"/><path d="M72 36 L88 30 L84 44 Z" fill="${hat}"/>`,
    peci: `<path d="M26 34 L30 18 Q48 12 66 18 L70 34 Q48 28 26 34 Z" fill="#1d1d24" stroke="${hat}" stroke-width="2.5"/>`,
    player: `<path d="M20 38 Q48 10 76 38 L72 42 Q48 30 24 42 Z" fill="${hat}" stroke="#2a1a10" stroke-width="2"/>`,
  };
  return `<svg class="portrait" viewBox="0 0 96 96" width="${size}" height="${size}">
    <defs><radialGradient id="pg-${kind}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#fff3d6"/><stop offset="1" stop-color="#e9c48a"/></radialGradient></defs>
    <circle cx="48" cy="48" r="46" fill="url(#pg-${kind})" stroke="#2a1a10" stroke-width="3"/>
    <path d="M14 92 Q20 66 48 64 Q76 66 82 92 Z" fill="${cloth}" stroke="#2a1a10" stroke-width="2"/>
    <ellipse cx="48" cy="46" rx="20" ry="23" fill="${skin}" stroke="#2a1a10" stroke-width="2"/>
    <circle cx="40" cy="45" r="2.6" fill="#1b1b1b"/><circle cx="56" cy="45" r="2.6" fill="#1b1b1b"/>
    <path d="M40 57 Q48 62 56 57" stroke="#2a1a10" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M36 39 L44 38 M52 38 L60 39" stroke="#2a1a10" stroke-width="2" stroke-linecap="round"/>
    ${hats[kind] || hats.rival}
  </svg>`;
}

export const PLAYER_PALETTE = { skin: '#c68c5c', hat: '#f4f1de', cloth: '#7b2d26' };
export const RIVAL_HAT = { danu: 'rival', sari: 'band', kelana: 'peci' };
