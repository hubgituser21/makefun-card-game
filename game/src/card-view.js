// The card as an element: cost, suit icon, painted kite, name, ability and a big power badge,
// on a front and a back face so a card can flip. One element per card instance, reused.
import { SUITS, suitIconSVG } from './suits.js';
import { ABILITIES } from './cards.js';
import { cardArt, cardBackArt } from './card-art.js';

const elements = new Map();

function faceHTML(card) {
  const suit = SUITS[card.suit];
  const ability = card.ability ? ABILITIES[card.ability] : null;
  const power = card.type === 'kite'
    ? `<div class="power"><span>${card.power}</span></div>`
    : '<div class="power trick-badge"><span>&#10022;</span></div>';
  return `
    <div class="face front" style="--suit:${suit.color};--suit-dark:${suit.dark};--suit-light:${suit.light}">
      <div class="cost" title="Wind cost"><span>${card.cost}</span></div>
      <div class="suit-mark">${suitIconSVG(card.suit, 30)}</div>
      <div class="art-window"><img class="art" alt="" src="${cardArt(card)}" draggable="false"></div>
      <div class="name">${card.name}</div>
      ${ability ? `<div class="ability"><b>${ability.name}</b><i>${ability.text}</i></div>` : '<div class="ability plain"><b>Kite</b></div>'}
      ${power}
      <div class="scar" title="Sturdy used">&#9888;</div>
    </div>
    <div class="face back"><img alt="" src="${cardBackArt()}" draggable="false"></div>`;
}

/** The element for a card instance, created once and reused so it can slide between places. */
export function cardElement(card) {
  let el = elements.get(card.uid);
  if (!el) {
    el = document.createElement('div');
    el.className = `card suit-${card.suit} ${card.type}`;
    el.dataset.uid = card.uid;
    el.innerHTML = `<div class="card-inner">${faceHTML(card)}</div>`;
    elements.set(card.uid, el);
  }
  el.classList.toggle('scarred', !!card.scarred);
  el.classList.toggle('fresh', !!card.fresh);
  return el;
}

/** A standalone card for menus and reward screens (not tracked for sliding). */
export function staticCard(card, extraClass = '') {
  const el = document.createElement('div');
  el.className = `card suit-${card.suit} ${card.type} ${extraClass}`;
  el.innerHTML = `<div class="card-inner">${faceHTML(card)}</div>`;
  return el;
}

export function backElement(key) {
  let el = elements.get(key);
  if (!el) {
    el = document.createElement('div');
    el.className = 'card down back-only';
    el.dataset.uid = key;
    el.innerHTML = `<div class="card-inner"><div class="face back"><img alt="" src="${cardBackArt()}" draggable="false"></div></div>`;
    elements.set(key, el);
  }
  return el;
}

export function forgetCard(uid) {
  elements.delete(uid);
}

export function allCardElements() {
  return elements;
}
