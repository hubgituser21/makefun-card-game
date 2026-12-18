// Full-screen scenes over the table: title, rival introduction, victory with reward choice,
// defeat, campaign champion and the how-to-play sheet. Each takes callbacks for its buttons.
import { CARD_BY_ID, makeCard } from './cards.js';
import { SUITS, KITE_SUITS, suitIconSVG } from './suits.js';
import { staticCard } from './card-view.js';
import { portraitSVG, PLAYER_PALETTE, RIVAL_HAT } from './portraits.js';
import { RIVALS } from './campaign.js';
import { wheelSVG } from './render-table.js';
import { kiteConfetti } from './animations.js';
import { PERSONALITIES } from './opponent-ai.js';

function button(label, key, onClick, cls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `menu-btn ${cls}`;
  b.innerHTML = `<span>${label}</span><kbd>${key}</kbd>`;
  b.addEventListener('click', onClick);
  return b;
}

function screen(overlay, cls, html) {
  overlay.innerHTML = '';
  const el = document.createElement('div');
  el.className = `screen ${cls}`;
  el.innerHTML = html;
  overlay.appendChild(el);
  overlay.classList.add('open');
  return el;
}

export function closeScreen(overlay) {
  overlay.classList.remove('open');
  overlay.innerHTML = '';
}

function campaignPath(stage) {
  return `<div class="path">${RIVALS.map((r, i) => `
    <div class="path-node ${i < stage ? 'done' : i === stage ? 'now' : ''}">
      ${portraitSVG(r.palette, RIVAL_HAT[r.id], 54)}<span>${r.name}</span></div>${i < RIVALS.length - 1 ? '<i class="path-line"></i>' : ''}`).join('')}</div>`;
}

export function showTitle(overlay, { onStart, onHelp, onQuick }) {
  const el = screen(overlay, 'title-screen', `
    <div class="title-kite"></div>
    <h1 class="logo"><span class="logo-a">LAYANG</span><span class="logo-b">DUEL</span></h1>
    <p class="tagline">Cut your rival's string. A kite-fighting card duel on the monsoon wind.</p>
    <div class="showcase"></div>
    <div class="menu"></div>
    <div class="suit-legend">${KITE_SUITS.map((s) => `<span>${suitIconSVG(s, 22)} ${SUITS[s].name}</span>`).join('')}
      <span class="legend-wheel">Badai &gt; Bambu &gt; Hujan &gt; Senja &gt; Badai</span></div>
    <div class="rival-row">${RIVALS.map((r) => `<span>${portraitSVG(r.palette, RIVAL_HAT[r.id], 46)}<b>${r.name}</b><small>${r.title}</small></span>`).join('')}</div>
    <div class="title-foot">3 rivals &middot; 25 painted kites &middot; mouse or keyboard &middot; M mutes</div>`);
  const show = el.querySelector('.showcase');
  ['typhoon-dragon', 'rainbow-serpent', 'glass-string', 'jungle-crown', 'sunset-phoenix'].forEach((id, i) => {
    const c = staticCard(makeCard(id), 'showcase-card');
    c.style.setProperty('--i', String(i - 2));
    show.appendChild(c);
  });
  const menu = el.querySelector('.menu');
  menu.append(button('Start Campaign', 'Enter', onStart, 'primary'), button('Quick Duel', 'Q', onQuick), button('How to Play', 'H', onHelp));
  return el;
}

export function showRivalIntro(overlay, campaign, rival, onGo) {
  const el = screen(overlay, 'intro-screen', `
    <div class="intro-match">Match ${campaign.stage + 1} of ${RIVALS.length}</div>
    ${campaignPath(campaign.stage)}
    <div class="intro-card">
      <div class="intro-portrait">${portraitSVG(rival.palette, RIVAL_HAT[rival.id], 180)}</div>
      <div class="intro-text">
        <h2>${rival.name}</h2><h3>${rival.title}</h3>
        <p>${rival.intro}</p>
        <div class="intro-stats"><span>&#10084; ${rival.life} life</span><span>${PERSONALITIES[rival.style].label}</span><span>${rival.deck.length} cards</span></div>
      </div>
    </div>
    <div class="menu"></div>`);
  el.querySelector('.menu').append(button('Fly!', 'Enter', onGo, 'primary'));
  return el;
}

function statsHTML(state) {
  const me = state.sides.player;
  return `<div class="stats">
    <div><b>${state.round}</b><span>Rounds</span></div>
    <div><b>${me.dealt}</b><span>Damage dealt</span></div>
    <div><b>${me.cut}</b><span>Strings cut</span></div>
    <div><b>${Math.max(0, me.life)}</b><span>Life left</span></div></div>`;
}

/** Both life totals at the end of the duel, as two bars. */
function finalLives(state) {
  const row = (name, side, cls) => {
    const pct = Math.max(0, Math.min(100, (100 * side.life) / side.maxLife));
    return `<div class="final-life ${cls}"><span>${name}</span><i><em style="width:${pct}%"></em></i><b>${Math.max(0, side.life)}/${side.maxLife}</b></div>`;
  };
  return `<div class="final-lives">${row('You', state.sides.player, 'mine')}${row(state.foeDef.name, state.sides.foe, 'theirs')}</div>`;
}

export function showVictory(overlay, state, { choices, onPick, onTitle, champion = false, frozen = null }) {
  const rival = state.foeDef;
  const el = screen(overlay, 'win-screen', `
    <div class="confetti"></div>
    <div class="hero-kite soar"><i></i></div>
    <div class="win-rays"></div>
    <div class="result-head">
      <div class="result-portraits">${portraitSVG(PLAYER_PALETTE, 'player', 96)}<span class="beat">&#10022;</span><div class="loser-portrait">${portraitSVG(rival.palette, RIVAL_HAT[rival.id], 78)}<i class="cut-line"></i></div></div>
      <h1 class="result-title win">VICTORY!</h1>
      <p class="result-sub">${champion ? 'You are the champion of the monsoon festival!' : `${rival.name}'s last kite tumbles out of the sky.`}</p>
      <p class="quote">${rival.name}: &ldquo;${rival.concede}&rdquo;</p>
    </div>
    ${statsHTML(state)}
    ${choices ? '<div class="reward-title">Choose a kite for your deck</div><div class="rewards"></div>' : '<div class="trophy"></div>'}
    <div class="menu"></div>`);
  kiteConfetti(el.querySelector('.confetti'), 80, 5, frozen);
  if (choices) {
    const row = el.querySelector('.rewards');
    choices.forEach((id, i) => {
      const card = staticCard(makeCard(id), 'reward-card');
      card.dataset.key = String(i + 1);
      card.innerHTML += `<kbd class="pick-key">${i + 1}</kbd>`;
      card.addEventListener('click', () => onPick(id));
      row.appendChild(card);
    });
  } else {
    el.querySelector('.trophy').innerHTML = `<div class="trophy-cup">&#127942;</div>`;
    el.querySelector('.menu').append(button('Play again', 'Enter', onTitle, 'primary'));
  }
  return el;
}

export function showDefeat(overlay, state, { onRetry, onTitle, killer }) {
  const rival = state.foeDef;
  const el = screen(overlay, 'loss-screen', `
    <div class="rain"></div>
    <div class="hero-kite fallen"><i></i></div>
    <div class="result-head">
      <div class="result-portraits">${portraitSVG(rival.palette, RIVAL_HAT[rival.id], 96)}<span class="beat lose">&#10022;</span><div class="loser-portrait">${portraitSVG(PLAYER_PALETTE, 'player', 78)}<i class="cut-line"></i></div></div>
      <h1 class="result-title loss">DEFEAT</h1>
      <p class="result-sub">Your string is cut. ${rival.name} takes the sky.</p>
      <p class="quote">${rival.name}: &ldquo;${rival.taunt}&rdquo;</p>
    </div>
    ${statsHTML(state)}
    <div class="killer"><div class="killer-label">The kite that cut you</div><div class="killer-card"></div>
      <div class="tip"><b>Tip</b> ${rival.intro} Read the intent bubble, then answer with the suit that beats it on the wheel.${finalLives(state)}</div></div>
    <div class="menu"></div>`);
  if (killer) el.querySelector('.killer-card').appendChild(staticCard(makeCard(killer), 'killer-kite'));
  const rain = el.querySelector('.rain');
  for (let i = 0; i < 90; i++) {
    const d = document.createElement('i');
    d.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${-((i * 0.137) % 1.2)}s;animation-duration:${0.7 + (i % 5) * 0.12}s`;
    rain.appendChild(d);
  }
  el.querySelector('.menu').append(button('Try again', 'Enter', onRetry, 'primary'), button('Title', 'Esc', onTitle));
  return el;
}

export function showHelp(overlay, onClose) {
  const el = screen(overlay, 'help-screen', `
    <h2>How to play</h2>
    <div class="help-grid">
      <ol>
        <li><b>Wind</b> is your energy: it grows each round (2, 3, 4 ... up to 8). Each card costs wind.</li>
        <li><b>Fly kites</b> into the three skies, up to 2 per side. Pick a card (click or 1-5), then a sky (click or A S D).</li>
        <li>Your rival lays its cards <b>face down first</b> and shows its <b>intent</b>: the sky it pushes and the suit it rides. Counter it.</li>
        <li>Press <b>FLY!</b> (Space). Cards flip, and each sky's stronger side wins: the loser's kites are <b>cut</b>, and the loser takes the margin as damage (up to 3, plus Glass String and Sharp bonuses).</li>
        <li>Winning kites stay aloft for the next round. Bring a rival to 0 life to win.</li>
      </ol>
      <div class="help-side">
        ${wheelSVG()}
        <ul class="combo-list">
          <li><b>Wheel edge +2</b> your kite's suit beats an enemy kite in the sky</li>
          <li><b>Formation +2</b> two kites of one suit in a sky</li>
          <li><b>Monsoon +1</b> each kite of today's monsoon suit</li>
          <li><b>Glass String</b> +2 power, +2 damage on a win</li>
          <li><b>Tug &amp; Release</b> +1 each, your kites cannot be cut</li>
          <li><b>Sudden Gust</b> enemy kites there -2 each</li>
        </ul>
      </div>
    </div>
    <div class="menu"></div>`);
  el.querySelector('.menu').append(button('Got it', 'Esc', onClose, 'primary'));
  return el;
}

export function cardName(id) {
  return CARD_BY_ID[id]?.name ?? id;
}
