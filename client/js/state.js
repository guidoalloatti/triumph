const State = {
  screen: 'lobby',
  playerName: '',
  roomCode: '',
  playerId: null,
  players: [],
  hostId: null,
  isHost: false,

  // Game mode & preferences
  deckStyle: 'classic',
  gameMode: 'multiplayer',
  isBotGame: false,
  botCount: 3,
  botDifficulty: 'medium',
  scoreboardOpen: false,
  showDetailModal: false,
  connectionStatus: 'connected',
  _wasDisconnected: false,
  _reconnectAttempt: 0,

  // Game state from server
  gameState: null,
  hand: [],
  trumpCard: null,
  trumpSuit: null,
  roundIndex: 0,
  cardsThisRound: 0,
  dealerIndex: 0,
  currentPlayerId: null,
  bids: {},
  bidOrder: [],
  currentTrick: [],
  validCardIds: [],
  gamePlayers: [],
  roundHistory: [],

  // Player colors
  _playerColors: {},

  // Trick animation
  lastTrickWinner: null,
  lastTrickWinnerName: null,
  lastTrick: null,
  showTrickResult: false,
  _lastPlayedBy: null,
  _lastPlayedAt: null,
  _recExpanded: false,
  _playingCardId: null,
  _justReconnected: false,

  // Game log
  gameLog: [],
  gameLogCollapsed: false,

  // Round end / Game over
  roundScores: null,
  finalScores: null,
  winner: null,

  pushLog(entry) {
    this.gameLog.push(entry);
    if (this.gameLog.length > 300) this.gameLog = this.gameLog.slice(-300);
  },

  update(changes) {
    Object.assign(this, changes);
    if (typeof App !== 'undefined' && App.render) {
      App.render();
    }
  },

  _colorPalette: [
    '#ff4d6d', '#2dd4a8', '#fbbf24', '#60a5fa', '#a78bfa',
    '#f97316', '#06b6d4', '#ec4899', '#84cc16', '#f43f5e'
  ],

  assignColors(players) {
    players.forEach((p, i) => {
      if (!this._playerColors[p.id]) {
        this._playerColors[p.id] = this._colorPalette[i % this._colorPalette.length];
      }
    });
  },

  getPlayerColor(playerId) {
    return this._playerColors[playerId] || 'var(--text-muted)';
  },

  applyView(view) {
    this.gameState = view.state;
    // Preserve user hand ordering: keep existing cards in their order, only remove played ones
    const newHandIds = new Set((view.hand || []).map(c => c.id));
    const newHandMap = {};
    for (const c of (view.hand || [])) newHandMap[c.id] = c;
    const preserved = this.hand.filter(c => newHandIds.has(c.id)).map(c => newHandMap[c.id]);
    const preservedIds = new Set(preserved.map(c => c.id));
    const added = (view.hand || []).filter(c => !preservedIds.has(c.id));
    this.hand = [...preserved, ...added];
    this.trumpCard = view.trumpCard;
    this.trumpSuit = view.trumpSuit;
    this.roundIndex = view.roundIndex;
    this.cardsThisRound = view.cardsThisRound;
    this.dealerIndex = view.dealerIndex;
    this.currentPlayerId = view.currentPlayerId;
    this.bids = view.bids || {};
    this.bidOrder = view.bidOrder || [];
    this.currentTrick = view.currentTrick || [];
    this.validCardIds = view.validCardIds || [];
    this.gamePlayers = view.players || [];
    this.roundHistory = view.roundHistory || [];
    if (this.gamePlayers.length > 0) this.assignColors(this.gamePlayers);
  }
};
