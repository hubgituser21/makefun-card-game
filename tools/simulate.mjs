// Plays many duels headlessly (rules + rival AI, no screen) to check game length and balance.
//   node tools/simulate.mjs [games]
import { createRng } from '../game/src/rng.js';
import { createMatch, startRound, playCard, resolveRound, playBlocker } from '../game/src/rules.js';
import { planTurn } from '../game/src/opponent-ai.js';
import { RIVALS } from '../game/src/campaign.js';
import { STARTER_DECK } from '../game/src/deck.js';

const games = Number(process.argv[2] ?? 300);

/** A simple greedy stand-in for the player: fly the dearest affordable cards into the weakest skies. */
function greedyPlayer(state, rng) {
  const side = state.sides.player;
  for (let guard = 0; guard < 10; guard++) {
    const options = [];
    for (const c of side.hand) for (let i = 0; i < 3; i++) if (!playBlocker(state, 'player', c, i)) options.push([c, i]);
    if (!options.length) break;
    options.sort((a, b) => b[0].cost - a[0].cost || rng.next() - 0.5);
    const [card, lane] = options[0];
    playCard(state, 'player', card.uid, lane);
  }
}

for (const rival of RIVALS) {
  let wins = 0;
  let rounds = 0;
  let maxDmg = 0;
  for (let g = 0; g < games; g++) {
    const rng = createRng(1000 + g);
    const state = createMatch({ playerDeck: STARTER_DECK, foe: rival, rng });
    while (state.phase !== 'over') {
      startRound(state);
      const plan = planTurn(state, rng);
      for (const p of plan.plays) playCard(state, 'foe', p.uid, p.laneIdx);
      greedyPlayer(state, rng);
      const res = resolveRound(state);
      for (const r of res) maxDmg = Math.max(maxDmg, r.damage);
    }
    if (state.winner === 'player') wins++;
    rounds += state.round;
  }
  console.log(`${rival.name.padEnd(16)} greedy player wins ${(100 * wins / games).toFixed(1)}%  avg rounds ${(rounds / games).toFixed(1)}  max hit ${maxDmg}`);
}
