const { GAME_STATES, TOTAL_ROUNDS, cardsForRound } = require('shared/constants');
const { calculateRoundScore } = require('shared/scoring');
const { getValidCards, evaluateTrick } = require('shared/validation');
const { createDeck, shuffle, deal } = require('./Deck');

class GameEngine {
  constructor(players) {
    this.players = players.map(p => ({
      id: p.id,
      name: p.name,
      hand: [],
      bid: null,
      tricksWon: 0,
      score: p.score || 0,
      connected: true
    }));
    this.state = GAME_STATES.DEALING;
    this.roundIndex = 0;
    this.dealerIndex = 0;
    this.trumpCard = null;
    this.trumpSuit = null;
    this.currentPlayerIndex = 0;
    this.bids = {};
    this.currentTrick = [];
    this.completedTricks = [];
    this.roundHistory = [];
    this.bidOrder = [];
  }

  startRound() {
    const numCards = cardsForRound(this.roundIndex);
    const deck = shuffle(createDeck());
    const { hands, remaining } = deal(deck, numCards, this.players.length);

    for (let i = 0; i < this.players.length; i++) {
      this.players[i].hand = hands[i];
      this.players[i].bid = null;
      this.players[i].tricksWon = 0;
    }

    this.trumpCard = remaining[0];
    this.trumpSuit = this.trumpCard.suit;
    this.currentTrick = [];
    this.completedTricks = [];
    this.bids = {};
    this.bidOrder = [];

    this.currentPlayerIndex = (this.dealerIndex + 1) % this.players.length;
    this.state = GAME_STATES.BIDDING;

    return this.getRoundStartData();
  }

  getRoundStartData() {
    return {
      roundIndex: this.roundIndex,
      dealerIndex: this.dealerIndex,
      trumpCard: this.trumpCard,
      trumpSuit: this.trumpSuit,
      cardsThisRound: cardsForRound(this.roundIndex),
      playerHands: this.players.map(p => ({ id: p.id, hand: p.hand })),
      currentPlayerIndex: this.currentPlayerIndex,
      biddingPlayerId: this.players[this.currentPlayerIndex].id
    };
  }

  placeBid(playerId, bid) {
    const playerIdx = this.players.findIndex(p => p.id === playerId);
    if (playerIdx === -1) return { error: 'Jugador no encontrado' };
    if (this.state !== GAME_STATES.BIDDING) return { error: 'No es momento de apostar' };
    if (playerIdx !== this.currentPlayerIndex) return { error: 'No es tu turno' };

    const maxBid = cardsForRound(this.roundIndex);
    if (bid < 0 || bid > maxBid) return { error: `Apuesta debe ser entre 0 y ${maxBid}` };

    this.players[playerIdx].bid = bid;
    this.bids[playerId] = bid;
    this.bidOrder.push({ playerId, bid });

    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;

    if (Object.keys(this.bids).length === this.players.length) {
      this.currentPlayerIndex = (this.dealerIndex + 1) % this.players.length;
      this.state = GAME_STATES.PLAYING;
      return { allBidsPlaced: true, nextPlayerId: this.players[this.currentPlayerIndex].id };
    }

    return { nextBidderId: this.players[this.currentPlayerIndex].id };
  }

  playCard(playerId, cardId) {
    const playerIdx = this.players.findIndex(p => p.id === playerId);
    if (playerIdx === -1) return { error: 'Jugador no encontrado' };
    if (this.state !== GAME_STATES.PLAYING) return { error: 'No es momento de jugar' };
    if (playerIdx !== this.currentPlayerIndex) return { error: 'No es tu turno' };

    const player = this.players[playerIdx];
    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return { error: 'No tienes esa carta' };

    const validIds = getValidCards(player.hand, this.currentTrick, this.trumpSuit);
    if (!validIds.includes(cardId)) return { error: 'No puedes jugar esa carta' };

    const card = player.hand.splice(cardIndex, 1)[0];
    this.currentTrick.push({ playerId, card });

    if (this.currentTrick.length === this.players.length) {
      return this.completeTrick();
    }

    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    return {
      cardPlayed: { playerId, card },
      nextPlayerId: this.players[this.currentPlayerIndex].id
    };
  }

  completeTrick() {
    const winnerId = evaluateTrick(this.currentTrick, this.trumpSuit);
    let winnerIdx = this.players.findIndex(p => p.id === winnerId);
    if (winnerIdx === -1) winnerIdx = this.currentPlayerIndex; // fallback: keep current
    this.players[winnerIdx].tricksWon++;

    const trick = [...this.currentTrick];
    this.completedTricks.push(trick);
    this.currentTrick = [];

    const cardsInHand = this.players[0].hand.length;
    if (cardsInHand === 0) {
      return this.scoreRound(winnerId, trick);
    }

    this.currentPlayerIndex = winnerIdx;
    this.state = GAME_STATES.PLAYING;

    return {
      trickComplete: true,
      winnerId,
      trick,
      nextPlayerId: this.players[this.currentPlayerIndex].id
    };
  }

  scoreRound(lastTrickWinnerId, lastTrick) {
    const roundScores = {};
    for (const player of this.players) {
      const roundScore = calculateRoundScore(player.bid, player.tricksWon);
      player.score += roundScore;
      roundScores[player.id] = {
        name: player.name,
        bid: player.bid,
        tricksWon: player.tricksWon,
        roundScore,
        totalScore: player.score
      };
    }

    this.roundHistory.push(roundScores);
    this.state = GAME_STATES.ROUND_SCORING;

    return {
      trickComplete: true,
      winnerId: lastTrickWinnerId,
      trick: lastTrick,
      roundEnd: true,
      roundScores,
      roundIndex: this.roundIndex,
      isGameOver: this.roundIndex >= TOTAL_ROUNDS - 1
    };
  }

  nextRound() {
    if (this.roundIndex >= TOTAL_ROUNDS - 1) {
      this.state = GAME_STATES.GAME_OVER;
      return this.getGameOverData();
    }

    this.roundIndex++;
    this.dealerIndex = (this.dealerIndex + 1) % this.players.length;
    return this.startRound();
  }

  getGameOverData() {
    const finalScores = this.players
      .map(p => ({ id: p.id, name: p.name, score: p.score }))
      .sort((a, b) => b.score - a.score);

    return {
      gameOver: true,
      finalScores,
      winner: finalScores[0],
      roundHistory: this.roundHistory
    };
  }

  getValidCardsForPlayer(playerId) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return [];
    return getValidCards(player.hand, this.currentTrick, this.trumpSuit);
  }

  getPlayerView(playerId) {
    const player = this.players.find(p => p.id === playerId);
    return {
      state: this.state,
      roundIndex: this.roundIndex,
      dealerIndex: this.dealerIndex,
      trumpCard: this.trumpCard,
      trumpSuit: this.trumpSuit,
      cardsThisRound: cardsForRound(this.roundIndex),
      hand: player ? player.hand : [],
      bids: this.bids,
      bidOrder: this.bidOrder,
      currentPlayerId: this.players[this.currentPlayerIndex]?.id,
      currentTrick: this.currentTrick,
      players: this.players.map(p => ({
        id: p.id,
        name: p.name,
        bid: p.bid,
        tricksWon: p.tricksWon,
        score: p.score,
        cardsInHand: p.hand.length,
        connected: p.connected !== false,
        deckStyle: p.deckStyle || 'classic'
      })),
      validCardIds: this.state === GAME_STATES.PLAYING && player
        ? this.getValidCardsForPlayer(playerId)
        : [],
      roundHistory: this.roundHistory
    };
  }

  updatePlayerId(oldId, newId) {
    const player = this.players.find(p => p.id === oldId);
    if (player) {
      player.id = newId;
      player.connected = true;
      if (this.bids[oldId] !== undefined) {
        this.bids[newId] = this.bids[oldId];
        delete this.bids[oldId];
      }
      // Update any cards already played in the current trick
      for (const tc of this.currentTrick) {
        if (tc.playerId === oldId) tc.playerId = newId;
      }
      // Update bidOrder entries
      for (const entry of this.bidOrder) {
        if (entry.playerId === oldId) entry.playerId = newId;
      }
    }
  }

  setPlayerConnected(playerId, connected) {
    const player = this.players.find(p => p.id === playerId);
    if (player) player.connected = connected;
  }
}

module.exports = GameEngine;
