// Screenshot scenes, opened with ?shot=title|table|win|loss. Each one is built by the game's own
// rules and drawn by its own renderer, with animations finished, so a headless browser can
// capture it. When a scene is ready, <body data-ready="1"> is set.
import { createMatch, startRound } from './rules.js';
import { makeCard } from './cards.js';
import { RIVALS, createCampaign } from './campaign.js';
import { STARTER_DECK } from './deck.js';
import { describeIntent } from './opponent-ai.js';
import { setInstant, laneBanner, floatText } from './animations.js';
import { cardElement } from './card-view.js';
import { renderTable } from './render-table.js';
import { showVictory, showDefeat, closeScreen } from './screens.js';
import { paintBackdrop } from './sky-backdrop.js';

function place(state, laneIdx, side, ids, opts = {}) {
  const lane = state.lanes[laneIdx][side];
  for (const id of ids) {
    const c = makeCard(id);
    c.hidden = !!opts.hidden;
    if (opts.fresh) c.fresh = true;
    (c.type === 'kite' ? lane.kites : lane.tricks).push(c);
  }
}

function hand(state, ids) {
  state.sides.player.hand = ids.map(makeCard);
}

function midGame(api, rival) {
  const state = createMatch({ playerDeck: STARTER_DECK, foe: rival, rng: api.rng });
  startRound(state);
  state.round = 5;
  state.monsoon = 'dusk';
  state.sides.player.life = 13;
  state.sides.foe.life = 11;
  state.sides.player.maxWind = 6;
  state.sides.player.wind = 4;
  state.sides.player.cut = 4;
  state.sides.player.dealt = 11;
  state.sides.foe.hand.length = 3;
  place(state, 0, 'foe', ['cinder-hawk', 'thunder-delta']);
  place(state, 0, 'player', ['twilight-crescent', 'lotus-moth']);
  place(state, 1, 'foe', ['cloud-carp']);
  place(state, 1, 'foe', ['ricefield-crane', 'sudden-gust'], { hidden: true });
  place(state, 1, 'player', ['monsoon-ray', 'glass-string'], { fresh: true });
  place(state, 2, 'foe', ['jungle-crown']);
  place(state, 2, 'player', ['sprout-box']);
  hand(state, ['typhoon-dragon', 'rainbow-serpent', 'sudden-gust', 'firefly-star', 'weaver-octagon']);
  state.playedThisRound = [{ side: 'player', uid: state.lanes[1].player.kites[0].uid, laneIdx: 1, undoable: true }];
  state.log = [
    'R4 Bukit: Juragan Kelana wins 6-2 (3 dmg, cut 1)',
    'R4 Sawah: You win 9-5 (3 dmg, cut 2)',
    'R3 Pantai: You win 7-4 (3 dmg, cut 1)',
    'R2 Sawah: Juragan Kelana wins 5-3 (2 dmg)',
  ];
  return state;
}

function finishedMatch(api, rival, winner) {
  const state = createMatch({ playerDeck: STARTER_DECK, foe: rival, rng: api.rng });
  startRound(state);
  state.round = 8;
  state.phase = 'over';
  state.winner = winner;
  if (winner === 'player') {
    Object.assign(state.sides.player, { life: 9, dealt: 21, cut: 9 });
    state.sides.foe.life = -3;
  } else {
    Object.assign(state.sides.player, { life: -2, dealt: 17, cut: 6 });
    state.sides.foe.life = 5;
  }
  return state;
}

/**
 * The moment after FLY!: the rival's face-down cards have flipped, the Ricefield Sky is won,
 * its two enemy kites tumble with cut strings and the damage flies at the rival's life.
 */
function battleMoment(api, state, intent) {
  const { game, table } = api;
  for (const lane of state.lanes) for (const c of [...lane.foe.kites, ...lane.foe.tricks]) c.hidden = false;
  state.sides.foe.life = 8;
  state.sides.player.cut = 6;
  state.sides.player.dealt = 14;
  state.log.unshift('R5 Sawah: You win 13-9 (3 dmg, cut 2)');
  state.playedThisRound = [];
  for (const k of state.lanes[1].player.kites) k.fresh = false;
  game.ui = { selected: null, intent, busy: true, reveal: true };
  renderTable(table, state, game.ui);

  const lane = table.querySelector('.lane[data-lane="0"]');
  lane.classList.add('judging');
  laneBanner(lane, 'CUT!<small>3 damage &middot; Monsoon + Formation + Edge</small>', 'won docked');
  const falling = state.lanes[0].foe.kites.map((k) => cardElement(k));
  falling[0]?.classList.add('tumbling', 'tumble-a');
  falling[1]?.classList.add('tumbling', 'tumble-b');
  lane.querySelectorAll('.foe-row .slot').forEach((s) => s.classList.add('snapped'));

  const stageBox = document.getElementById('stage').getBoundingClientRect();
  const k = stageBox.width / 1280;
  const bar = table.querySelector('.foe-who .life-bar').getBoundingClientRect();
  floatText(table.querySelector('.fx-layer'), (bar.left - stageBox.left + bar.width + 34) / k, (bar.top - stageBox.top - 6) / k, '-3', 'dmg-foe');
  table.querySelector('.lane[data-lane="1"]').classList.add('danger');
}

export function runShot(name, api) {
  setInstant(true);
  document.body.classList.add('shot');
  const { game, table, overlay, backdrop } = api;
  if (name === 'title') {
    api.toTitle();
  } else if (name === 'table' || name === 'plan') {
    const rival = RIVALS[2];
    closeScreen(overlay);
    table.classList.remove('hidden');
    paintBackdrop(backdrop, 'gold', 8);
    const state = midGame(api, rival);
    game.state = state;
    const foePlays = [
      { laneIdx: 1, card: state.lanes[1].foe.kites[1] },
      { laneIdx: 1, card: state.lanes[1].foe.tricks[0] },
    ];
    const intent = describeIntent(state, foePlays, rival);
    if (name === 'plan') {
      game.ui = { selected: state.sides.player.hand[1].uid, intent, busy: false, reveal: false };
      renderTable(table, state, game.ui);
    } else {
      battleMoment(api, state, { ...intent, cards: 0 });
    }
  } else if (name === 'win') {
    const campaign = createCampaign();
    campaign.stage = 1;
    game.campaign = campaign;
    paintBackdrop(backdrop, 'storm', 8);
    table.classList.add('hidden');
    const state = finishedMatch(api, RIVALS[1], 'player');
    showVictory(overlay, state, { choices: ['eclipse-moon', 'kingfisher-blade', 'elder-banyan'], onPick: () => {}, frozen: 0.35 });
  } else if (name === 'loss') {
    paintBackdrop(backdrop, 'storm', 6);
    table.classList.add('hidden');
    const state = finishedMatch(api, RIVALS[2], 'foe');
    showDefeat(overlay, state, { killer: 'typhoon-dragon', onRetry: () => {}, onTitle: () => {} });
  }
  requestAnimationFrame(() => requestAnimationFrame(() => { document.body.dataset.ready = '1'; }));
}
