const WaitingRoomScreen = {
  render() {
    const playersList = State.players.map(p => {
      const color = State._playerColors?.[p.id] || 'var(--text-muted)';
      return `<li class="waiting-player ${p.id === State.playerId ? 'is-me' : ''}">
        <span class="player-color-dot" style="background:${color}"></span>
        ${p.name}${p.id === State.hostId ? ' <span class="host-badge">Host</span>' : ''}
      </li>`;
    }).join('');

    return `<div class="screen waiting-screen">
      <h2>${I18n.t('waitingRoom')}</h2>
      <div class="room-code-display">
        <span class="room-code-label">${I18n.t('code')}</span>
        <span class="room-code-value" id="room-code-copy">${State.roomCode}</span>
        <button class="btn btn-small" id="btn-copy">${I18n.t('copy')}</button>
      </div>
      <div class="waiting-players">
        <h3>${I18n.t('players')} (${State.players.length}/10)</h3>
        <ul class="player-wait-list">${playersList}</ul>
      </div>
      ${State.isHost ? `<button id="btn-start" class="btn btn-primary" ${State.players.length < 2 ? 'disabled' : ''}>
        ${I18n.t('startGame')}
      </button>` : `<p class="waiting-text">${I18n.t('waitingForHost')}</p>`}
      <button id="btn-leave-room" class="btn btn-ghost">${I18n.t('leaveRoom')}</button>
    </div>`;
  },

  attach() {
    document.getElementById('btn-copy')?.addEventListener('click', () => {
      navigator.clipboard.writeText(State.roomCode).then(() => {
        showToast(I18n.t('codeCopied'));
      });
    });

    document.getElementById('btn-start')?.addEventListener('click', () => {
      Socket.emit('start-game');
    });

    document.getElementById('btn-leave-room')?.addEventListener('click', () => {
      Socket.emit('leave-room');
      State.update({
        screen: 'lobby',
        roomCode: '',
        players: [],
        hostId: null,
        isHost: false
      });
    });
  }
};
