// Sky power and combos: how strong each side of a sky is this round, with every bonus named,
// so the table can show the player exactly why a sky is won or lost.
import { beats, SUITS } from './suits.js';

export const COMBO_INFO = {
  formation: { label: 'Formation', value: 2, text: 'Two kites of one suit in a sky: +2' },
  advantage: { label: 'Wheel edge', value: 2, text: 'A kite whose suit beats an enemy kite here: +2' },
  monsoon: { label: 'Monsoon', value: 1, text: "Each kite riding today's monsoon suit: +1" },
  glass: { label: 'Glass String', value: 2, text: 'Glass String on this side: +2, and +2 damage on a win' },
  tug: { label: 'Tug & Release', value: 1, text: 'Each kite +1 and cannot be cut' },
  gust: { label: 'Gust', value: -2, text: 'Each kite hit by a Sudden Gust: -2' },
};

/** A won sky deals its margin in damage, up to this, plus Glass String and Sharp bonuses. */
export const DAMAGE_CAP = 3;

export const opponentOf =(side) => (side === 'player' ? 'foe' : 'player');

function kitePower(kite, friends) {
  let p = kite.power;
  if (kite.ability === 'rush' && kite.fresh) p += 2;
  if (kite.ability === 'anchor' && friends > 1) p += 2;
  return p;
}

/** Power of one side of a sky, with a list of the parts that make it up. */
export function skyPower(lane, side, monsoon) {
  const mine = lane[side];
  const theirs = lane[opponentOf(side)];
  const parts = [];
  const kites = mine.kites;
  let total = 0;
  for (const k of kites) total += kitePower(k, kites.length);
  if (kites.length) parts.push({ key: 'base', label: 'Kites', value: total });

  const riding = kites.filter((k) => k.suit === monsoon).length;
  if (riding) {
    total += riding;
    parts.push({ key: 'monsoon', label: 'Monsoon', value: riding });
  }
  if (kites.length >= 2 && kites[0].suit === kites[1].suit) {
    total += 2;
    parts.push({ key: 'formation', label: 'Formation', value: 2 });
  }
  if (kites.some((k) => theirs.kites.some((e) => beats(k.suit, e.suit)))) {
    total += 2;
    parts.push({ key: 'advantage', label: 'Edge', value: 2 });
  }
  const glass = mine.tricks.filter((t) => t.ability === 'glass').length;
  if (glass && kites.length) {
    total += 2 * glass;
    parts.push({ key: 'glass', label: 'Glass', value: 2 * glass });
  }
  const tug = mine.tricks.some((t) => t.ability === 'tug');
  if (tug && kites.length) {
    total += kites.length;
    parts.push({ key: 'tug', label: 'Tug', value: kites.length });
  }
  const gusts = theirs.tricks.filter((t) => t.ability === 'gust').length;
  if (gusts && kites.length) {
    const loss = Math.min(total, 2 * gusts * kites.length);
    total -= loss;
    parts.push({ key: 'gust', label: 'Gust', value: -loss });
  }
  return { total: Math.max(0, total), parts, protectedKites: tug, glass: glass > 0 && kites.length > 0, sharp: kites.some((k) => k.ability === 'sharp') };
}

/** Who wins a sky this round, and by how much. */
export function judgeSky(lane, monsoon) {
  const p = skyPower(lane, 'player', monsoon);
  const f = skyPower(lane, 'foe', monsoon);
  const hasP = lane.player.kites.length > 0;
  const hasF = lane.foe.kites.length > 0;
  let winner = null;
  if (hasP || hasF) {
    if (p.total > f.total) winner = 'player';
    else if (f.total > p.total) winner = 'foe';
  }
  let damage = 0;
  if (winner) {
    const w = winner === 'player' ? p : f;
    const l = winner === 'player' ? f : p;
    damage = Math.min(DAMAGE_CAP, Math.max(1, w.total - l.total)) + (w.glass ? 2 : 0) + (w.sharp ? 1 : 0);
  }
  return { player: p, foe: f, winner, damage };
}

/** Short names of the combos that fire on a side, for banners and the battle log. */
export function comboNames(power) {
  return power.parts.filter((x) => x.key !== 'base' && x.value > 0).map((x) => x.label);
}
