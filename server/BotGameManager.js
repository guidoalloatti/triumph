const GameEngine = require('./GameEngine');
const { BotPlayer, generateBotNames } = require('./BotPlayer');
const { GAME_STATES } = require('shared/constants');

class BotGameManager {
  constructor() {
    this.games = new Map();
  }

  createGame(humanPlayer, botCount, difficulty) {
    const botNames = generateBotNames(botCount, [humanPlayer.name]);
    const bots = botNames.map(name => new BotPlayer(name, difficulty));

    const allPlayers = [
      { id: humanPlayer.id, name: humanPlayer.name, score: 0, connected: true },
      ...bots.map(b => ({ id: b.id, name: b.name, score: 0, connected: true, isBot: true }))
    ];

    const game = new GameEngine(allPlayers);
    const gameId = `botgame-${humanPlayer.id}`;

    this.games.set(gameId, {
      gameId,
      humanId: humanPlayer.id,
      bots,
      engine: game,
      botDifficulty: difficulty
    });

    return { gameId, game, bots };
  }

  getGame(humanId) {
    const gameId = `botgame-${humanId}`;
    return this.games.get(gameId);
  }

  removeGame(humanId) {
    const gameId = `botgame-${humanId}`;
    this.games.delete(gameId);
  }

  startRound(gameData) {
    const { engine } = gameData;
    engine.startRound();
    return this._processBotTurns(gameData);
  }

  processBid(gameData, bid) {
    const { engine, humanId } = gameData;
    const result = engine.placeBid(humanId, bid);
    if (result.error) return result;
    return this._processBotTurns(gameData);
  }

  processCard(gameData, cardId) {
    const { engine, humanId } = gameData;
    const result = engine.playCard(humanId, cardId);
    if (result.error) return result;
    return this._processBotTurns(gameData);
  }

  nextRound(gameData) {
    const { engine } = gameData;
    const result = engine.nextRound();
    if (result.gameOver) return result;
    return this._processBotTurns(gameData);
  }

  _processBotTurns(gameData) {
    const { engine, bots } = gameData;
    const actions = [];

    let safety = 0;
    while (safety++ < 200) {
      if (engine.state !== GAME_STATES.BIDDING && engine.state !== GAME_STATES.PLAYING) break;

      const currentPlayer = engine.players[engine.currentPlayerIndex];
      const bot = bots.find(b => b.id === currentPlayer.id);
      if (!bot) break;

      if (engine.state === GAME_STATES.BIDDING) {
        const bid = bot.decideBid(
          currentPlayer.hand,
          engine.trumpSuit,
          currentPlayer.hand.length,
          engine.bids
        );
        const result = engine.placeBid(bot.id, bid);
        actions.push({ type: 'bid', botName: bot.name, bid, result });

        if (result.error) break;
      } else if (engine.state === GAME_STATES.PLAYING) {
        const card = bot.decideCard(
          currentPlayer.hand,
          engine.currentTrick,
          engine.trumpSuit,
          currentPlayer.bid,
          currentPlayer.tricksWon
        );
        const result = engine.playCard(bot.id, card.id);
        actions.push({ type: 'play', botName: bot.name, card, result });

        if (result.error) break;

        if (result.trickComplete && result.roundEnd) {
          break;
        }
        if (result.trickComplete) {
          continue;
        }
      }
    }

    return { actions, state: engine.state };
  }
}

module.exports = BotGameManager;
