// Decks: the starting deck list, shuffling, drawing and the discard pile.
import { makeCard } from './cards.js';

export const STARTER_DECK = [
  'ember-sparrow', 'ember-sparrow', 'thunder-delta', 'cinder-hawk',
  'drizzle-fish', 'monsoon-ray', 'monsoon-ray', 'cloud-carp',
  'sprout-box', 'sprout-box', 'weaver-octagon', 'ricefield-crane',
  'firefly-star', 'lotus-moth', 'lotus-moth', 'twilight-crescent',
  'glass-string', 'tug-release', 'sudden-gust', 'reel-in',
];

export function createDeck(ids, rng) {
  return { draw: rng.shuffle(ids.map(makeCard)), discard: [], rng };
}

/** Draw one card, reshuffling the discard pile into the deck when it runs dry. */
export function drawCard(deck) {
  if (deck.draw.length === 0) {
    if (deck.discard.length === 0) return null;
    deck.draw = deck.rng.shuffle(deck.discard.map(resetCard));
    deck.discard = [];
  }
  return deck.draw.pop();
}

export function discardCard(deck, card) {
  deck.discard.push(resetCard(card));
}

function resetCard(card) {
  card.fresh = false;
  card.scarred = false;
  return card;
}

/** Fill a hand up to `size` cards. Returns the cards drawn. */
export function refillHand(hand, deck, size) {
  const drawn = [];
  while (hand.length < size) {
    const c = drawCard(deck);
    if (!c) break;
    hand.push(c);
    drawn.push(c);
  }
  return drawn;
}
