const GameLog = {
  render() {
    const entries = State.gameLog || [];
    const collapsed = State.gameLogCollapsed;
    const toggleLabel = collapsed ? I18n.t('logExpand') : I18n.t('logMinimize');

    if (entries.length === 0 && collapsed) return '';

    const body = collapsed ? '' : (() => {
      const visible = entries.slice(-80).reverse();
      const items = visible.map(e =>
        `<div class="glog-entry glog-${e.type}">${e.text}</div>`
      ).join('');
      return `<div class="game-log-body" id="game-log-body">${items}</div>`;
    })();

    return `<div class="game-log ${collapsed ? 'game-log-collapsed' : ''}">
      <div class="game-log-header">
        <span>${I18n.t('logNarration')}</span>
        <button class="btn-log-toggle" id="btn-log-toggle" title="${collapsed ? I18n.t('logExpand') : I18n.t('logMinimize')}">${toggleLabel}</button>
      </div>
      ${body}
    </div>`;
  },

  attach() {
    const btn = document.getElementById('btn-log-toggle');
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        State.gameLogCollapsed = !State.gameLogCollapsed;
        if (typeof App !== 'undefined' && App.render) App.render();
      });
    }
  }
};
