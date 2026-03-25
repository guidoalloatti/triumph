const LobbyScreen = {
  render() {
    // Restore name from localStorage on first load
    if (!State.playerName && localStorage.getItem('triumphPlayerName')) {
      State.playerName = localStorage.getItem('triumphPlayerName');
    }
    if (!State.deckStyle) {
      State.deckStyle = localStorage.getItem('triumphDeckStyle') || 'classic';
    }

    const deckLabels = {
      classic: I18n.t('deckClassic'),
      filigree: I18n.t('deckFiligree'),
      animated: I18n.t('deckAnimated'),
      retro: I18n.t('deckRetro'),
      futuristic: I18n.t('deckFuturistic'),
      animals: I18n.t('deckAnimals'),
      nature: I18n.t('deckNature'),
      astronomy: I18n.t('deckAstronomy'),
      architecture: I18n.t('deckArchitecture'),
      mythology: I18n.t('deckMythology'),
    };

    const deckButtons = [
      { key: 'classic', previewClass: 'deck-preview-classic', suitClass: 'red', corners: false },
      { key: 'filigree', previewClass: 'deck-preview-filigree', suitClass: '', corners: true },
      { key: 'animated', previewClass: 'deck-preview-animated', suitClass: '', corners: false },
      { key: 'retro', previewClass: 'deck-preview-retro', suitClass: 'red', corners: false },
      { key: 'futuristic', previewClass: 'deck-preview-futuristic', suitClass: '', corners: false },
      { key: 'animals', previewClass: 'deck-preview-animals', suitClass: 'black', corners: false },
      { key: 'nature', previewClass: 'deck-preview-nature', suitClass: 'black', corners: false },
      { key: 'astronomy', previewClass: 'deck-preview-astronomy', suitClass: '', corners: false },
      { key: 'architecture', previewClass: 'deck-preview-architecture', suitClass: '', corners: false },
      { key: 'mythology', previewClass: 'deck-preview-mythology', suitClass: '', corners: false },
    ].map(d => `<button class="deck-option ${State.deckStyle === d.key ? 'active' : ''}" data-deck="${d.key}">
      <div class="deck-preview ${d.previewClass}">
        <span class="dp-rank">A</span><span class="dp-suit ${d.suitClass}">&hearts;</span>
        ${d.corners ? '<div class="dp-filigree-corner tl"></div><div class="dp-filigree-corner br"></div>' : ''}
      </div>
      <span>${deckLabels[d.key]}</span>
    </button>`).join('');

    return `<div class="lobby-wrapper">
      <div class="lobby-bg-suits">
        <span class="lobby-bg-suit s1">&spades;</span>
        <span class="lobby-bg-suit s2">&hearts;</span>
        <span class="lobby-bg-suit s3">&diams;</span>
        <span class="lobby-bg-suit s4">&clubs;</span>
      </div>
      <div class="lobby-card">
        <div class="lobby-header">
          <h1 class="game-title">${I18n.t('gameTitle')}</h1>
          <p class="game-subtitle">${I18n.t('gameSubtitle')}</p>
        </div>

        <input type="text" id="player-name" class="lobby-input" placeholder="${I18n.t('yourName')}" maxlength="15" autocomplete="off" value="${this._escapeHtml(State.playerName)}" />

        <div class="mode-tabs">
          <button class="mode-tab ${State.gameMode === 'multiplayer' ? 'active' : ''}" data-mode="multiplayer">${I18n.t('multiplayer')}</button>
          <button class="mode-tab ${State.gameMode === 'bots' ? 'active' : ''}" data-mode="bots">${I18n.t('vsBots')}</button>
        </div>

        <div id="mode-content">
          ${State.gameMode === 'bots' ? this.renderBotMode() : this.renderMultiplayerMode()}
        </div>

        <div class="lobby-deck-section">
          <div class="lobby-section-label">${I18n.t('deckStyle')}</div>
          <div class="deck-options-compact">${deckButtons}</div>
        </div>

        ${typeof Stats !== 'undefined' ? Stats.renderPanel() : ''}
      </div>
    </div>`;
  },

  renderMultiplayerMode() {
    return `<div class="lobby-actions">
      <button id="btn-quick-join" class="btn btn-primary btn-quick-join">
        <span class="btn-quick-join-icon">⚡</span>${I18n.t('quickJoin')}
      </button>
      <div class="lobby-divider-row">
        <span class="lobby-divider-line"></span>
        <span class="lobby-divider-text">${I18n.t('or')}</span>
        <span class="lobby-divider-line"></span>
      </div>
      <div class="lobby-create-join">
        <button id="btn-create" class="btn btn-secondary">${I18n.t('createRoom')}</button>
        <div class="lobby-join-inline">
          <input type="text" id="room-code" class="lobby-code-input" placeholder="${I18n.t('roomCodePlaceholder')}" maxlength="4" autocomplete="off" />
          <button id="btn-join" class="btn btn-secondary btn-join-inline">${I18n.t('joinRoom')}</button>
        </div>
      </div>
    </div>`;
  },

  renderBotMode() {
    return `<div class="bot-config">
      <div class="config-row">
        <label>${I18n.t('botCount')}</label>
        <div class="config-control">
          <button class="btn btn-small btn-adjust" id="bot-minus">-</button>
          <span id="bot-count" class="config-value">${State.botCount || 3}</span>
          <button class="btn btn-small btn-adjust" id="bot-plus">+</button>
        </div>
      </div>
      <div class="config-row">
        <label>${I18n.t('difficulty')}</label>
        <div class="difficulty-buttons">
          <button class="btn btn-diff ${(State.botDifficulty || 'medium') === 'easy' ? 'active' : ''}" data-diff="easy">${I18n.t('easy')}</button>
          <button class="btn btn-diff ${(State.botDifficulty || 'medium') === 'medium' ? 'active' : ''}" data-diff="medium">${I18n.t('normal')}</button>
          <button class="btn btn-diff ${(State.botDifficulty || 'medium') === 'hard' ? 'active' : ''}" data-diff="hard">${I18n.t('hard')}</button>
        </div>
      </div>
      <button id="btn-start-bots" class="btn btn-primary">${I18n.t('play')}</button>
    </div>`;
  },

  _escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },

  attach() {
    const nameInput = document.getElementById('player-name');

    nameInput.addEventListener('input', () => {
      State.playerName = nameInput.value;
      localStorage.setItem('triumphPlayerName', nameInput.value);
    });

    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        State.gameMode = tab.dataset.mode;
        App.render();
      });
    });

    document.querySelectorAll('.deck-option').forEach(btn => {
      btn.addEventListener('click', () => {
        State.deckStyle = btn.dataset.deck;
        localStorage.setItem('triumphDeckStyle', State.deckStyle);
        document.body.setAttribute('data-deck', State.deckStyle);
        if (State.roomCode) Socket.emit('set-deck', { deckStyle: State.deckStyle });
        App.render();
      });
    });
    document.body.setAttribute('data-deck', State.deckStyle || 'classic');

    const codeInput = document.getElementById('room-code');
    if (codeInput) {
      codeInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
      });
      codeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') document.getElementById('btn-join').click();
      });
    }

    document.getElementById('btn-quick-join')?.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) return showToast(I18n.t('enterName'), 'error');
      State.playerName = name;
      localStorage.setItem('triumphPlayerName', name);
      Socket.emit('quick-join', { name });
    });

    document.getElementById('btn-create')?.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) return showToast(I18n.t('enterName'), 'error');
      State.playerName = name;
      localStorage.setItem('triumphPlayerName', name);
      Socket.emit('create-room', { name });
    });

    document.getElementById('btn-join')?.addEventListener('click', () => {
      const name = nameInput.value.trim();
      const code = codeInput.value.trim().toUpperCase();
      if (!name) return showToast(I18n.t('enterName'), 'error');
      if (!code) return showToast(I18n.t('enterRoomCode'), 'error');
      State.playerName = name;
      localStorage.setItem('triumphPlayerName', name);
      Socket.emit('join-room', { name, roomCode: code });
    });

    document.getElementById('bot-minus')?.addEventListener('click', () => {
      State.botCount = Math.max(1, (State.botCount || 3) - 1);
      App.render();
    });

    document.getElementById('bot-plus')?.addEventListener('click', () => {
      State.botCount = Math.min(9, (State.botCount || 3) + 1);
      App.render();
    });

    document.querySelectorAll('.btn-diff').forEach(btn => {
      btn.addEventListener('click', () => {
        State.botDifficulty = btn.dataset.diff;
        App.render();
      });
    });

    document.getElementById('btn-start-bots')?.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) return showToast(I18n.t('enterName'), 'error');
      State.playerName = name;
      localStorage.setItem('triumphPlayerName', name);
      State.isBotGame = true;
      State.isHost = true;
      Socket.emit('start-bot-game', {
        name,
        botCount: State.botCount || 3,
        difficulty: State.botDifficulty || 'medium'
      });
    });

    document.getElementById('btn-stats-reset')?.addEventListener('click', () => {
      if (typeof Stats !== 'undefined') {
        if (confirm(I18n.t('statsResetConfirm'))) {
          Stats.reset();
          App.render();
        }
      }
    });

    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (State.gameMode === 'bots') {
          document.getElementById('btn-start-bots')?.click();
        } else {
          codeInput?.value ? document.getElementById('btn-join')?.click() : document.getElementById('btn-create')?.click();
        }
      }
    });
  }
};
