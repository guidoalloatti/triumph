const { RANK_VALUES } = require('./constants');

function getValidCards(hand, currentTrick, trumpSuit) {
  if (currentTrick.length === 0) {
    return hand.map(c => c.id);
  }

  const ledSuit = currentTrick[0].card.suit;
  const suitCards = hand.filter(c => c.suit === ledSuit);

  if (suitCards.length === 0) {
    // No cards of led suit — can play anything
    return hand.map(c => c.id);
  }

  if (suitCards.length === 1) {
    // Only one card of suit — must play it
    return suitCards.map(c => c.id);
  }

  // Multiple suit cards: must play highest UNLESS it can't win the trick.
  // A led-suit card can't win if a trump (different from led suit) has already been played.
  const trumpPlayed = ledSuit !== trumpSuit && currentTrick.some(tc => tc.card.suit === trumpSuit);

  if (trumpPlayed) {
    // Trump overrides — no led-suit card can win → free choice among suit cards
    return suitCards.map(c => c.id);
  }

  // Find the current highest card of the led suit already in the trick
  const suitInTrick = currentTrick.filter(tc => tc.card.suit === ledSuit);
  const highestInTrick = suitInTrick.reduce((best, tc) =>
    RANK_VALUES[tc.card.rank] > RANK_VALUES[best.card.rank] ? tc : best
  ).card;

  // Find player's highest card of the led suit
  const mySorted = [...suitCards].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
  const myHighest = mySorted[0];

  if (RANK_VALUES[myHighest.rank] > RANK_VALUES[highestInTrick.rank]) {
    // Highest card can win → must play it
    return [myHighest.id];
  }

  // Highest can't beat what's already in the trick → free choice among suit cards
  return suitCards.map(c => c.id);
}

function isValidPlay(card, hand, currentTrick, trumpSuit) {
  const validIds = getValidCards(hand, currentTrick, trumpSuit);
  return validIds.includes(card.id);
}

function evaluateTrick(trickCards, trumpSuit) {
  const ledSuit = trickCards[0].card.suit;

  const trumpPlays = trickCards.filter(tc => tc.card.suit === trumpSuit);
  if (trumpPlays.length > 0) {
    let best = trumpPlays[0];
    for (let i = 1; i < trumpPlays.length; i++) {
      if (RANK_VALUES[trumpPlays[i].card.rank] > RANK_VALUES[best.card.rank]) {
        best = trumpPlays[i];
      }
    }
    return best.playerId;
  }

  const ledPlays = trickCards.filter(tc => tc.card.suit === ledSuit);
  let best = ledPlays[0];
  for (let i = 1; i < ledPlays.length; i++) {
    if (RANK_VALUES[ledPlays[i].card.rank] > RANK_VALUES[best.card.rank]) {
      best = ledPlays[i];
    }
  }
  return best.playerId;
}

module.exports = { getValidCards, isValidPlay, evaluateTrick };
