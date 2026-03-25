const PlayerListComponent = {
  render(players, options = {}) {
    const { showBids = false, showTricks = false, showScores = false, currentPlayerId = null, dealerIndex = -1, firstPlayerIndex = -1 } = options;

    return `<div class="player-list">
      ${players.map((p, i) => {
        const isCurrent = p.id === currentPlayerId;
        const isMe = p.id === State.playerId;
        const isDealer = i === dealerIndex;
        const isFirst = i === firstPlayerIndex;
        return `<div class="player-item ${isCurrent ? 'current-turn' : ''} ${isMe ? 'is-me' : ''}">
          <span class="player-name">
            ${isDealer ? `<span class="dealer-badge" title="${I18n.t('deals')}">D</span>` : ''}
            ${isFirst ? `<span class="first-player-badge" title="${I18n.t('starts')}">1</span>` : ''}
            ${p.name}${isMe ? ` (${I18n.t('you')})` : ''}
          </span>
          <span class="player-info">
            ${showBids && p.bid !== null && p.bid !== undefined ? `<span class="player-bid">${I18n.t('bid')} ${p.bid}</span>` : ''}
            ${showTricks ? `<span class="player-tricks">${I18n.t('wonTricks')} ${p.tricksWon}</span>` : ''}
            ${showScores ? `<span class="player-score">${p.score} ${I18n.t('pts')}</span>` : ''}
          </span>
        </div>`;
      }).join('')}
    </div>`;
  }
};
