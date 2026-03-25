const TrickAreaComponent = {
  render(currentTrick, players, options = {}) {
    const { winnerId = null, showResult = false } = options;

    if (showResult && currentTrick.length > 0) {
      const winnerName = players.find(p => p.id === winnerId)?.name || '?';
      return `<div class="trick-area trick-result">
        <div class="trick-cards">
          ${currentTrick.map(tc => {
            const playerName = players.find(p => p.id === tc.playerId)?.name || '?';
            const isWinner = tc.playerId === winnerId;
            return `<div class="trick-card-wrapper ${isWinner ? 'winner' : ''}">
              <span class="trick-player-name">${playerName}</span>
              ${CardComponent.render(tc.card, { small: true, neutral: true })}
            </div>`;
          }).join('')}
        </div>
        <div class="trick-winner-text">${I18n.t('trickWinner')} ${winnerName}</div>
      </div>`;
    }

    if (currentTrick.length === 0) {
      return `<div class="trick-area">
        <div class="trick-empty">${I18n.t('waitingFirstCard')}</div>
      </div>`;
    }

    return `<div class="trick-area">
      <div class="trick-cards">
        ${currentTrick.map(tc => {
          const playerName = players.find(p => p.id === tc.playerId)?.name || '?';
          return `<div class="trick-card-wrapper">
            <span class="trick-player-name">${playerName}</span>
            ${CardComponent.render(tc.card, { small: true })}
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }
};
