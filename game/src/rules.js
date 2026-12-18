// The rules of a duel: rounds, wind, playing cards into the three skies, and the battle
// that cuts the weaker kites' strings. Pure state changes only; nothing here touches the screen.
import { createDeck, refillHand, discardCard, drawCard } from './deck.js';
import { judgeSky, opponentOf } from './combos.js';
import { KITE_SUITS } from './suits.js';

export const HAND_SIZE = 5;
export const KITES_PER_SKY = 2;
export const MAX_WIND = 8;
export const ROUND_LIMIT = 14;

export const SKIES = [
  { id: 'sawah', name: 'Ricefield Sky', short: 'Sawah', key: 'A' },
  { id: 'pantai', name: 'Beach Sky', short: 'Pantai', key: 'S' },
  { id: 'bukit', name: 'Hill Sky', short: 'Bukit', key: 'D' },
];

function makeSide(name, deckIds, life, rng) {
  return { name, life, maxLife: life, wind: 0, maxWind: 0, bonusWind: 0, hand: [], deck: createDeck(deckIds, rng), cut: 0, dealt: 0 };
}

export function createMatch({ playerDeck, foe, rng, playerLife = 30 }) {
  return {
    rng,
    round: 0,
    monsoon: KITE_SUITS[rng.int(4)],
    phase: 'plan',
    winner: null,
    foeDef: foe,
    sides: {
      player: makeSide('You', playerDeck, playerLife, rng),
      foe: makeSide(foe.name, foe.deck, foe.life, rng),
    },
    lanes: SKIES.map((sky) => ({ ...sky, player: { kites: [], tricks: [] }, foe: { kites: [], tricks: [] } })),
    playedThisRound: [],
    lastResults: null,
    log: [],
  };
}

/** Begin a round: more wind, a new monsoon suit, fresh hands. Returns cards drawn per side. */
export function startRound(state) {
  state.round += 1;
  state.phase = 'plan';
  state.playedThisRound = [];
  if (state.round > 1) {
    const options = KITE_SUITS.filter((s) => s !== state.monsoon);
    state.monsoon = options[state.rng.int(options.length)];
  }
  const drawn = {};
  for (const id of ['player', 'foe']) {
    const side = state.sides[id];
    side.maxWind = Math.min(MAX_WIND, state.round + 1);
    side.wind = side.maxWind + side.bonusWind;
    side.bonusWind = 0;
    drawn[id] = refillHand(side.hand, side.deck, HAND_SIZE);
  }
  for (const lane of state.lanes) {
    for (const id of ['player', 'foe']) for (const k of lane[id].kites) k.fresh = false;
  }
  return drawn;
}

/** Why a card cannot go into a sky right now, or null if it can. */
export function playBlocker(state, sideId, card, laneIdx) {
  const side = state.sides[sideId];
  const lane = state.lanes[laneIdx];
  if (state.phase !== 'plan') return 'Wait for the next round';
  if (card.cost > side.wind) return `Needs ${card.cost} wind`;
  if (card.type === 'kite') {
    if (lane[sideId].kites.length >= KITES_PER_SKY) return 'That sky is full';
    return null;
  }
  const mine = lane[sideId].kites.length;
  const theirs = lane[opponentOf(sideId)].kites.length;
  if (card.ability === 'gust') return theirs ? null : 'No enemy kite there';
  if (!mine) return 'Fly a kite there first';
  if (card.ability !== 'reel' && lane[sideId].tricks.some((t) => t.ability === card.ability)) return 'Already used there';
  return null;
}

/** Play a card from hand into a sky. Returns a list of side effects for the screen to show. */
export function playCard(state, sideId, uid, laneIdx) {
  const side = state.sides[sideId];
  const idx = side.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return null;
  const card = side.hand[idx];
  const blocker = playBlocker(state, sideId, card, laneIdx);
  if (blocker) return { error: blocker };
  side.hand.splice(idx, 1);
  side.wind -= card.cost;
  const lane = state.lanes[laneIdx];
  const effects = [];
  card.hidden = sideId === 'foe';
  if (card.type === 'kite') {
    card.fresh = true;
    lane[sideId].kites.push(card);
    if (card.ability === 'draw') {
      const c = drawCard(side.deck);
      if (c) { side.hand.push(c); effects.push({ kind: 'draw', card: c }); }
    }
    if (card.ability === 'breeze') { side.bonusWind += 1; effects.push({ kind: 'breeze' }); }
  } else if (card.ability === 'reel') {
    const back = lane[sideId].kites.splice(0);
    for (const k of back) { k.fresh = false; k.hidden = false; side.hand.push(k); }
    discardCard(side.deck, card);
    const c = drawCard(side.deck);
    if (c) side.hand.push(c);
    effects.push({ kind: 'reel', cards: back, drew: c });
  } else {
    lane[sideId].tricks.push(card);
  }
  state.playedThisRound.push({ side: sideId, uid, laneIdx, undoable: card.type === 'trick' ? card.ability !== 'reel' : !['draw', 'breeze'].includes(card.ability) });
  return { card, effects };
}

/** Take back a card played this round (player only), refunding its wind. */
export function unplayCard(state, uid) {
  const i = state.playedThisRound.findIndex((p) => p.uid === uid && p.side === 'player' && p.undoable);
  if (i < 0 || state.phase !== 'plan') return false;
  const { laneIdx } = state.playedThisRound[i];
  const lane = state.lanes[laneIdx].player;
  let card = null;
  for (const list of [lane.kites, lane.tricks]) {
    const j = list.findIndex((c) => c.uid === uid);
    if (j >= 0) card = list.splice(j, 1)[0];
  }
  if (!card) return false;
  // a trick whose kite is taken back goes back to hand too
  if (card.type === 'kite' && lane.kites.length === 0) {
    for (const t of lane.tricks.splice(0)) { state.sides.player.hand.push(t); state.sides.player.wind += t.cost; }
  }
  card.fresh = false;
  state.sides.player.hand.push(card);
  state.sides.player.wind += card.cost;
  state.playedThisRound.splice(i, 1);
  return true;
}

export function isUndoable(state, uid) {
  return state.phase === 'plan' && state.playedThisRound.some((p) => p.uid === uid && p.side === 'player' && p.undoable);
}

/** Fly! Reveal every kite, judge each sky, deal damage and cut the losers' strings. */
export function resolveRound(state) {
  state.phase = 'resolve';
  const results = state.lanes.map((lane, i) => {
    for (const id of ['player', 'foe']) for (const c of [...lane[id].kites, ...lane[id].tricks]) c.hidden = false;
    const verdict = judgeSky(lane, state.monsoon);
    const cut = [];
    const saved = [];
    if (verdict.winner) {
      const loserId = opponentOf(verdict.winner);
      const loser = lane[loserId];
      const power = verdict[loserId];
      const keep = [];
      for (const k of loser.kites) {
        if (power.protectedKites) {
          saved.push(k);
          keep.push(k);
        } else if (k.ability === 'sturdy' && !k.scarred) {
          k.scarred = true;
          saved.push(k);
          keep.push(k);
        } else {
          cut.push(k);
        }
      }
      loser.kites = keep;
      for (const k of cut) discardCard(state.sides[loserId].deck, k);
      state.sides[verdict.winner].cut += cut.length;
      state.sides[loserId].life -= verdict.damage;
      state.sides[verdict.winner].dealt += verdict.damage;
    }
    for (const id of ['player', 'foe']) {
      for (const t of lane[id].tricks) discardCard(state.sides[id].deck, t);
      lane[id].tricks = [];
    }
    return { laneIdx: i, ...verdict, cut, saved };
  });
  state.lastResults = results;
  state.log.unshift(...summarize(state, results));
  state.log.length = Math.min(state.log.length, 8);
  checkGameOver(state);
  return results;
}

function summarize(state, results) {
  return results.filter((r) => r.winner).map((r) => {
    const who = r.winner === 'player' ? 'You' : state.sides.foe.name;
    const cut = r.cut.length ? `, cut ${r.cut.length}` : '';
    return `R${state.round} ${SKIES[r.laneIdx].short}: ${who} ${r.winner === 'player' ? 'win' : 'wins'} ${r[r.winner].total}-${r[opponentOf(r.winner)].total} (${r.damage} dmg${cut})`;
  });
}

export function checkGameOver(state) {
  const p = state.sides.player.life;
  const f = state.sides.foe.life;
  if (p > 0 && f > 0 && state.round < ROUND_LIMIT) return null;
  state.phase = 'over';
  state.winner = p > f || (p === f && f <= 0) ? 'player' : 'foe';
  if (p > 0 && f <= 0) state.winner = 'player';
  if (p <= 0 && f > 0) state.winner = 'foe';
  return state.winner;
}

export function totalKites(state, sideId) {
  return state.lanes.reduce((n, l) => n + l[sideId].kites.length, 0);
}
