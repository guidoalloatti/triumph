const MatchScoreboardComponent = {
  renderSidebar() {
    const players = State.gamePlayers;
    if (players.length === 0) return '';

    const sorted = [...players].sort((a, b) => b.score - a.score);
    const history = State.roundHistory || [];
    const expanded = State.showDetailModal;

    const scoresHtml = sorted.map((p, i) => {
      const isMe = p.id === State.playerId;
      const pColor = State.getPlayerColor(p.id);
      return `<div class="sidebar-player ${isMe ? 'is-me' : ''}">
        <div class="sidebar-player-name">
          <span class="player-color-dot" style="background:${pColor}"></span>
          <span class="sidebar-player-rank">${i + 1}</span>
          ${p.name}${isMe ? ` <span style="opacity:0.5;font-size:10px">(${I18n.t('you')})</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          ${p.bid !== null && p.bid !== undefined
            ? `<span class="sidebar-player-bid">${p.tricksWon}/${p.bid}</span>`
            : ''}
          <span class="sidebar-player-score">${p.score}</span>
        </div>
      </div>`;
    }).join('');

    let detailHtml = '';
    if (expanded && history.length > 0) {
      detailHtml = `<div class="sidebar-detail-table">
        <div class="sidebar-detail-scroll">
          ${this._renderTransposedTable(sorted, history)}
        </div>
        <div class="sidebar-detail-legend">${I18n.t('legendText')}</div>
      </div>`;
    }

    return `<div class="sidebar-scoreboard">
      <div class="sidebar-header">
        <span>${I18n.t('scoreboard')}</span>
        ${history.length > 0
          ? `<button class="btn-details" id="btn-toggle-details">${expanded ? I18n.t('hide') : `${I18n.t('details')} (${I18n.t('round')}${history.length})`}</button>`
          : ''}
      </div>
      <div class="sidebar-scores">${scoresHtml}</div>
      ${detailHtml}
    </div>`;
  },

  attachSidebarEvents() {
    document.getElementById('btn-toggle-details')?.addEventListener('click', () => {
      State.showDetailModal = !State.showDetailModal;
      App.render();
    });
  },

  renderForScoreboard() {
    const players = State.gamePlayers.length > 0 ? State.gamePlayers : [];
    const history = State.roundHistory || [];
    if (players.length === 0 || history.length === 0) return '';

    const finalScores = State.finalScores;
    const sorted = finalScores
      ? finalScores.map(fs => {
          const gp = players.find(p => p.id === fs.id);
          return gp || fs;
        })
      : [...players].sort((a, b) => b.score - a.score);

    return `<div style="overflow-x:auto;margin-top:16px">
      ${this._renderTransposedTable(sorted, history, finalScores)}
      <div style="margin-top:8px;font-size:12px;color:var(--text-muted)">${I18n.t('legendText')}</div>
    </div>`;
  },

  _renderTransposedTable(sorted, history, finalScores) {
    const playerHeaders = sorted.map(p => `<th class="detail-player-header">${p.name}</th>`).join('');

    const _cardsForRound = (idx) => {
      if (idx <= 9) return idx + 1;
      if (idx === 10) return 10;
      return 20 - idx;
    };

    const rows = history.map((roundScores, i) => {
      const cells = sorted.map(p => {
        const ps = roundScores[p.id];
        if (!ps) return '<td>-</td>';
        const won = ps.bid === ps.tricksWon;
        return `<td class="${won ? 'round-won-cell' : 'round-lost-cell'}">
          <div class="round-cell-bid">${ps.tricksWon}/${ps.bid}</div>
          <div class="round-cell-pts ${ps.roundScore >= 0 ? 'positive' : 'negative'}">${ps.roundScore > 0 ? '+' : ''}${ps.roundScore}</div>
        </td>`;
      }).join('');
      const cards = _cardsForRound(i);
      const isCurrentRound = i === (State.roundIndex - 1) || (history.length - 1 === i);
      return `<tr class="${isCurrentRound ? 'detail-current-round' : ''}">
        <td class="detail-round-col">${I18n.t('round')}${i + 1}<span class="detail-round-cards">${cards}c</span></td>
        ${cells}
      </tr>`;
    }).join('');

    const totalCells = sorted.map(p => {
      const score = finalScores ? (finalScores.find(f => f.id === p.id)?.score ?? p.score) : p.score;
      return `<td class="detail-total-col">${score}</td>`;
    }).join('');

    return `<table class="detail-table">
      <thead><tr>
        <th class="detail-round-col">${I18n.t('roundCol')}</th>
        ${playerHeaders}
      </tr></thead>
      <tbody>
        ${rows}
        <tr class="detail-total-row">
          <td class="detail-round-col"><strong>${I18n.t('total')}</strong></td>
          ${totalCells}
        </tr>
      </tbody>
    </table>`;
  }
};
