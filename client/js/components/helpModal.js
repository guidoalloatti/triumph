const HelpModal = {
  show() {
    this.dismiss();

    const overlay = document.createElement('div');
    overlay.id = 'help-overlay';
    overlay.className = 'help-overlay';

    overlay.innerHTML = `
      <div class="help-modal">
        <div class="help-header">
          <h2 class="help-title">${I18n.t('helpTitle')}</h2>
          <button class="help-close" id="help-close">&times;</button>
        </div>
        <div class="help-body">
          ${this._renderRules()}
          ${this._renderCurrentGame()}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Close handlers
    document.getElementById('help-close')?.addEventListener('click', () => this.dismiss());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.dismiss();
    });

    // Escape key
    this._escHandler = (e) => { if (e.key === 'Escape') this.dismiss(); };
    document.addEventListener('keydown', this._escHandler);
  },

  dismiss() {
    const el = document.getElementById('help-overlay');
    if (el) el.remove();
    if (this._escHandler) {
      document.removeEventListener('keydown', this._escHandler);
      this._escHandler = null;
    }
  },

  _renderRules() {
    const sections = [
      { icon: '&#127183;', title: I18n.t('helpOverview'), text: I18n.t('helpOverviewText') },
      { icon: '&#128260;', title: I18n.t('helpRounds'), text: I18n.t('helpRoundsText') },
      { icon: '&#9997;', title: I18n.t('helpBidding'), text: I18n.t('helpBiddingText') },
      { icon: '&#127918;', title: I18n.t('helpPlaying'), text: I18n.t('helpPlayingText') },
      { icon: '&#9824;', title: I18n.t('helpTrump'), text: I18n.t('helpTrumpText') },
      { icon: '&#9888;', title: I18n.t('helpMustBeat'), text: I18n.t('helpMustBeatText') },
      { icon: '&#127942;', title: I18n.t('helpScoring'), text: I18n.t('helpScoringText') },
    ];

    return `<div class="help-rules">
      ${sections.map(s => `
        <div class="help-section">
          <div class="help-section-header">
            <span class="help-section-icon">${s.icon}</span>
            <h3>${s.title}</h3>
          </div>
          <p>${s.text}</p>
        </div>
      `).join('')}
    </div>`;
  },

  _renderCurrentGame() {
    const inGame = State.screen === 'bidding' || State.screen === 'playing' || State.screen === 'scoreboard';
    const inWaiting = State.screen === 'waitingRoom';

    if (!inGame && !inWaiting) {
      return '';
    }

    let phaseKey;
    switch (State.screen) {
      case 'bidding': phaseKey = 'helpPhaseBidding'; break;
      case 'playing': phaseKey = 'helpPhasePlaying'; break;
      case 'scoreboard': phaseKey = 'helpPhaseScoreboard'; break;
      case 'waitingRoom': phaseKey = 'helpPhaseWaiting'; break;
      default: phaseKey = 'helpPhaseLobby';
    }

    const players = State.gamePlayers || [];

    let gameInfo = `<div class="help-game-section">
      <h3 class="help-game-title">${I18n.t('helpCurrentGame')}</h3>`;

    if (inGame) {
      const dealerName = players[State.dealerIndex]?.name || '?';
      gameInfo += `
        <div class="help-game-stats">
          <div class="help-game-stat">
            <span class="help-game-stat-label">${I18n.t('helpPhase')}</span>
            <span class="help-game-stat-value">${I18n.t(phaseKey)}</span>
          </div>
          <div class="help-game-stat">
            <span class="help-game-stat-label">${I18n.t('helpCurrentRound')}</span>
            <span class="help-game-stat-value">${State.roundIndex + 1}/20 (${State.cardsThisRound} ${I18n.t('cards')})</span>
          </div>
          <div class="help-game-stat">
            <span class="help-game-stat-label">${I18n.t('helpDealer')}</span>
            <span class="help-game-stat-value">${dealerName}</span>
          </div>
          ${State.trumpSuit ? `<div class="help-game-stat">
            <span class="help-game-stat-label">${I18n.t('trump')}</span>
            <span class="help-game-stat-value ${SUIT_COLORS[State.trumpSuit]}">${SUIT_SYMBOLS[State.trumpSuit]} ${SUIT_NAMES[State.trumpSuit]}</span>
          </div>` : ''}
        </div>`;
    }

    if (players.length > 0) {
      const sortedPlayers = players.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
      gameInfo += `
        <div class="help-players-title">${I18n.t('helpPlayersInGame')}</div>
        <div class="help-players-list">
          ${sortedPlayers.map((p, i) => {
            const isMe = p.id === State.playerId;
            const isDealer = players.indexOf(p) === State.dealerIndex;
            return `<div class="help-player-row ${isMe ? 'help-player-me' : ''}">
              <span class="help-player-rank">${i + 1}</span>
              <span class="help-player-name">${p.name}${isMe ? ` (${I18n.t('you')})` : ''}${isDealer ? ' D' : ''}</span>
              ${p.bid !== null && p.bid !== undefined ? `<span class="help-player-bid">${p.tricksWon}/${p.bid}</span>` : ''}
              <span class="help-player-score">${p.score || 0}</span>
            </div>`;
          }).join('')}
        </div>`;
    }

    gameInfo += `</div>`;
    return gameInfo;
  }
};
