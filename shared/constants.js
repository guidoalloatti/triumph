const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];

const SUIT_SYMBOLS = {
  hearts: '\u2665',
  diamonds: '\u2666',
  clubs: '\u2663',
  spades: '\u2660'
};

const SUIT_COLORS = {
  hearts: 'red',
  diamonds: 'red',
  clubs: 'black',
  spades: 'black'
};

const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const RANK_VALUES = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7,
  '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

const GAME_STATES = {
  LOBBY: 'LOBBY',
  DEALING: 'DEALING',
  BIDDING: 'BIDDING',
  PLAYING: 'PLAYING',
  TRICK_COMPLETE: 'TRICK_COMPLETE',
  ROUND_SCORING: 'ROUND_SCORING',
  GAME_OVER: 'GAME_OVER'
};

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 10;
const TOTAL_CARDS = 104;
const TOTAL_ROUNDS = 20;

function cardsForRound(roundIndex) {
  if (roundIndex <= 9) return roundIndex + 1;
  if (roundIndex === 10) return 10;
  return 20 - roundIndex;
}

module.exports = {
  SUITS,
  SUIT_SYMBOLS,
  SUIT_COLORS,
  RANKS,
  RANK_VALUES,
  GAME_STATES,
  MIN_PLAYERS,
  MAX_PLAYERS,
  TOTAL_CARDS,
  TOTAL_ROUNDS,
  cardsForRound
};
