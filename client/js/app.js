const App = {
  renderHeader() {
    const header = document.getElementById('app-header');
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const lang = I18n.lang();
    const themeIcon = theme === 'dark' ? '&#9788;' : '&#9790;';
    const themeLabel = theme === 'dark' ? I18n.t('light') : I18n.t('dark');

    const soundEnabled = typeof Sound !== 'undefined' && Sound.isEnabled();
    const soundIcon = soundEnabled ? '&#128266;' : '&#128264;';
    const soundLabel = soundEnabled ? I18n.t('soundOn') : I18n.t('soundOff');
    const musicEnabled = typeof Sound !== 'undefined' && Sound.isMusicEnabled();
    const sfxVol = typeof Sound !== 'undefined' ? Math.round(Sound.getSfxVolume() * 100) : 30;
    const musVol = typeof Sound !== 'undefined' ? Math.round(Sound.getMusicVolume() * 100) : 30;
    const soundPanelOpen = App._soundPanelOpen || false;

    header.innerHTML = `<div class="app-header">
      <div class="header-brand">${I18n.t('gameTitle')}</div>
      <div class="header-controls">
        <button class="header-help-btn" id="btn-help" title="${I18n.t('help')}">?</button>
        <div class="header-sound-wrap ${soundPanelOpen ? 'sound-panel-open' : ''}">
          <button class="header-sound-btn ${!soundEnabled ? 'sound-off' : ''}" id="btn-sound-toggle" title="${soundLabel}">
            <span>${soundIcon}</span>
          </button>
          <div class="sound-panel" id="sound-panel">
            <div class="sound-panel-row">
              <span class="sound-panel-label">&#127925;</span>
              <input type="range" class="sound-slider" id="slider-music" min="0" max="100" value="${musVol}" ${!musicEnabled ? 'disabled' : ''}>
              <button class="sound-panel-toggle ${musicEnabled ? 'active' : ''}" id="btn-music-toggle" title="${I18n.t('musicToggle')}">&#9654;</button>
            </div>
            <div class="sound-panel-row">
              <span class="sound-panel-label">&#128266;</span>
              <input type="range" class="sound-slider" id="slider-sfx" min="0" max="100" value="${sfxVol}" ${!soundEnabled ? 'disabled' : ''}>
            </div>
          </div>
        </div>
        <div class="header-lang">
          <button class="header-lang-btn ${lang === 'es' ? 'active' : ''}" data-lang="es">ES</button>
          <button class="header-lang-btn ${lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
        </div>
        <button class="header-theme-btn" id="btn-theme-toggle" title="${themeLabel}">
          <span class="header-theme-icon">${themeIcon}</span>
        </button>
      </div>
    </div>`;

    // Attach header events
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('triumphTheme', next);
      App.renderHeader();
    });

    header.querySelectorAll('.header-lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        I18n.setLang(btn.dataset.lang);
        App.renderHeader();
      });
    });

    document.getElementById('btn-help')?.addEventListener('click', () => {
      HelpModal.show();
    });

    document.getElementById('btn-sound-toggle')?.addEventListener('click', () => {
      App._soundPanelOpen = !App._soundPanelOpen;
      App.renderHeader();
    });

    document.getElementById('btn-music-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof Sound !== 'undefined') {
        Sound.toggleMusic();
        App.renderHeader();
      }
    });

    document.getElementById('slider-sfx')?.addEventListener('input', (e) => {
      if (typeof Sound !== 'undefined') Sound.setSfxVolume(parseInt(e.target.value) / 100);
    });

    document.getElementById('slider-music')?.addEventListener('input', (e) => {
      if (typeof Sound !== 'undefined') Sound.setMusicVolume(parseInt(e.target.value) / 100);
    });

    // Close sound panel when clicking outside
    if (App._soundPanelOpen) {
      setTimeout(() => {
        document.addEventListener('click', function _closeSoundPanel(e) {
          if (!e.target.closest('.header-sound-wrap')) {
            App._soundPanelOpen = false;
            App.renderHeader();
            document.removeEventListener('click', _closeSoundPanel);
          }
        });
      }, 0);
    }
  },

  render() {
    const app = document.getElementById('app');

    // Always re-render header
    this.renderHeader();

    let connectionBanner = '';
    if (State.connectionStatus === 'disconnected' || State.connectionStatus === 'reconnecting') {
      connectionBanner = `<div class="connection-banner">
        <span class="connection-dot"></span>
        ${State.connectionStatus === 'reconnecting'
          ? I18n.t('reconnectingAttempt', { n: State._reconnectAttempt })
          : I18n.t('connectionLost')}
      </div>`;
    } else if (State.connectionStatus === 'failed') {
      connectionBanner = `<div class="connection-banner failed">
        <span>${I18n.t('reconnectFailed')}</span>
        <button class="btn btn-small" id="btn-retry-connect">${I18n.t('retry')}</button>
      </div>`;
    }

    // Clean up previous screen handlers
    if (typeof BiddingScreen !== 'undefined' && BiddingScreen.detach) BiddingScreen.detach();

    let screenHtml = '';
    switch (State.screen) {
      case 'lobby':
        screenHtml = LobbyScreen.render();
        break;
      case 'waitingRoom':
        screenHtml = WaitingRoomScreen.render();
        break;
      case 'bidding':
        screenHtml = BiddingScreen.render();
        break;
      case 'playing':
        screenHtml = PlayingScreen.render();
        break;
      case 'scoreboard':
        screenHtml = ScoreboardScreen.render();
        break;
    }

    app.innerHTML = connectionBanner + screenHtml;

    // Attach screen events
    switch (State.screen) {
      case 'lobby': LobbyScreen.attach(); break;
      case 'waitingRoom': WaitingRoomScreen.attach(); break;
      case 'bidding': BiddingScreen.attach(); break;
      case 'playing': PlayingScreen.attach(); break;
      case 'scoreboard': ScoreboardScreen.attach(); break;
    }

    // Reconnect button
    document.getElementById('btn-retry-connect')?.addEventListener('click', () => {
      Socket.manualReconnect();
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  // Restore deck style preference
  const savedDeck = localStorage.getItem('triumphDeckStyle');
  if (savedDeck) {
    State.deckStyle = savedDeck;
    document.body.setAttribute('data-deck', savedDeck);
  }

  // Restore theme preference
  const savedTheme = localStorage.getItem('triumphTheme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Initialize i18n (sets suit names)
  I18n.init();

  App.render();
});
