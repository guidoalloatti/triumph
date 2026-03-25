const SUIT_SYMBOLS = {
  hearts: '\u2665',
  diamonds: '\u2666',
  clubs: '\u2663',
  spades: '\u2660'
};

// These will be updated by I18n.init() and I18n.setLang()
const SUIT_NAMES = {
  hearts: 'Corazones',
  diamonds: 'Diamantes',
  clubs: 'Treboles',
  spades: 'Picas'
};

const SUIT_COLORS = {
  hearts: 'red',
  diamonds: 'red',
  clubs: 'black',
  spades: 'black'
};

const CardComponent = {
  render(card, options = {}) {
    const { clickable = false, dimmed = false, small = false, faceDown = false, neutral = false } = options;
    if (faceDown) {
      return `<div class="card face-down ${small ? 'card-small' : ''}">
        <div class="card-back"></div>
      </div>`;
    }
    // Always use suit color (red for hearts/diamonds, black for clubs/spades)
    const color = SUIT_COLORS[card.suit];
    const symbol = SUIT_SYMBOLS[card.suit];
    const isHighCard = ['A', 'K', 'Q', 'J'].includes(card.rank);
    const isTrump = State.trumpSuit && card.suit === State.trumpSuit;

    const classes = [
      'card',
      color,                                 // always red or black
      clickable ? 'clickable' : '',
      dimmed ? 'dimmed' : '',
      small ? 'card-small' : '',
      isHighCard ? 'card-high' : '',
      isTrump ? 'card-trump' : '',
      neutral ? 'card-neutral' : ''
    ].filter(Boolean).join(' ');

    // Suit span with per-suit class for diamond size fix
    const suitSpan = `<span class="card-suit suit-${card.suit}">${symbol}</span>`;

    // Full center content everywhere — suits visible on table too
    const centerContent = this._getCenterPips(card.rank, symbol, card.suit);

    // Badge: visual marker in top-right (only in hand, not neutral)
    let badge = '';
    if (!neutral) {
      if (isTrump) {
        // All trump cards get a gold star badge
        badge = `<div class="card-badge card-badge-trump">★</div>`;
      } else if (isHighCard) {
        // High non-trump cards get distinct icons
        const icon = { A: '✦', K: '♔', Q: '♕', J: '♘' }[card.rank] || card.rank;
        badge = `<div class="card-badge card-badge-high">${icon}</div>`;
      }
    }

    return `<div class="${classes}" data-card-id="${card.id}" draggable="false">
      ${badge}
      <div class="card-corner top-left">
        <span class="card-rank">${card.rank}</span>
        ${suitSpan}
      </div>
      <div class="card-center">${centerContent}</div>
      <div class="card-corner bottom-right">
        <span class="card-rank">${card.rank}</span>
        ${suitSpan}
      </div>
    </div>`;
  },

  _getCenterPips(rank, symbol, suit) {
    const face = { J: 'J', Q: 'Q', K: 'K', A: 'A' };
    if (face[rank]) {
      return `<div class="card-center-face"><span class="card-face-letter">${face[rank]}</span><span class="card-face-suit suit-${suit}">${symbol}</span></div>`;
    }
    const num = parseInt(rank);
    if (isNaN(num)) return symbol;
    let pips = '';
    for (let i = 0; i < num; i++) {
      pips += `<span class="pip suit-${suit}">${symbol}</span>`;
    }
    return `<div class="card-pips pips-${num}">${pips}</div>`;
  },

  renderTrump(card) {
    if (!card) return '';
    const symbol = SUIT_SYMBOLS[card.suit];
    const color = SUIT_COLORS[card.suit];
    const name = SUIT_NAMES[card.suit];
    return `<div class="trump-indicator">
      <span class="trump-label">${I18n.t('trump')}</span>
      <span class="trump-suit ${color}">${symbol}</span>
      <span class="trump-suit-name">${name}</span>
    </div>`;
  },

  renderSidebarTrump(card) {
    if (!card) return '';
    const symbol = SUIT_SYMBOLS[card.suit];
    const color = SUIT_COLORS[card.suit];
    const name = SUIT_NAMES[card.suit];
    return `<div class="sidebar-trump">
      <div>
        <div class="sidebar-trump-label">${I18n.t('trump')}</div>
        <div class="sidebar-trump-name">${name}</div>
        <div class="sidebar-trump-card">${card.rank} ${I18n.t('of')} ${name}</div>
      </div>
      <div class="sidebar-trump-suit ${color}">${symbol}</div>
    </div>`;
  }
};
