// The rival flyers. Each round the AI picks its cards first, lays them face down in the skies
// and announces an intent the player can read: which sky it is pushing and which wind it rides.
// Personalities weigh the same search differently, so each rival plays (and can be beaten) its own way.
import { judgeSky } from './combos.js';
import { playBlocker, SKIES, KITES_PER_SKY } from './rules.js';
import { SUITS, counterOf } from './suits.js';

export const PERSONALITIES = {
  patient: { label: 'Patient', attack: 0.8, defend: 1.6, focus: 0, counter: 0.4, thrift: 0.25, margin: 0 },
  storm: { label: 'Reckless', attack: 1.7, defend: 0.6, focus: 1.4, counter: 0.2, thrift: 0, margin: 0 },
  master: { label: 'Cunning', attack: 1.2, defend: 1.2, focus: 0.3, counter: 1.5, thrift: 0.1, margin: 2 },
};

function cloneLanes(lanes) {
  return lanes.map((l) => ({
    player: { kites: l.player.kites.slice(), tricks: l.player.tricks.slice() },
    foe: { kites: l.foe.kites.slice(), tricks: l.foe.tricks.slice() },
  }));
}

/** Score a hypothetical board from the AI's point of view. */
function scoreBoard(lanes, state, plays, style) {
  let score = 0;
  const lanesUsed = new Set();
  lanes.forEach((lane, i) => {
    // The player still gets to answer: a cunning rival only trusts a win with a margin.
    const v = judgeSky(lane, state.monsoon);
    const margin = v.foe.total - v.player.total;
    if (v.winner === 'foe' && margin >= style.margin) score += v.damage * style.attack + lane.player.kites.length * 2 * style.attack;
    else if (v.winner === 'foe') score += v.damage * style.attack * 0.4;
    if (v.winner === 'player') score -= v.damage * style.defend + lane.foe.kites.filter((k) => k.ability !== 'sturdy').length * 2.5 * style.defend;
    if (v.foe.parts.some((p) => p.key === 'advantage')) score += 2 * style.counter;
  });
  for (const p of plays) lanesUsed.add(p.laneIdx);
  if (plays.length >= 2 && lanesUsed.size === 1) score += 3 * style.focus;
  // Wind does not keep between rounds, so spending it is worth a little on its own;
  // a patient flyer still holds back strong cards it does not need.
  for (const p of plays) score += p.card.cost * 0.35 - (p.card.cost >= 4 ? style.thrift : 0);
  return score;
}

/** Search every way to spend this round's wind and pick the best plan for this personality. */
export function planTurn(state, rng) {
  const def = state.foeDef;
  const style = PERSONALITIES[def.style];
  const hand = state.sides.foe.hand.slice(0, 7);
  let best = { score: -Infinity, plays: [] };
  const lanes = cloneLanes(state.lanes);
  const fakeState = { ...state, lanes, sides: { ...state.sides, foe: { ...state.sides.foe } } };

  const visit = (i, wind, plays) => {
    if (i === hand.length) {
      const s = scoreBoard(lanes, state, plays, style) + rng.next() * 0.8;
      if (s > best.score) best = { score: s, plays: plays.slice() };
      return;
    }
    visit(i + 1, wind, plays);
    const card = hand[i];
    if (card.cost > wind || card.ability === 'reel') return;
    for (let li = 0; li < 3; li++) {
      fakeState.sides.foe.wind = wind;
      if (playBlocker(fakeState, 'foe', card, li)) continue;
      const side = lanes[li].foe;
      if (card.type === 'kite') {
        if (side.kites.length >= KITES_PER_SKY) continue;
        const ghost = { ...card, fresh: true };
        side.kites.push(ghost);
        plays.push({ uid: card.uid, laneIdx: li, card });
        visit(i + 1, wind - card.cost, plays);
        plays.pop();
        side.kites.pop();
      } else {
        side.tricks.push(card);
        plays.push({ uid: card.uid, laneIdx: li, card });
        visit(i + 1, wind - card.cost, plays);
        plays.pop();
        side.tricks.pop();
      }
    }
  };
  visit(0, state.sides.foe.wind, []);
  return { plays: best.plays, intent: describeIntent(state, best.plays, def) };
}

/** Turn a plan into the words and icons shown in the rival's speech bubble. */
export function describeIntent(state, plays, def) {
  if (!plays.length) {
    return { laneIdx: -1, mode: 'wait', suit: null, cards: 0, text: def.lines.wait };
  }
  const perLane = [0, 0, 0];
  for (const p of plays) perLane[p.laneIdx] += 1;
  const laneIdx = perLane.indexOf(Math.max(...perLane));
  const lane = state.lanes[laneIdx];
  const suits = {};
  for (const p of plays) if (p.card.type === 'kite') suits[p.card.suit] = (suits[p.card.suit] || 0) + 1;
  const suit = Object.keys(suits).sort((a, b) => suits[b] - suits[a])[0] || null;
  const playerAhead = judgeSky(lane, state.monsoon).winner === 'player';
  const mode = playerAhead ? 'defend' : lane.player.kites.length ? 'attack' : 'raid';
  const sky = SKIES[laneIdx].name;
  const suitName = suit ? `${SUITS[suit].name} (${SUITS[suit].english})` : 'string tricks';
  const template = def.lines[mode];
  const text = template.replace('{sky}', sky).replace('{suit}', suitName);
  const hint = suit ? `Answer with ${SUITS[counterOf(suit)].name}` : 'Expect a trick';
  return { laneIdx, mode, suit, cards: plays.length, text, hint };
}
