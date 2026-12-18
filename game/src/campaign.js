// The monsoon festival campaign: three rivals in a row, a reward card after each win,
// and the deck the player carries from match to match.
import { STARTER_DECK } from './deck.js';
import { REWARD_POOL } from './cards.js';

export const RIVALS = [
  {
    id: 'danu',
    name: 'Pak Danu',
    title: 'The Old Fisherman',
    style: 'patient',
    life: 18,
    palette: { skin: '#b97a4e', hat: '#d9c38a', cloth: '#2f86d6' },
    deck: ['drizzle-fish', 'drizzle-fish', 'monsoon-ray', 'monsoon-ray', 'cloud-carp', 'cloud-carp', 'rainbow-serpent',
      'sprout-box', 'sprout-box', 'weaver-octagon', 'weaver-octagon', 'ricefield-crane', 'jungle-crown',
      'lotus-moth', 'firefly-star', 'tug-release', 'tug-release', 'glass-string', 'monsoon-ray', 'sprout-box'],
    lines: {
      wait: 'Pak Danu mends his line and waits.',
      defend: 'Pak Danu holds the {sky} with {suit}.',
      attack: 'Pak Danu eases {suit} into the {sky}.',
      raid: 'Pak Danu drifts {suit} over the empty {sky}.',
    },
    intro: 'A patient flyer. He shores up any sky you are winning.',
    taunt: 'Slow and steady, like the tide.',
    concede: 'Ha! Your line sings well, young one.',
  },
  {
    id: 'sari',
    name: 'Sari',
    title: 'The Storm Chaser',
    style: 'storm',
    life: 22,
    palette: { skin: '#c98b5e', hat: '#e0473a', cloth: '#262033' },
    deck: ['ember-sparrow', 'ember-sparrow', 'ember-sparrow', 'thunder-delta', 'thunder-delta', 'cinder-hawk', 'cinder-hawk',
      'typhoon-dragon', 'firefly-star', 'firefly-star', 'lotus-moth', 'lotus-moth', 'twilight-crescent', 'sunset-phoenix',
      'glass-string', 'glass-string', 'sudden-gust', 'sudden-gust', 'thunder-delta', 'cinder-hawk'],
    lines: {
      wait: 'Sari is saving her storm...',
      defend: 'Sari crashes {suit} into your {sky}!',
      attack: 'Sari dives at the {sky} with {suit}!',
      raid: 'Sari storms the open {sky} with {suit}!',
    },
    intro: 'Reckless and fast. She piles everything into one sky.',
    taunt: 'Too slow! The storm waits for no one.',
    concede: 'Fine. Next monsoon, I take the whole sky.',
  },
  {
    id: 'kelana',
    name: 'Juragan Kelana',
    title: 'Master of the Monsoon',
    style: 'master',
    life: 26,
    palette: { skin: '#a8693f', hat: '#e9a722', cloth: '#3aa357' },
    deck: ['thunder-delta', 'cinder-hawk', 'typhoon-dragon', 'cloud-carp', 'rainbow-serpent', 'monsoon-ray', 'kingfisher-blade',
      'ricefield-crane', 'jungle-crown', 'weaver-octagon', 'elder-banyan', 'twilight-crescent', 'sunset-phoenix', 'lotus-moth',
      'golden-garland', 'glass-string', 'sudden-gust', 'tug-release', 'volcano-bat', 'eclipse-moon'],
    lines: {
      wait: 'Kelana watches your strings...',
      defend: 'Kelana answers your {sky} with {suit}.',
      attack: 'Kelana reads your kites: {suit} to the {sky}.',
      raid: 'Kelana claims the {sky} with {suit}.',
    },
    intro: 'He counters what you fly. Change suits to outfox him.',
    taunt: 'I read your kites before you flew them.',
    concede: 'The festival crown is yours. Fly it proudly.',
  },
];

export function createCampaign() {
  return { stage: 0, deck: STARTER_DECK.slice(), wins: 0, rewards: [], cleared: false };
}

export function currentRival(campaign) {
  return RIVALS[Math.min(campaign.stage, RIVALS.length - 1)];
}

/** Three different reward cards to choose from after a win. */
export function rewardChoices(campaign, rng) {
  const pool = REWARD_POOL.filter((id) => !campaign.rewards.includes(id));
  return rng.shuffle(pool.slice()).slice(0, 3);
}

/** Add the chosen card and move on to the next rival. */
export function claimReward(campaign, id) {
  if (id) {
    campaign.deck.push(id);
    campaign.rewards.push(id);
  }
  campaign.stage += 1;
  campaign.wins += 1;
  if (campaign.stage >= RIVALS.length) campaign.cleared = true;
}
