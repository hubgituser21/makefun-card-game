// The duel table: rival bar and intent bubble, the three skies, the wind wheel, the monsoon,
// the battle log, the player's life and wind, and the hand. Card elements are reused, so
// every move slides (see animations.js flipCards).
import { SUITS, KITE_SUITS, BEATS, suitIconSVG, counterOf } from './suits.js';
import { skyPower, judgeSky } from './combos.js';
import { SKIES, ROUND_LIMIT, isUndoable, playBlocker } from './rules.js';
import { cardElement, backElement } from './card-view.js';
import { portraitSVG, PLAYER_PALETTE, RIVAL_HAT } from './portraits.js';
import { PERSONALITIES } from './opponent-ai.js';

const $ = (sel, root = document) => root.querySelector(sel);

export function buildTable(root) {
  root.innerHTML = `
    <div class="foe-bar">
      <div class="who foe-who"><div class="portrait-slot"></div>
        <div class="who-text"><div class="who-name"></div><div class="who-title"></div>
          <div class="life-bar"><div class="life-fill"></div><span class="life-num"></span></div></div></div>
      <div class="foe-hand"></div><div class="foe-count"></div>
      <div class="intent"></div>
    </div>
    <div class="side-panel left-panel">
      <div class="panel-title">Wind Wheel</div>
      <div class="wheel"></div>
      <div class="monsoon"></div>
    </div>
    <div class="lanes">${SKIES.map((s, i) => `
      <div class="lane" data-lane="${i}">
        <div class="lane-head"><span class="key">${s.key}</span><span class="lane-name">${s.name}</span><span class="target-flag"></span></div>
        <div class="row foe-row"><div class="slot"></div><div class="slot"></div><div class="tricks"></div></div>
        <div class="clash"></div>
        <div class="row player-row"><div class="slot"></div><div class="slot"></div><div class="tricks"></div></div>
        <div class="lane-hint"></div>
      </div>`).join('')}
    </div>
    <div class="side-panel right-panel">
      <div class="round-box"></div>
      <div class="piles"></div>
      <div class="panel-title small">Battle log</div>
      <ol class="log"></ol>
    </div>
    <div class="player-bar">
      <div class="who player-who"><div class="portrait-slot">${portraitSVG(PLAYER_PALETTE, 'player', 74)}</div>
        <div class="who-text"><div class="who-name">You</div>
          <div class="life-bar mine"><div class="life-fill"></div><span class="life-num"></span></div>
          <div class="wind-orbs"></div></div></div>
    </div>
    <div class="hand"></div>
    <div class="fly-zone">
      <button class="fly-btn" type="button"><span>FLY!</span><small>Space</small></button>
      <div class="fly-help">Pick a card (1-5), then a sky (A S D).<br>Click your new kite to take it back.</div>
    </div>
    <div class="fx-layer"></div>
    <div class="toast"></div>`;
  $('.wheel', root).innerHTML = wheelSVG();
}

/** The suit wheel: four suits round a ring, arrows pointing at the suit each one beats. */
export function wheelSVG() {
  const pos = { storm: [100, 28], bamboo: [172, 100], rain: [100, 172], dusk: [28, 100] };
  let arrows = '';
  for (const s of KITE_SUITS) {
    const [x1, y1] = pos[s];
    const [x2, y2] = pos[BEATS[s]];
    const mx = (x1 + x2) / 2 + (100 - (x1 + x2) / 2) * -0.35;
    const my = (y1 + y2) / 2 + (100 - (y1 + y2) / 2) * -0.35;
    const t = 0.32;
    const sx = x1 + (mx - x1) * t * 1.2, sy = y1 + (my - y1) * t * 1.2;
    const ex = x2 + (mx - x2) * t * 1.2, ey = y2 + (my - y2) * t * 1.2;
    arrows += `<path d="M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}" stroke="${SUITS[s].color}" stroke-width="5" fill="none" marker-end="url(#ah-${s})" stroke-linecap="round"/>`;
  }
  const markers = KITE_SUITS.map((s) => `<marker id="ah-${s}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${SUITS[s].color}"/></marker>`).join('');
  const nodes = KITE_SUITS.map((s) => {
    const [x, y] = pos[s];
    return `<g class="wheel-node node-${s}" transform="translate(${x} ${y})"><circle r="25" fill="#1b2135" stroke="${SUITS[s].color}" stroke-width="4"/>
      <g transform="translate(-16 -19)">${suitIconSVG(s, 32).replace('<svg', '<svg x="0" y="0"')}</g>
      <text y="38" text-anchor="middle" class="wheel-label">${SUITS[s].name}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 200 212" width="200" height="212"><defs>${markers}</defs>
    <circle cx="100" cy="100" r="54" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" stroke-dasharray="4 6"/>
    <text x="100" y="96" text-anchor="middle" class="wheel-center">beats</text>
    <text x="100" y="112" text-anchor="middle" class="wheel-center sub">+2 power</text>
    ${arrows}${nodes}</svg>`;
}

function lifeBar(el, life, max) {
  const pct = Math.max(0, Math.min(1, life / max));
  $('.life-fill', el).style.width = `${pct * 100}%`;
  $('.life-num', el).innerHTML = `&#10084; ${Math.max(0, life)}<small>/${max}</small>`;
  el.classList.toggle('low', pct <= 0.3);
}

/** A copy of a sky with the rival's hidden cards taken out: what the player can see. */
function visibleLane(lane) {
  return {
    player: lane.player,
    foe: { kites: lane.foe.kites.filter((k) => !k.hidden), tricks: lane.foe.tricks.filter((t) => !t.hidden) },
  };
}

function chips(power, side) {
  return power.parts.filter((p) => p.key !== 'base').map((p) => `<span class="chip chip-${p.key} ${side}">${p.label} ${p.value > 0 ? '+' : ''}${p.value}</span>`).join('');
}

function renderClash(el, state, lane, laneIdx, ui) {
  const showAll = state.phase !== 'plan' || ui.reveal;
  const view = showAll ? lane : visibleLane(lane);
  const p = skyPower(view, 'player', state.monsoon);
  const f = skyPower(view, 'foe', state.monsoon);
  const hidden = !showAll && (lane.foe.kites.some((k) => k.hidden) || lane.foe.tricks.some((t) => t.hidden));
  const hasAny = lane.player.kites.length || lane.foe.kites.length;
  let lead = '';
  if (hasAny && !hidden) lead = p.total > f.total ? 'lead-player' : f.total > p.total ? 'lead-foe' : 'lead-tie';
  if (hidden) lead = 'lead-unknown';
  el.className = `clash ${lead}`;
  el.innerHTML = `
    <div class="clash-chips foe">${chips(f, 'foe')}</div>
    <div class="clash-score">
      <span class="pow foe-pow">${hidden ? `${f.total}<em>+?</em>` : f.total}</span>
      <span class="vs">VS</span>
      <span class="pow player-pow">${p.total}</span>
    </div>
    <div class="clash-chips player">${chips(p, 'player')}</div>`;
  const verdict = judgeSky(view, state.monsoon);
  el.dataset.forecast = hidden ? '' : verdict.winner || '';
}

function placeRow(rowEl, side, state, ui) {
  const slots = rowEl.querySelectorAll('.slot');
  slots.forEach((s, i) => {
    const kite = side.kites[i];
    if (!kite) { if (s.firstChild && !s.firstChild.dataset.falling) s.replaceChildren(); return; }
    const el = cardElement(kite);
    el.classList.toggle('down', !!kite.hidden && !ui.reveal);
    el.classList.toggle('undoable', isUndoable(state, kite.uid));
    if (el.parentNode !== s) s.replaceChildren(el);
  });
  const tricks = rowEl.querySelector('.tricks');
  const els = side.tricks.map((t) => {
    const el = cardElement(t);
    el.classList.toggle('down', !!t.hidden && !ui.reveal);
    el.classList.toggle('undoable', isUndoable(state, t.uid));
    return el;
  });
  if (els.length !== tricks.children.length || els.some((e, i) => tricks.children[i] !== e)) tricks.replaceChildren(...els);
}

function renderIntent(el, state, ui) {
  const intent = ui.intent;
  if (!intent || state.phase === 'over') { el.innerHTML = ''; el.className = 'intent'; return; }
  const def = state.foeDef;
  const suitIcon = intent.suit ? suitIconSVG(intent.suit, 34) : '<span class="intent-wait">&#8230;</span>';
  const counter = intent.suit ? `<span class="hint">${suitIconSVG(counterOf(intent.suit), 18)} ${intent.hint}</span>` : intent.hint ? `<span class="hint">${intent.hint}</span>` : '';
  el.className = `intent mode-${intent.mode}`;
  el.innerHTML = `
    <div class="intent-label">${def.name.split(' ').pop()}'s intent <b>${PERSONALITIES[def.style].label}</b></div>
    <div class="intent-body">${suitIcon}<span class="intent-text">${intent.text}</span></div>
    <div class="intent-foot">${intent.cards ? `<span class="facedown">&#9638; ${intent.cards} card${intent.cards > 1 ? 's' : ''} face down</span>` : ''}${counter}</div>`;
}

function renderHand(handEl, state, ui) {
  const hand = state.sides.player.hand;
  const n = hand.length;
  const spacing = Math.min(124, 640 / Math.max(1, n - 1));
  const els = hand.map((card, i) => {
    const el = cardElement(card);
    el.classList.remove('down', 'undoable');
    const off = i - (n - 1) / 2;
    el.style.left = `${380 + off * spacing - 64}px`;
    el.style.top = `${Math.abs(off) * Math.abs(off) * 4}px`;
    el.style.rotate = `${off * 4}deg`;
    el.style.zIndex = String(10 + i);
    el.dataset.key = String(i + 1);
    const affordable = card.cost <= state.sides.player.wind && state.phase === 'plan';
    el.classList.toggle('unaffordable', !affordable);
    el.classList.toggle('selected', ui.selected === card.uid);
    return el;
  });
  for (const el of [...handEl.children]) if (!els.includes(el)) el.remove();
  els.forEach((el) => { if (el.parentNode !== handEl) handEl.appendChild(el); });
}

function renderFoeHand(el, state) {
  const n = state.sides.foe.hand.length;
  const backs = [];
  for (let i = 0; i < n; i++) {
    const b = backElement(`foe-back-${i}`);
    const off = i - (n - 1) / 2;
    b.style.left = `${150 + off * 40 - 32}px`;
    b.style.rotate = `${off * 7}deg`;
    b.style.top = `${Math.abs(off) * 4}px`;
    backs.push(b);
  }
  for (const c of [...el.children]) if (!backs.includes(c)) c.remove();
  backs.forEach((b) => { if (b.parentNode !== el) el.appendChild(b); });
}

export function renderTable(root, state, ui) {
  const foe = state.sides.foe;
  const me = state.sides.player;
  const def = state.foeDef;
  const foeWho = $('.foe-who', root);
  if (foeWho.dataset.rival !== def.id) {
    $('.portrait-slot', foeWho).innerHTML = portraitSVG(def.palette, RIVAL_HAT[def.id], 84);
    foeWho.dataset.rival = def.id;
  }
  $('.who-name', foeWho).textContent = def.name;
  $('.who-title', foeWho).textContent = def.title;
  lifeBar($('.life-bar', foeWho), foe.life, foe.maxLife);
  lifeBar($('.player-bar .life-bar', root), me.life, me.maxLife);

  const orbs = [];
  const total = Math.max(me.maxWind, me.wind);
  for (let i = 0; i < total; i++) orbs.push(`<span class="orb ${i < me.wind ? 'full' : ''}"></span>`);
  $('.wind-orbs', root).innerHTML = `<span class="wind-label">WIND</span>${orbs.join('')}<b>${me.wind}</b>`;

  renderFoeHand($('.foe-hand', root), state);
  const n = foe.hand.length;
  $('.foe-count', root).innerHTML = `<b>${n}</b>card${n === 1 ? '' : 's'} in hand`;
  renderIntent($('.intent', root), state, ui);

  const m = SUITS[state.monsoon];
  $('.monsoon', root).innerHTML = `<div class="panel-title small">Today's monsoon</div>
    <div class="monsoon-body" style="--suit:${m.color}">${suitIconSVG(state.monsoon, 40)}<div><b>${m.name}</b><span>${m.english} kites +1</span></div></div>`;
  root.querySelectorAll('.wheel-node').forEach((n) => n.classList.toggle('monsoon-on', n.classList.contains(`node-${state.monsoon}`)));

  $('.round-box', root).innerHTML = `<span>Round</span><b>${state.round}</b><small>of ${ROUND_LIMIT}</small>`;
  $('.piles', root).innerHTML = `<div><b>${me.deck.draw.length}</b><span>Deck</span></div><div><b>${me.deck.discard.length}</b><span>Fallen</span></div><div><b>${me.cut}</b><span>Cut</span></div>`;
  $('.log', root).innerHTML = state.log.slice(0, 5).map((l) => `<li class="${l.includes(': You') ? 'good' : 'bad'}">${l}</li>`).join('') || '<li class="muted">No strings cut yet.</li>';

  const selected = ui.selected ? me.hand.find((c) => c.uid === ui.selected) : null;
  state.lanes.forEach((lane, i) => {
    const laneEl = root.querySelector(`.lane[data-lane="${i}"]`);
    placeRow($('.foe-row', laneEl), lane.foe, state, ui);
    placeRow($('.player-row', laneEl), lane.player, state, ui);
    renderClash($('.clash', laneEl), state, lane, i, ui);
    const targeted = ui.intent && ui.intent.laneIdx === i && state.phase === 'plan';
    laneEl.classList.toggle('targeted', !!targeted);
    $('.target-flag', laneEl).innerHTML = targeted ? '&#9873; target' : '';
    const blocker = selected ? playBlocker(state, 'player', selected, i) : null;
    laneEl.classList.toggle('can-drop', !!selected && !blocker);
    laneEl.classList.toggle('no-drop', !!selected && !!blocker);
    $('.lane-hint', laneEl).textContent = selected ? (blocker || `Press ${SKIES[i].key} to fly here`) : '';
  });

  renderHand($('.hand', root), state, ui);
  const fly = $('.fly-btn', root);
  fly.disabled = state.phase !== 'plan' || ui.busy;
  fly.classList.toggle('launched', state.phase === 'plan' && !!ui.busy);
  fly.classList.toggle('ready', state.phase === 'plan' && !ui.busy && (me.wind === 0 || !me.hand.some((c) => c.cost <= me.wind)));
}

export function showToast(root, text) {
  const t = $('.toast', root);
  t.textContent = text;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
}
