// The card catalogue: every kite and string trick in Layang Duel.
// A kite card has a cost in wind, a power, a suit and an optional ability keyword.
// `art` tells card-art.js which kite to paint: its frame shape, its pattern and its tail.

export const ABILITIES = {
  rush: { name: 'Rush', text: '+2 power the round it is flown.' },
  draw: { name: 'Scout', text: 'When flown, draw a card.' },
  anchor: { name: 'Anchor', text: '+2 power while a friendly kite shares its sky.' },
  sturdy: { name: 'Sturdy', text: 'Survives a lost sky once.' },
  breeze: { name: 'Breeze', text: 'When flown, +1 wind next round.' },
  sharp: { name: 'Sharp', text: 'Wins deal +1 damage.' },
  glass: { name: 'Glass String', text: 'Your side of this sky +2 power. Win it: +2 damage.' },
  tug: { name: 'Tug & Release', text: 'Your kites here +1 power and cannot be cut this round.' },
  gust: { name: 'Sudden Gust', text: 'Enemy kites here -2 power this round.' },
  reel: { name: 'Reel In', text: 'Return your kites here to your hand. Draw a card.' },
};

const K = (id, name, suit, cost, power, ability, art) => ({ id, name, suit, cost, power, ability, type: 'kite', art });
const T = (id, name, cost, ability, art) => ({ id, name, suit: 'string', cost, power: 0, ability, type: 'trick', art });

export const CARDS = [
  // Badai: fast, sharp, fragile
  K('ember-sparrow', 'Ember Sparrow', 'storm', 1, 2, null, { shape: 'bird', pattern: 'chevron', tail: 2 }),
  K('thunder-delta', 'Thunder Delta', 'storm', 2, 3, 'rush', { shape: 'delta', pattern: 'bolt', tail: 1 }),
  K('cinder-hawk', 'Cinder Hawk', 'storm', 3, 4, 'sharp', { shape: 'hawk', pattern: 'feather', tail: 2 }),
  K('typhoon-dragon', 'Typhoon Dragon', 'storm', 5, 7, 'rush', { shape: 'dragon', pattern: 'scales', tail: 3 }),
  // Hujan: card flow and survival
  K('drizzle-fish', 'Drizzle Fish', 'rain', 1, 1, 'draw', { shape: 'fish', pattern: 'scales', tail: 2 }),
  K('monsoon-ray', 'Monsoon Ray', 'rain', 2, 3, null, { shape: 'ray', pattern: 'waves', tail: 1 }),
  K('cloud-carp', 'Cloud Carp', 'rain', 3, 4, 'sturdy', { shape: 'fish', pattern: 'waves', tail: 3 }),
  K('rainbow-serpent', 'Rainbow Serpent', 'rain', 4, 5, 'draw', { shape: 'serpent', pattern: 'rings', tail: 2 }),
  // Bambu: patient formations
  K('sprout-box', 'Sprout Box', 'bamboo', 1, 2, null, { shape: 'box', pattern: 'leaf', tail: 1 }),
  K('weaver-octagon', 'Weaver Octagon', 'bamboo', 2, 2, 'anchor', { shape: 'octagon', pattern: 'weave', tail: 2 }),
  K('ricefield-crane', 'Ricefield Crane', 'bamboo', 3, 4, 'anchor', { shape: 'crane', pattern: 'leaf', tail: 2 }),
  K('jungle-crown', 'Jungle Crown', 'bamboo', 5, 6, 'sturdy', { shape: 'crown', pattern: 'weave', tail: 3 }),
  // Senja: wind and late-game reach
  K('firefly-star', 'Firefly Star', 'dusk', 1, 1, 'breeze', { shape: 'star', pattern: 'dots', tail: 2 }),
  K('lotus-moth', 'Lotus Moth', 'dusk', 2, 3, null, { shape: 'moth', pattern: 'petals', tail: 1 }),
  K('twilight-crescent', 'Twilight Crescent', 'dusk', 3, 4, 'breeze', { shape: 'crescent', pattern: 'rays', tail: 2 }),
  K('sunset-phoenix', 'Sunset Phoenix', 'dusk', 4, 5, 'sharp', { shape: 'phoenix', pattern: 'feather', tail: 3 }),
  // Benang: string tricks played onto a sky
  T('glass-string', 'Glass String', 1, 'glass', { shape: 'spool', pattern: 'glass', tail: 0 }),
  T('tug-release', 'Tug & Release', 1, 'tug', { shape: 'hand', pattern: 'loop', tail: 0 }),
  T('sudden-gust', 'Sudden Gust', 2, 'gust', { shape: 'gust', pattern: 'swirl', tail: 0 }),
  T('reel-in', 'Reel In', 0, 'reel', { shape: 'reel', pattern: 'loop', tail: 0 }),
  // Reward cards, won between campaign matches
  K('kingfisher-blade', 'Kingfisher Blade', 'rain', 3, 5, 'sharp', { shape: 'hawk', pattern: 'waves', tail: 2 }),
  K('volcano-bat', 'Volcano Bat', 'storm', 4, 6, 'sturdy', { shape: 'moth', pattern: 'bolt', tail: 2 }),
  K('golden-garland', 'Golden Garland', 'dusk', 2, 3, 'anchor', { shape: 'octagon', pattern: 'petals', tail: 3 }),
  K('elder-banyan', 'Elder Banyan', 'bamboo', 4, 5, 'rush', { shape: 'crane', pattern: 'weave', tail: 3 }),
  K('eclipse-moon', 'Eclipse Moon', 'dusk', 6, 8, 'sharp', { shape: 'crescent', pattern: 'dots', tail: 3 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const REWARD_POOL = ['kingfisher-blade', 'volcano-bat', 'golden-garland', 'elder-banyan', 'eclipse-moon', 'typhoon-dragon', 'sunset-phoenix', 'glass-string'];

let nextUid = 1;

/** A card instance in play: catalogue data plus a unique id and per-round modifiers. */
export function makeCard(id) {
  const base = CARD_BY_ID[id];
  if (!base) throw new Error(`unknown card ${id}`);
  return { ...base, uid: `c${nextUid++}`, fresh: false, scarred: false };
}

export function abilityText(card) {
  return card.ability ? ABILITIES[card.ability] : null;
}
