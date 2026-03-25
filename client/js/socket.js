const Socket = (() => {
  const socket = io({
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    timeout: 10000
  });

  const _originalTitle = document.title;

  // --- Keep-alive: prevent disconnect on tab switch ---
  let _keepAliveInterval = null;

  function startKeepAlive() {
    stopKeepAlive();
    _keepAliveInterval = setInterval(() => {
      if (socket.connected) {
        socket.emit('ping-keep-alive');
      }
    }, 15000);
  }

  function stopKeepAlive() {
    if (_keepAliveInterval) {
      clearInterval(_keepAliveInterval);
      _keepAliveInterval = null;
    }
  }

  // Handle tab visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Tab hidden - start aggressive keep-alive
      stopKeepAlive();
      _keepAliveInterval = setInterval(() => {
        if (socket.connected) {
          socket.emit('ping-keep-alive');
        }
      }, 5000);
    } else {
      // Tab visible again — restore title
      document.title = _originalTitle;
      startKeepAlive();
      // If disconnected, reconnect immediately
      if (!socket.connected) {
        socket.connect();
      }
      // Re-request game state in case we missed updates
      if (State.roomCode && State.playerName) {
        if (State.isBotGame) {
          socket.emit('bot-request-state');
        } else {
          socket.emit('request-state');
        }
      }
    }
  });

  // --- Leave-game confirmation ---
  // Warn before closing/reloading the tab when an active game is in progress
  window.addEventListener('beforeunload', (e) => {
    const activeScreens = ['bidding', 'playing'];
    if (!State.isBotGame && activeScreens.includes(State.screen) && State.roomCode) {
      e.preventDefault();
      e.returnValue = I18n.t('leaveGameWarning');
      return e.returnValue;
    }
  });

  // --- Connection status ---
  socket.on('connect', () => {
    State.playerId = socket.id;
    State.connectionStatus = 'connected';
    startKeepAlive();
    if (State._wasDisconnected) {
      State._wasDisconnected = false;
      showToast(I18n.t('reconnected'), 'success');
      // Try to rejoin if we were in a game
      if (State.roomCode && State.playerName && !State.isBotGame) {
        socket.emit('join-room', { name: State.playerName, roomCode: State.roomCode });
      }
    }
    App.render();
  });

  socket.on('disconnect', (reason) => {
    State.connectionStatus = 'disconnected';
    State._wasDisconnected = true;
    stopKeepAlive();
    // Don't show toast for transport close (tab switch) - it reconnects fast
    if (reason !== 'transport close') {
      showToast(I18n.t('connectionLost'), 'error');
    }
    App.render();
  });

  socket.on('reconnect_attempt', (attempt) => {
    State.connectionStatus = 'reconnecting';
    State._reconnectAttempt = attempt;
    App.render();
  });

  socket.on('reconnect_failed', () => {
    State.connectionStatus = 'failed';
    App.render();
  });

  // --- Room events ---
  socket.on('room-created', (data) => {
    State.assignColors(data.players);
    socket.emit('set-deck', { deckStyle: State.deckStyle || 'classic' });
    State.update({
      roomCode: data.roomCode,
      players: data.players,
      hostId: data.hostId,
      isHost: true,
      isBotGame: false,
      screen: 'waitingRoom'
    });
  });

  socket.on('room-joined', (data) => {
    State.assignColors(data.players);
    socket.emit('set-deck', { deckStyle: State.deckStyle || 'classic' });
    State.update({
      roomCode: data.roomCode,
      players: data.players,
      hostId: data.hostId,
      isHost: data.hostId === socket.id,
      isBotGame: false,
      screen: 'waitingRoom'
    });
  });

  socket.on('bot-game-started', () => {
    State.isBotGame = true;
    State.isHost = true;
  });

  socket.on('player-joined', (data) => {
    State.assignColors(data.players);
    if (typeof Sound !== 'undefined') Sound.play('playerJoined');
    State.update({ players: data.players });
  });

  socket.on('player-left', (data) => {
    State.update({
      players: data.players,
      hostId: data.hostId,
      isHost: data.hostId === socket.id
    });
  });

  socket.on('host-changed', (data) => {
    State.update({
      hostId: data.hostId,
      isHost: data.hostId === socket.id
    });
    showToast(I18n.t('hostChanged', { name: data.hostName }), 'info');
    State.pushLog({ type: 'system', text: `👑 ${I18n.t('hostChanged', { name: data.hostName })}` });
  });

  socket.on('quick-join-found', (data) => {
    const name = State.playerName;
    socket.emit('join-room', { name, roomCode: data.roomCode });
  });

  // --- Game events ---
  socket.on('round-start', (view) => {
    _cardPlayPending = false;
    _pendingPlayUpdate = null;
    _pendingRoundEnd = null;
    // Sort the hand once on deal (trump first, then by suit, then rank desc)
    if (view.hand && view.hand.length > 0) {
      const _RO = { 'A': 14, 'K': 13, 'Q': 12, 'J': 11, '10': 10, '9': 9, '8': 8, '7': 7, '6': 6, '5': 5, '4': 4, '3': 3, '2': 2 };
      const _SO = ['hearts', 'diamonds', 'clubs', 'spades'];
      view.hand.sort((a, b) => {
        const at = a.suit === view.trumpSuit ? 0 : 1;
        const bt = b.suit === view.trumpSuit ? 0 : 1;
        if (at !== bt) return at - bt;
        const as = _SO.indexOf(a.suit), bs = _SO.indexOf(b.suit);
        if (as !== bs) return as - bs;
        return (_RO[b.rank] || 0) - (_RO[a.rank] || 0);
      });
    }
    // Dismiss round-end overlay for all players (non-host players wait passively)
    if (typeof RoundEndOverlay !== 'undefined') RoundEndOverlay.dismiss();
    State.hand = []; // reset so applyView sees all cards as "new" (fresh deal)
    State.applyView(view);
    if (typeof Sound !== 'undefined') { Sound.startMusic(); Sound.play('dealCards'); }
    // Log round start
    const dealer = (view.players || []).find((_, i) => i === view.dealerIndex);
    const trumpSymbol = (typeof SUIT_SYMBOLS !== 'undefined' ? SUIT_SYMBOLS[view.trumpSuit] : '') || view.trumpSuit;
    const trumpName = (typeof SUIT_NAMES !== 'undefined' ? SUIT_NAMES[view.trumpSuit] : '') || view.trumpSuit;
    State.pushLog({ type: 'round', text: '— ' + I18n.t('logRoundStart', { round: (view.roundIndex || 0) + 1, cards: view.cardsThisRound, suit: `${trumpSymbol} ${trumpName}`, dealer: dealer?.name || '?' }) });
    _updateTabTitle();
    State.update({
      screen: 'bidding',
      showTrickResult: false,
      currentTrick: [],
      lastTrick: null,
      lastTrickWinner: null,
      lastTrickWinnerName: null,
      roundScores: null,
      _lastPlayedBy: null,
      _lastPlayedAt: null,
      _playingCardId: null
    });
  });

  socket.on('bid-update', (view) => {
    // Detect who just placed a bid
    const prevBids = State.bids || {};
    const newBids = view.bids || {};
    for (const pid in newBids) {
      if ((prevBids[pid] === undefined || prevBids[pid] === null) && newBids[pid] !== null && newBids[pid] !== undefined) {
        const player = (view.players || State.gamePlayers).find(p => p.id === pid);
        const name = player?.name || pid;
        const isMe = pid === State.playerId;
        State.pushLog({ type: 'bid', text: (isMe ? I18n.t('logMe') : '') + I18n.t('logBid', { name: `<strong>${name}</strong>`, bid: `<strong>${newBids[pid]}</strong>` }) });
        if (typeof Sound !== 'undefined') Sound.play('bidPlaced');
      }
    }
    State.applyView(view);
    if (view.state === 'PLAYING') {
      State.update({ screen: 'playing' });
    } else {
      // Play notification sound if it's now my turn to bid
      if (view.currentPlayerId === State.playerId && typeof Sound !== 'undefined') {
        Sound.play('yourTurn');
      }
      _updateTabTitle();
      State.update({});
    }
  });

  function _handlePlayUpdate(view) {
    const prevTrick = State.currentTrick.slice();
    const prevCount = prevTrick.length;
    const newTrick = view.currentTrick || [];
    const newCount = newTrick.length;
    // Log each new card played
    for (let i = prevCount; i < newCount; i++) {
      const tc = newTrick[i];
      const player = (view.players || State.gamePlayers).find(p => p.id === tc.playerId);
      const name = player?.name || tc.playerId;
      const isMe = tc.playerId === State.playerId;
      const sym = (typeof SUIT_SYMBOLS !== 'undefined' ? SUIT_SYMBOLS[tc.card.suit] : tc.card.suit) || tc.card.suit;
      State.pushLog({ type: 'play', text: (isMe ? I18n.t('logMe') : '') + I18n.t('logPlay', { name, card: `${tc.card.rank}${sym}` }) });
    }

    // How many new cards were played since last update?
    const newCards = newCount - prevCount;

    if (newCards > 1 && !_animRunning) {
      // Multiple cards played (bot turns) — animate one by one
      _animQueue = [];
      for (let i = prevCount; i < newCount; i++) {
        _animQueue.push({
          playerId: newTrick[i].playerId,
          trickSoFar: newTrick.slice(0, i + 1)
        });
      }

      // Apply everything except currentTrick (we'll animate that)
      const savedTrick = State.currentTrick;
      State.applyView(view);
      State.currentTrick = savedTrick; // restore — animation will update incrementally
      State.screen = 'playing';
      State.showTrickResult = false;

      _playAnimQueue(view, () => {
        // After animation, apply final state fully
        State.applyView(view);
        State.update({ screen: 'playing', showTrickResult: false });
      });
    } else {
      // Single card or no new cards — just apply
      State.applyView(view);
      if (newCount > prevCount && newCount > 0) {
        const justPlayed = State.currentTrick[newCount - 1];
        State._lastPlayedBy = justPlayed.playerId;
        State._lastPlayedAt = Date.now();
        if (typeof Sound !== 'undefined') {
          Sound.play(justPlayed.card.suit === State.trumpSuit ? 'trumpPlay' : 'cardPlay');
        }
      }
      // Notify if it's now my turn
      if (view.currentPlayerId === State.playerId && typeof Sound !== 'undefined') {
        Sound.play('yourTurn');
      }
      _updateTabTitle();
      State.update({ screen: 'playing', showTrickResult: false });
    }
  }

  socket.on('play-update', (view) => {
    _cardPlayPending = false;
    State._playingCardId = null;
    // If animation is still running (e.g. bot cards from trick-won), defer this update
    if (_animRunning) {
      _pendingPlayUpdate = view;
      return;
    }
    _handlePlayUpdate(view);
  });

  socket.on('trick-won', (data) => {
    _cardPlayPending = false;
    State._playingCardId = null;
    const prevCount = State.currentTrick.length;
    const trickCards = data.trick || [];
    const newCards = trickCards.length - prevCount;

    // Resolve winner name early from view.players (avoids '?' fallback)
    const allPlayers = data.view?.players || State.gamePlayers;
    const winnerName = allPlayers.find(p => p.id === data.winnerId)?.name || data.winnerId || '?';
    // Log remaining unlogged cards (if any) then the winner
    for (let i = prevCount; i < trickCards.length; i++) {
      const tc = trickCards[i];
      const player = allPlayers.find(p => p.id === tc.playerId);
      const name = player?.name || tc.playerId;
      const isMe = tc.playerId === State.playerId;
      const sym = (typeof SUIT_SYMBOLS !== 'undefined' ? SUIT_SYMBOLS[tc.card.suit] : tc.card.suit) || tc.card.suit;
      State.pushLog({ type: 'play', text: (isMe ? I18n.t('logMe') : '') + I18n.t('logPlay', { name, card: `${tc.card.rank}${sym}` }) });
    }
    const isMyWin = data.winnerId === State.playerId;
    const winnerPlayer = allPlayers.find(p => p.id === data.winnerId);
    State.pushLog({ type: 'trick', text: (isMyWin ? I18n.t('logMe') : '') + I18n.t('logTrickWon', { name: `<strong>${winnerName}</strong>`, won: winnerPlayer?.tricksWon ?? '?', bid: winnerPlayer?.bid ?? '?' }) });

    if (newCards > 1 && !_animRunning) {
      // Animate remaining cards before showing trick result
      _animQueue = [];
      for (let i = prevCount; i < trickCards.length; i++) {
        _animQueue.push({
          playerId: trickCards[i].playerId,
          trickSoFar: trickCards.slice(0, i + 1)
        });
      }
      State.screen = 'playing';
      _playAnimQueue(data.view, () => {
        State.applyView(data.view);
        State.update({
          showTrickResult: true,
          lastTrickWinner: data.winnerId,
          lastTrickWinnerName: winnerName,
          lastTrick: data.trick,
          _lastPlayedBy: null
        });
      });
    } else {
      // Single card or no new — show result immediately
      if (newCards === 1) {
        State._lastPlayedBy = trickCards[trickCards.length - 1].playerId;
        State._lastPlayedAt = Date.now();
      }
      if (typeof Sound !== 'undefined') {
        const lastCard = trickCards[trickCards.length - 1];
        const winnerUsedTrump = data.trick?.some(tc => tc.playerId === data.winnerId && tc.card.suit === State.trumpSuit);
        if (data.winnerId === State.playerId) {
          Sound.play('trickWon');
        } else if (winnerUsedTrump) {
          Sound.play('rivalTrumpWin');
        } else {
          Sound.play('trickLost');
        }
      }
      State.applyView(data.view);
      State.update({
        showTrickResult: true,
        lastTrickWinner: data.winnerId,
        lastTrickWinnerName: winnerName,
        lastTrick: data.trick,
        _lastPlayedBy: null
      });
    }
  });

  socket.on('round-end', (data) => {
    State.applyView(data.view);
    State.roundScores = data.roundScores;
    // Log round end scores
    if (data.roundScores) {
      const scoreParts = Object.values(data.roundScores).map(s => {
        const hit = s.tricksWon === s.bid ? '✓' : '✗';
        const sign = s.roundScore >= 0 ? '+' : '';
        return `${s.name} ${hit}${sign}${s.roundScore}`;
      }).join(' · ');
      State.pushLog({ type: 'roundend', text: I18n.t('logRoundEnd', { round: (data.view?.roundIndex ?? State.roundIndex) + 1, scores: scoreParts }) });
    }
    // Play round won/lost sound
    if (typeof Sound !== 'undefined' && data.roundScores) {
      const myScore = data.roundScores[State.playerId];
      if (myScore) {
        Sound.play(myScore.tricksWon === myScore.bid ? 'roundWon' : 'roundLost');
      }
    }
    // If animation still running, defer overlay until it finishes
    if (_animRunning) {
      _pendingRoundEnd = data;
    } else {
      _finishRoundEnd(data);
    }
  });

  socket.on('game-over', (data) => {
    if (data.winner) {
      const isMe = data.winner.id === State.playerId;
      State.pushLog({ type: 'gameover', text: '🏆 ' + I18n.t('logGameOver', { winner: (isMe ? I18n.t('logMe') : '') + `<strong>${data.winner.name}</strong>` }) });
    }
    if (typeof Sound !== 'undefined') { Sound.stopMusic(); Sound.play('gameOver'); }
    // Record game stats
    if (typeof Stats !== 'undefined' && data.finalScores) {
      const myScore = data.finalScores.find(s => s.id === State.playerId);
      if (myScore) {
        const isWinner = data.winner?.id === State.playerId;
        Stats.recordGameEnd(myScore.score, isWinner);
      }
    }
    State.update({
      screen: 'scoreboard',
      finalScores: data.finalScores,
      winner: data.winner,
      roundHistory: data.roundHistory,
      showTrickResult: false,
      _lastPlayedBy: null
    });
  });

  socket.on('game-state', (view) => {
    State.applyView(view);
    State._justReconnected = true;
    // Re-announce deck on reconnect so others see our badge
    socket.emit('set-deck', { deckStyle: State.deckStyle || 'classic' });
    const screenMap = {
      'BIDDING': 'bidding',
      'PLAYING': 'playing',
      'ROUND_SCORING': 'playing',
      'GAME_OVER': 'scoreboard'
    };
    State.update({ screen: screenMap[view.state] || 'playing' });
    _updateTabTitle();
  });

  socket.on('back-to-lobby', (data) => {
    State.update({
      players: data.players || [],
      hostId: data.hostId,
      isHost: data.hostId === socket.id,
      screen: State.isBotGame ? 'lobby' : 'waitingRoom',
      gameState: null,
      finalScores: null,
      winner: null,
      roundScores: null,
      isBotGame: false,
      _lastPlayedBy: null
    });
  });

  // Emote received from another player
  socket.on('emote', (data) => {
    if (typeof Emotes !== 'undefined') {
      Emotes.showEmote(data.playerId, data.emoteId);
    }
    if (typeof Sound !== 'undefined') Sound.play('emote');
  });

  socket.on('player-disconnected', (data) => {
    const name = data.playerName || I18n.t('unknownPlayer');
    showToast(I18n.t('playerDisconnectedName', { name }), 'warning');
    // Log it
    State.pushLog({ type: 'disconnect', text: `⚠ ${I18n.t('playerDisconnectedName', { name })}` });
    State.update({});
  });

  socket.on('player-reconnected', (data) => {
    if (typeof Sound !== 'undefined') Sound.play('playerReconnected');
    showToast(I18n.t('playerReconnected', { name: data.name }), 'success');
    State.pushLog({ type: 'reconnect', text: `✓ ${I18n.t('playerReconnected', { name: data.name })}` });
    State.update({});
  });

  socket.on('player-timeout', (data) => {
    showToast(I18n.t('playerTimeout', { name: data.playerName }), 'warning');
    State.pushLog({ type: 'system', text: `⏱ ${I18n.t('playerTimeout', { name: data.playerName })}` });
  });

  socket.on('error', (data) => {
    _cardPlayPending = false;
    // Suppress race-condition errors that occur during normal gameplay
    const suppressedCodes = ['NOT_YOUR_TURN', 'INVALID_CARD', 'NOT_PLAYING'];
    const suppressedMessages = [
      'No tienes esa carta', 'No tiene esa carta',
      'No es momento de jugar', 'No es tu turno',
      'No puedes jugar esa carta'
    ];
    if (data.code && suppressedCodes.includes(data.code)) return;
    if (data.message && suppressedMessages.some(e => data.message.includes(e))) return;

    // Translate error code to localized message
    const msg = data.code ? I18n.t('error_' + data.code) : data.message;
    if (typeof Sound !== 'undefined') Sound.play('error');
    showToast(msg || data.message || data.code, 'error');
  });

  let _cardPlayPending = false;
  let _animQueue = [];
  let _animRunning = false;
  let _pendingRoundEnd = null;
  let _pendingPlayUpdate = null;

  function _finishRoundEnd(data) {
    // Force a clean render — remove cards and winner banner from the table
    State.update({
      showTrickResult: false,
      currentTrick: [],
      lastTrick: null,
      _lastPlayedBy: null
    });
    // Brief pause so the user can see the clean state, then show the overlay
    setTimeout(() => RoundEndOverlay.show(data.roundScores), 600);
  }

  function _updateTabTitle() {
    const isMyTurn = State.currentPlayerId === State.playerId;
    const inGame = State.screen === 'playing' || State.screen === 'bidding';
    const roomPart = State.roomCode ? `[${State.roomCode}] ` : '';
    if (document.hidden && isMyTurn && inGame) {
      document.title = `🎯 ${I18n.t('yourTurn')} — ${roomPart}Triunfo`;
    } else if (State.roomCode && inGame) {
      document.title = `${roomPart}Triunfo`;
    } else {
      document.title = _originalTitle;
    }
  }

  // Animate multiple card plays one at a time with delays
  function _playAnimQueue(finalView, finalCallback) {
    if (_animQueue.length === 0) {
      _animRunning = false;
      if (finalCallback) finalCallback();
      // If round-end arrived while animation was running, process it now
      if (_pendingRoundEnd) {
        const data = _pendingRoundEnd;
        _pendingRoundEnd = null;
        setTimeout(() => _finishRoundEnd(data), 500);
      } else if (_pendingPlayUpdate) {
        // A new trick's play-update arrived while we were animating
        const view = _pendingPlayUpdate;
        _pendingPlayUpdate = null;
        setTimeout(() => _handlePlayUpdate(view), 300);
      }
      return;
    }
    _animRunning = true;
    const next = _animQueue.shift();
    // Show this card being played
    State._lastPlayedBy = next.playerId;
    State._lastPlayedAt = Date.now();
    State.currentTrick = next.trickSoFar;
    // Keep validCardIds empty during animation (not player's turn)
    State.validCardIds = [];
    // Play appropriate card sound
    if (typeof Sound !== 'undefined') {
      const playedCard = next.trickSoFar[next.trickSoFar.length - 1];
      Sound.play(playedCard?.card?.suit === State.trumpSuit ? 'trumpPlay' : 'cardPlay');
    }
    App.render();

    const delay = 600 + Math.random() * 400; // 600-1000ms realistic delay
    setTimeout(() => _playAnimQueue(finalView, finalCallback), delay);
  }

  function emit(event, data) { socket.emit(event, data); }
  function emitBid(bid) { emit(State.isBotGame ? 'bot-place-bid' : 'place-bid', { bid }); }
  function emitCard(cardId) {
    if (_cardPlayPending) return; // Prevent double plays
    _cardPlayPending = true;
    State._playingCardId = cardId;
    App.render(); // Show the "being played" animation immediately
    emit(State.isBotGame ? 'bot-play-card' : 'play-card', { cardId });
  }
  function emitNextRound() { emit(State.isBotGame ? 'bot-next-round' : 'next-round'); }
  function emitNewGame() { emit(State.isBotGame ? 'bot-new-game' : 'new-game'); }
  function clearCardPending() { _cardPlayPending = false; }
  function manualReconnect() { socket.connect(); }

  return { emit, socket, emitBid, emitCard, emitNextRound, emitNewGame, manualReconnect, clearCardPending };
})();

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  setTimeout(() => { toast.className = 'toast hidden'; }, 3000);
}
