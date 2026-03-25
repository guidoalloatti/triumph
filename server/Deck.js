const { SUITS, RANKS, RANK_VALUES } = require('shared/constants');

function createDeck() {
  const cards = [];
  for (let copy = 0; copy < 2; copy++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          suit,
          rank,
          value: RANK_VALUES[rank],
          id: `${suit}-${rank}-${copy}`
        });
      }
    }
  }
  return cards;
}

function shuffle(deck) {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function deal(deck, numCards, numPlayers) {
  const hands = Array.from({ length: numPlayers }, () => []);
  let idx = 0;
  for (let c = 0; c < numCards; c++) {
    for (let p = 0; p < numPlayers; p++) {
      hands[p].push(deck[idx++]);
    }
  }
  const remaining = deck.slice(idx);
  return { hands, remaining };
}

module.exports = { createDeck, shuffle, deal };
