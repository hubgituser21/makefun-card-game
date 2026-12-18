// Layang Duel: boots the stage and runs the flow of play: title, campaign, rounds and battles.
import { createRng } from './rng.js';
import { createMatch, startRound, playCard, unplayCard, resolveRound, playBlocker, SKIES } from './rules.js';
import { planTurn } from './opponent-ai.js';
import { createCampaign, currentRival, rewardChoices, claimReward, RIVALS } from './campaign.js';
import { STARTER_DECK } from './deck.js';
import { buildTable, renderTable, showToast } from './render-table.js';
import { cardElement } from './card-view.js';
import { paintBackdrop } from './sky-backdrop.js';
import { flipCards, revealCards, floatText, laneBanner, cutKite, shake, wait, setStageScale } from './animations.js';
import { showTitle, showRivalIntro, showVictory, showDefeat, showHelp, closeScreen } from './screens.js';
import { bindInput } from './input.js';
import { sfx, unlockAudio, toggleMute, startMusic } from './audio.js';
import { comboNames } from './combos.js';
import { runShot } from './shots.js';

const stage = document.getElementById('stage');
const table = document.getElementById('table');
const overlay = document.getElementById('overlay');
const backdrop = document.getElementById('backdrop');

const params = new URLSearchParams(location.search);
const rng = createRng(Number(params.get('seed')) || Date.now());

const game = {
  campaign: null,
  state: null,
  quick: false,
  ui: { selected: null, intent: null, busy: false, reveal: false },
};

function fitStage() {
  const k = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  setStageScale(k);
}

function render() {
  if (game.state) renderTable(table, game.state, game.ui);
}

function point(sel) {
  const r = table.querySelector(sel).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Where a newly shown card flies in from: the player's deck, or the rival's hand. */
function enterPoint(el) {
  if (el.closest('.hand')) return point('.piles');
  if (el.closest('.foe-row')) return point('.foe-hand');
  return null;
}

// ---- flow -------------------------------------------------------------------------------------

function toTitle() {
  game.state = null;
  game.campaign = null;
  paintBackdrop(backdrop, 'dusk', 16);
  table.classList.add('hidden');
  showTitle(overlay, {
    onStart: () => { game.quick = false; game.campaign = createCampaign(); toIntro(); },
    onQuick: () => { game.quick = true; startMatch(RIVALS[rng.int(RIVALS.length)], STARTER_DECK); },
    onHelp: () => showHelp(overlay, toTitle),
  });
}

function toIntro() {
  const rival = currentRival(game.campaign);
  paintBackdrop(backdrop, ['day', 'storm', 'gold'][game.campaign.stage] || 'dusk', 10);
  table.classList.add('hidden');
  showRivalIntro(overlay, game.campaign, rival, () => startMatch(rival, game.campaign.deck));
}

export function startMatch(rival, deck) {
  closeScreen(overlay);
  table.classList.remove('hidden');
  paintBackdrop(backdrop, { danu: 'day', sari: 'storm', kelana: 'gold' }[rival.id] || 'dusk', 8);
  game.state = createMatch({ playerDeck: deck, foe: rival, rng });
  game.ui = { selected: null, intent: null, busy: false, reveal: false };
  game.lastDeck = deck;
  game.lastRival = rival;
  table.querySelector('.fx-layer').replaceChildren();
  table.querySelectorAll('.lane-banner').forEach((b) => b.remove());
  newRound();
}

async function newRound() {
  const state = game.state;
  game.ui.busy = true;
  startRound(state);
  const plan = planTurn(state, rng);
  for (const p of plan.plays) playCard(state, 'foe', p.uid, p.laneIdx);
  game.ui.intent = plan.intent;
  game.ui.reveal = false;
  game.ui.selected = null;
  const dealt = state.sides.player.hand.length;
  for (let i = 0; i < Math.min(dealt, 5); i++) sfx.deal(i);
  await flipCards(table, render, { enterFrom: enterPoint, stagger: 90, duration: 480 });
  game.ui.busy = false;
  render();
}

function selectCard(uid) {
  const state = game.state;
  if (!state || game.ui.busy || state.phase !== 'plan') return;
  const card = state.sides.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (game.ui.selected === uid) { game.ui.selected = null; render(); return; }
  if (card.cost > state.sides.player.wind) { sfx.error(); showToast(table, `${card.name} needs ${card.cost} wind`); }
  game.ui.selected = uid;
  sfx.select();
  render();
}

async function playToLane(laneIdx) {
  const state = game.state;
  if (!state || game.ui.busy || !game.ui.selected) return;
  const card = state.sides.player.hand.find((c) => c.uid === game.ui.selected);
  const blocker = playBlocker(state, 'player', card, laneIdx);
  if (blocker) { sfx.error(); showToast(table, blocker); shake(table.querySelector(`.lane[data-lane="${laneIdx}"]`), 5); return; }
  let result;
  game.ui.selected = null;
  sfx.whoosh();
  await flipCards(table, () => { result = playCard(state, 'player', card.uid, laneIdx); render(); }, { enterFrom: enterPoint });
  for (const fx of result?.effects ?? []) {
    if (fx.kind === 'draw') showToast(table, `Scout: you draw ${fx.card.name}`);
    if (fx.kind === 'breeze') showToast(table, 'Breeze: +1 wind next round');
    if (fx.kind === 'reel') showToast(table, `Reel In: ${fx.cards.length} kite${fx.cards.length === 1 ? '' : 's'} back to hand`);
  }
}

async function takeBack(uid) {
  if (game.ui.busy) return;
  await flipCards(table, () => { if (unplayCard(game.state, uid)) render(); });
}

/** Fly! Flip the rival's cards, judge each sky, cut strings, deal damage. */
async function fly() {
  const state = game.state;
  if (!state || game.ui.busy || state.phase !== 'plan') return;
  game.ui.busy = true;
  game.ui.selected = null;
  render();

  // 1. reveal the rival's face-down cards
  const hidden = [];
  for (const lane of state.lanes) for (const c of [...lane.foe.kites, ...lane.foe.tricks]) if (c.hidden) hidden.push(c);
  game.ui.reveal = true;
  const els = hidden.map((c) => cardElement(c));
  await revealCards(els, (i) => sfx.flip(i));
  for (const c of hidden) c.hidden = false;
  render();
  await wait(500);

  // 2. judge each sky in turn
  const results = resolveRound(state);
  for (const r of results) {
    const laneEl = table.querySelector(`.lane[data-lane="${r.laneIdx}"]`);
    if (!r.winner) {
      if (state.lanes[r.laneIdx].player.kites.length || state.lanes[r.laneIdx].foe.kites.length) laneBanner(laneEl, 'TIE', 'tie');
      continue;
    }
    laneEl.classList.add('judging');
    const mine = r.winner === 'player';
    const combos = comboNames(r[r.winner]);
    if (combos.length) sfx.combo();
    laneBanner(laneEl, `${mine ? 'CUT!' : 'LOST'}<small>${r.damage} damage${combos.length ? ` &middot; ${combos.join(' + ')}` : ''}</small>`, mine ? 'won' : 'lost');
    r.cut.forEach((k, i) => { sfx.snap(i); cutKite(cardElement(k), mine ? 1 : -1); });
    await wait(450);
    const target = table.querySelector(mine ? '.foe-who .life-bar' : '.player-bar .life-bar');
    const tr = target.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const k = sr.width / 1280;
    floatText(table.querySelector('.fx-layer'), (tr.left - sr.left + tr.width / 2) / k, (tr.top - sr.top) / k, `-${r.damage}`, mine ? 'dmg-foe' : 'dmg-player');
    sfx.hit();
    shake(target.closest('.who'), 7);
    renderTable(table, state, game.ui);
    await wait(650);
    laneEl.classList.remove('judging');
  }
  await wait(500);
  table.querySelectorAll('.lane-banner').forEach((b) => b.remove());
  game.ui.reveal = false;
  await flipCards(table, render);

  if (state.phase === 'over') return endMatch();
  newRound();
}

function endMatch() {
  const state = game.state;
  game.ui.busy = true;
  setTimeout(() => {
    if (state.winner === 'player') {
      sfx.win();
      const camp = game.campaign;
      if (game.quick || !camp) {
        showVictory(overlay, state, { choices: null, champion: false, onTitle: toTitle });
        return;
      }
      if (camp.stage === RIVALS.length - 1) {
        claimReward(camp, null);
        showVictory(overlay, state, { choices: null, champion: true, onTitle: toTitle });
        return;
      }
      showVictory(overlay, state, {
        choices: rewardChoices(camp, rng),
        onPick: (id) => { claimReward(camp, id); toIntro(); },
      });
    } else {
      sfx.lose();
      showDefeat(overlay, state, {
        killer: killerCard(state),
        onRetry: () => startMatch(game.lastRival, game.lastDeck),
        onTitle: toTitle,
      });
    }
  }, 600);
}

/** The strongest rival kite still flying: shown on the defeat screen. */
function killerCard(state) {
  let best = null;
  for (const lane of state.lanes) for (const k of lane.foe.kites) if (!best || k.power > best.power) best = k;
  return best ? best.id : state.foeDef.deck[0];
}

// ---- input ------------------------------------------------------------------------------------

function screenKey(k) {
  if (k === 'm') { const m = toggleMute(); showToast(table, m ? 'Sound off' : 'Sound on'); return true; }
  if (!overlay.classList.contains('open')) {
    if (k === 'h' && game.state) { showHelp(overlay, () => closeScreen(overlay)); return true; }
    return false;
  }
  const name = k === 'escape' ? 'esc' : k;
  for (const b of overlay.querySelectorAll('button')) {
    if (b.querySelector('kbd')?.textContent.toLowerCase() === name) { b.click(); return true; }
  }
  const reward = overlay.querySelector(`.reward-card[data-key="${k}"]`);
  if (reward) { reward.click(); return true; }
  return true;
}

function boot() {
  window.layangDuel = game; // handy for play-testing from the console
  fitStage();
  window.addEventListener('resize', fitStage);
  buildTable(table);
  bindInput(stage, {
    scale: () => stage.getBoundingClientRect().width / 1280,
    onAnyInput: () => { unlockAudio(); startMusic(); },
    onScreenKey: screenKey,
    onCardPick: (uid, dragging) => { if (dragging) { game.ui.selected = uid; render(); } else selectCard(uid); },
    onCardKey: (i) => { const c = game.state?.sides.player.hand[i]; if (c) selectCard(c.uid); },
    onLanePick: (i) => playToLane(i),
    onFly: fly,
    onCancel: () => { game.ui.selected = null; render(); },
    onTakeBack: takeBack,
    onUndoLast: () => {
      const last = game.state?.playedThisRound.filter((p) => p.side === 'player' && p.undoable).pop();
      if (last) takeBack(last.uid);
    },
  });
  const shot = params.get('shot');
  if (shot) {
    runShot(shot, { game, table, overlay, backdrop, rng, render, startMatch, toTitle, SKIES });
    return;
  }
  toTitle();
}

boot();
