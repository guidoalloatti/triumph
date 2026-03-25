const ScoreboardScreen = {
  render() {
    const isGameOver = State.finalScores !== null;
    if (isGameOver) {
      return this.renderGameOver();
    }
    return '';
  },

  renderGameOver() {
    const rows = State.finalScores.map((s, i) => {
      const medal = i === 0 ? ` ${I18n.t('pos1')}` : i === 1 ? ` ${I18n.t('pos2')}` : i === 2 ? ` ${I18n.t('pos3')}` : '';
      return `<tr class="${i === 0 ? 'winner-row' : ''}">
        <td>${i + 1}${medal}</td>
        <td>${s.name}</td>
        <td><strong>${s.score}</strong></td>
      </tr>`;
    }).join('');

    return `<div class="screen scoreboard-screen">
      <h2>${I18n.t('gameOver')}</h2>
      <div class="winner-announcement">
        <span class="winner-name">${State.winner.name}</span> ${I18n.t('winsWithPoints', { score: State.winner.score })}
      </div>
      <table class="score-table">
        <thead>
          <tr>
            <th>#</th>
            <th>${I18n.t('player')}</th>
            <th>${I18n.t('points')}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      ${MatchScoreboardComponent.renderForScoreboard()}
      <div style="padding-top:8px">
        ${State.isHost
          ? `<button id="btn-new-game" class="btn btn-primary">${I18n.t('newGame')}</button>`
          : `<p class="waiting-text">${I18n.t('waitingForHostShort')}</p>`}
      </div>
    </div>`;
  },

  attach() {
    document.getElementById('btn-new-game')?.addEventListener('click', () => {
      Socket.emitNewGame();
    });
  }
};

// --- Round-end modal overlay system ---
const RoundEndOverlay = {
  _timeout: null,

  show(roundScores) {
    this.dismiss();
    const me = roundScores[State.playerId];
    if (!me) return;

    const matched = me.bid === me.tricksWon;
    const winEmojis = ['&#127942;', '&#128170;', '&#11088;', '&#128293;', '&#9889;'];
    const loseEmojis = ['&#128148;', '&#128556;', '&#127788;', '&#128064;'];
    const icon = matched
      ? winEmojis[Math.floor(Math.random() * winEmojis.length)]
      : loseEmojis[Math.floor(Math.random() * loseEmojis.length)];
    const resultClass = matched ? 'overlay-win' : 'overlay-lose';
    const resultText = matched ? I18n.t('wonRoundMessages') : I18n.t('lostRoundMessages');
    const scoreText = `${me.roundScore > 0 ? '+' : ''}${me.roundScore} ${I18n.t('pts')}`;

    // Play sound
    if (typeof Sound !== 'undefined') {
      Sound.play(matched ? 'roundWon' : 'roundLost');
    }

    // Record stats
    if (typeof Stats !== 'undefined') {
      Stats.recordBid(me.bid, me.tricksWon);
    }

    const sorted = Object.values(roundScores).sort((a, b) => b.totalScore - a.totalScore);
    const miniRows = sorted.map(s => {
      const isMe = s.playerId === State.playerId;
      const won = s.bid === s.tricksWon;
      const pColor = State.getPlayerColor(s.playerId);
      return `<div class="overlay-player ${isMe ? 'overlay-player-me' : ''}">
        <span class="player-color-dot" style="background:${pColor}"></span>
        <span class="overlay-player-name">${s.name}</span>
        <span class="overlay-player-bid">${s.tricksWon}/${s.bid}</span>
        <span class="overlay-player-pts ${won ? 'positive' : 'negative'}">${s.roundScore > 0 ? '+' : ''}${s.roundScore}</span>
        <span class="overlay-player-total">${s.totalScore}</span>
      </div>`;
    }).join('');

    const isHost = State.isHost;
    const continueLabel = isHost ? I18n.t('continueRound') : I18n.t('waitingForHostShort');

    const overlay = document.createElement('div');
    overlay.id = 'round-end-overlay';
    overlay.className = `round-overlay ${resultClass}`;
    overlay.innerHTML = `
      <div class="round-overlay-content">
        <div class="round-overlay-icon ${resultClass}">${icon}</div>
        <div class="round-overlay-title">${resultText}</div>
        <div class="round-overlay-score">${scoreText}</div>
        <div class="round-overlay-detail">
          ${I18n.t('youBid')} <strong>${me.bid}</strong> &middot; ${I18n.t('won')} <strong>${me.tricksWon}</strong>
        </div>
        <div class="round-overlay-players">${miniRows}</div>
        ${isHost || State.isBotGame
          ? `<button class="btn btn-primary overlay-continue-btn" id="btn-overlay-continue">${continueLabel}</button>`
          : `<div class="overlay-waiting-host">${continueLabel}</div>`}
      </div>
    `;
    document.body.appendChild(overlay);

    // Auto-continue for bot games after 5s, or wait for host click in multiplayer
    if (State.isBotGame) {
      this._timeout = setTimeout(() => {
        this.dismiss();
        Socket.emitNextRound();
      }, 5000);
    }

    document.getElementById('btn-overlay-continue')?.addEventListener('click', () => {
      this.dismiss();
      Socket.emitNextRound();
    });
  },

  dismiss() {
    if (this._timeout) {
      clearTimeout(this._timeout);
      this._timeout = null;
    }
    const el = document.getElementById('round-end-overlay');
    if (el) el.remove();
  }
};
