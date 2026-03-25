const { RANK_VALUES, SUITS } = require('shared/constants');
const { getValidCards } = require('shared/validation');

const BOT_NAMES = [
  'Carlos', 'Maria', 'Pedro', 'Ana', 'Luis',
  'Sofia', 'Diego', 'Elena', 'Jorge', 'Lucia'
];

const DIFFICULTY = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard'
};

class BotPlayer {
  constructor(name, difficulty = DIFFICULTY.MEDIUM) {
    this.id = `bot-${name.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.name = name;
    this.difficulty = difficulty;
    this.isBot = true;
    this.score = 0;
    this.connected = true;
  }

  decideBid(hand, trumpSuit, cardsThisRound, existingBids) {
    switch (this.difficulty) {
      case DIFFICULTY.EASY:
        return this._bidEasy(hand, cardsThisRound);
      case DIFFICULTY.MEDIUM:
        return this._bidMedium(hand, trumpSuit, cardsThisRound);
      case DIFFICULTY.HARD:
        return this._bidHard(hand, trumpSuit, cardsThisRound, existingBids);
      default:
        return this._bidMedium(hand, trumpSuit, cardsThisRound);
    }
  }

  decideCard(hand, currentTrick, trumpSuit, myBid, myTricksWon) {
    const validIds = getValidCards(hand, currentTrick, trumpSuit);
    const validCards = hand.filter(c => validIds.includes(c.id));

    switch (this.difficulty) {
      case DIFFICULTY.EASY:
        return this._playEasy(validCards);
      case DIFFICULTY.MEDIUM:
        return this._playMedium(validCards, currentTrick, trumpSuit, myBid, myTricksWon);
      case DIFFICULTY.HARD:
        return this._playHard(validCards, currentTrick, trumpSuit, myBid, myTricksWon, hand);
      default:
        return this._playMedium(validCards, currentTrick, trumpSuit, myBid, myTricksWon);
    }
  }

  // --- Easy: random decisions ---
  _bidEasy(hand, cardsThisRound) {
    return Math.floor(Math.random() * (Math.min(cardsThisRound, 3) + 1));
  }

  _playEasy(validCards) {
    return validCards[Math.floor(Math.random() * validCards.length)];
  }

  // --- Medium: considers trump and card values ---
  _bidMedium(hand, trumpSuit, cardsThisRound) {
    let estimate = 0;
    for (const card of hand) {
      if (card.suit === trumpSuit && card.value >= 10) estimate++;
      else if (card.value >= 13) estimate += 0.5;
    }
    return Math.min(Math.round(estimate), cardsThisRound);
  }

  _playMedium(validCards, currentTrick, trumpSuit, myBid, myTricksWon) {
    const needMore = myBid > myTricksWon;
    const sorted = [...validCards].sort((a, b) => a.value - b.value);

    if (currentTrick.length === 0) {
      return needMore ? sorted[sorted.length - 1] : sorted[0];
    }

    const ledSuit = currentTrick[0].card.suit;
    const highestInTrick = this._highestInTrick(currentTrick, ledSuit, trumpSuit);

    if (needMore) {
      const winners = sorted.filter(c => this._wouldWin(c, highestInTrick, ledSuit, trumpSuit));
      if (winners.length > 0) return winners[0];
      return sorted[0];
    } else {
      return sorted[0];
    }
  }

  // --- Hard: strategic play ---
  _bidHard(hand, trumpSuit, cardsThisRound, existingBids) {
    let estimate = 0;
    const trumpCards = hand.filter(c => c.suit === trumpSuit);
    const nonTrumpSuits = {};

    for (const card of hand) {
      if (card.suit === trumpSuit) {
        if (card.value >= 12) estimate += 0.9;
        else if (card.value >= 10) estimate += 0.6;
        else estimate += 0.3;
      } else {
        if (!nonTrumpSuits[card.suit]) nonTrumpSuits[card.suit] = [];
        nonTrumpSuits[card.suit].push(card);
      }
    }

    for (const suit of Object.keys(nonTrumpSuits)) {
      const cards = nonTrumpSuits[suit].sort((a, b) => b.value - a.value);
      if (cards[0]?.value >= 14) estimate += 0.7;
      if (cards[0]?.value >= 13 && cards.length <= 2) estimate += 0.4;
    }

    if (trumpCards.length === 0 && cardsThisRound > 3) {
      estimate += 0.3;
    }

    return Math.min(Math.round(estimate), cardsThisRound);
  }

  _playHard(validCards, currentTrick, trumpSuit, myBid, myTricksWon, fullHand) {
    const needMore = myBid > myTricksWon;
    const exactlyMet = myBid === myTricksWon;
    const sorted = [...validCards].sort((a, b) => a.value - b.value);

    if (currentTrick.length === 0) {
      if (needMore) {
        const trumps = sorted.filter(c => c.suit === trumpSuit).sort((a, b) => b.value - a.value);
        const highNonTrumps = sorted.filter(c => c.suit !== trumpSuit && c.value >= 13);
        if (highNonTrumps.length > 0) return highNonTrumps[highNonTrumps.length - 1];
        if (trumps.length > 0) return trumps[0];
        return sorted[sorted.length - 1];
      } else {
        return sorted[0];
      }
    }

    const ledSuit = currentTrick[0].card.suit;
    const highestInTrick = this._highestInTrick(currentTrick, ledSuit, trumpSuit);

    if (exactlyMet) {
      const losers = sorted.filter(c => !this._wouldWin(c, highestInTrick, ledSuit, trumpSuit));
      if (losers.length > 0) return losers[0];
      return sorted[0];
    }

    if (needMore) {
      const winners = sorted.filter(c => this._wouldWin(c, highestInTrick, ledSuit, trumpSuit));
      if (winners.length > 0) return winners[0];
      return sorted[0];
    }

    return sorted[0];
  }

  // --- Helpers ---
  _highestInTrick(currentTrick, ledSuit, trumpSuit) {
    let best = currentTrick[0].card;
    for (let i = 1; i < currentTrick.length; i++) {
      const card = currentTrick[i].card;
      if (this._cardBeats(card, best, ledSuit, trumpSuit)) {
        best = card;
      }
    }
    return best;
  }

  _cardBeats(card, target, ledSuit, trumpSuit) {
    if (card.suit === trumpSuit && target.suit !== trumpSuit) return true;
    if (card.suit !== trumpSuit && target.suit === trumpSuit) return false;
    if (card.suit === target.suit) return card.value > target.value;
    if (card.suit === ledSuit && target.suit !== ledSuit && target.suit !== trumpSuit) return true;
    return false;
  }

  _wouldWin(card, highestInTrick, ledSuit, trumpSuit) {
    return this._cardBeats(card, highestInTrick, ledSuit, trumpSuit);
  }
}

function generateBotNames(count, existingNames = []) {
  const available = BOT_NAMES.filter(n => !existingNames.includes(n));
  const names = [];
  for (let i = 0; i < count; i++) {
    if (i < available.length) {
      names.push(available[i]);
    } else {
      names.push(`Bot${i + 1}`);
    }
  }
  return names;
}

module.exports = { BotPlayer, DIFFICULTY, BOT_NAMES, generateBotNames };
