const BiddingScreen = {
  render() {
    const isMyTurn = State.currentPlayerId === State.playerId;
    const maxBid = State.cardsThisRound;
    const firstPlayerIndex = (State.dealerIndex + 1) % State.gamePlayers.length;

    const currentPlayer = State.gamePlayers.find(p => p.id === State.currentPlayerId);

    const totalBid = Object.values(State.bids).reduce((sum, b) => sum + b, 0);
    const remaining = State.cardsThisRound - totalBid;

    // --- Play position ---
    const n = State.gamePlayers.length;
    const myIdx = State.gamePlayers.findIndex(p => p.id === State.playerId);
    let posLabel = '';
    if (n > 0 && myIdx >= 0) {
      const myPlayPos = ((myIdx - firstPlayerIndex + n) % n) + 1;
      if (myPlayPos === n) posLabel = I18n.t('posLast');
      else if (myPlayPos === n - 1 && n >= 3) posLabel = I18n.t('posSecondLast');
      else {
        const ordinals = I18n.t('posOrdinals');
        posLabel = (Array.isArray(ordinals) && ordinals[myPlayPos]) ? ordinals[myPlayPos] : `${myPlayPos}°`;
      }
    }

    // --- Round phase badge ---
    const ri = State.roundIndex;
    let phaseBadge = '';
    if (ri === 9 || ri === 10) {
      phaseBadge = `<span class="round-phase-badge phase-peak">▲ ${I18n.t('roundPeak')}</span>`;
    } else if (ri > 10) {
      phaseBadge = `<span class="round-phase-badge phase-down">▼ ${I18n.t('roundDown')}</span>`;
    }

    // --- Top bar ---
    const topBar = `<div class="top-bar">
      <div class="top-bar-round">${I18n.t('round')}${State.roundIndex + 1}/20 &middot; ${State.cardsThisRound} ${I18n.t('cards')} ${phaseBadge}</div>
      <div class="top-bar-trump ${SUIT_COLORS[State.trumpSuit]}">
        <span class="top-bar-trump-label">${I18n.t('trump')}</span>
        <span class="top-bar-trump-icon">${SUIT_SYMBOLS[State.trumpSuit]}</span>
        <span>${SUIT_NAMES[State.trumpSuit]}</span>
      </div>
      <div class="top-bar-bids-summary">
        ${I18n.t('bids')} <strong>${totalBid}</strong> / ${State.cardsThisRound}
        <span class="${totalBid > State.cardsThisRound ? 'negative' : totalBid < State.cardsThisRound ? 'positive' : ''}">${totalBid > State.cardsThisRound ? ` (${I18n.t('overbid')})` : totalBid < State.cardsThisRound ? ` (${I18n.t('underbid')})` : ` (${I18n.t('exact')})`}</span>
      </div>
      ${posLabel ? `<div class="top-bar-position">${I18n.t('yourPosition')}: <strong>${posLabel}</strong></div>` : ''}
    </div>`;

    // --- Sidebar: bid controls + recommendation ---
    let sidebarBid = '';
    if (isMyTurn) {
      const buttons = [];
      for (let i = 0; i <= maxBid; i++) {
        const dangerLevel = maxBid > 0 ? i / maxBid : 0;
        let tierClass = 'bid-safe';
        if (dangerLevel > 0.7) tierClass = 'bid-extreme';
        else if (dangerLevel > 0.4) tierClass = 'bid-risky';
        else if (dangerLevel > 0.15) tierClass = 'bid-moderate';
        if (i === 0) tierClass = 'bid-zero';
        buttons.push(`<button class="btn-bid-new ${tierClass}" data-bid="${i}">
          <span class="bid-num">${i}</span>
        </button>`);
      }

      const recommendation = this._getRecommendation();

      sidebarBid = `<div class="sidebar-bid-panel bid-active">
        <div class="sidebar-bid-question">${I18n.t('bidQuestion')}</div>
        <div class="bid-keyboard-hint">${I18n.t('keyboardHint')}</div>
        <div class="bid-stats">
          <div class="bid-stat">
            <div class="bid-stat-value">${State.cardsThisRound}</div>
            <div class="bid-stat-label">${I18n.t('totalCards')}</div>
          </div>
          <div class="bid-stat">
            <div class="bid-stat-value bid-stat-claimed">${totalBid}</div>
            <div class="bid-stat-label">${I18n.t('bidCards')}</div>
          </div>
          <div class="bid-stat">
            <div class="bid-stat-value ${remaining < 0 ? 'negative' : 'positive'}">${remaining}</div>
            <div class="bid-stat-label">${I18n.t('available')}</div>
          </div>
        </div>
        <div class="bid-buttons-new">${buttons.join('')}</div>
        ${recommendation}
      </div>`;
    } else {
      sidebarBid = `<div class="sidebar-bid-panel">
        <div class="sidebar-bid-waiting">${I18n.t('waitingFor')} <strong>${currentPlayer?.name || '...'}</strong>...</div>
        <div class="bid-stats">
          <div class="bid-stat">
            <div class="bid-stat-value">${State.cardsThisRound}</div>
            <div class="bid-stat-label">${I18n.t('totalCards')}</div>
          </div>
          <div class="bid-stat">
            <div class="bid-stat-value bid-stat-claimed">${totalBid}</div>
            <div class="bid-stat-label">${I18n.t('bidCards')}</div>
          </div>
          <div class="bid-stat">
            <div class="bid-stat-value ${remaining < 0 ? 'negative' : 'positive'}">${remaining}</div>
            <div class="bid-stat-label">${I18n.t('available')}</div>
          </div>
        </div>
      </div>`;
    }

    const _DECK_ABBR = { classic: null, filigree: 'Fig', animated: 'Ani', retro: 'Ret', futuristic: 'Fut', animals: 'Zoo', nature: 'Nat', astronomy: 'Ast', architecture: 'Arc', mythology: 'Myt' };

    // Player list in PLAY ORDER (starting from firstPlayer, going around)
    const playersInOrder = [];
    for (let i = 0; i < n; i++) {
      playersInOrder.push(State.gamePlayers[(firstPlayerIndex + i) % n]);
    }
    const playersList = playersInOrder.map((p, orderIdx) => {
      const isCurrent = p.id === State.currentPlayerId;
      const isMe = p.id === State.playerId;
      const origIdx = State.gamePlayers.indexOf(p);
      const isDealer = origIdx === State.dealerIndex;
      const hasBid = p.bid !== null && p.bid !== undefined;
      const pColor = State.getPlayerColor(p.id);
      const deckAbbr = p.deckStyle && p.deckStyle !== 'classic' ? (_DECK_ABBR[p.deckStyle] || null) : null;
      return `<div class="bid-player ${isCurrent ? 'current-turn' : ''} ${isMe ? 'is-me' : ''}">
        <span class="bid-player-order">${orderIdx + 1}</span>
        <span class="bid-player-name">
          <span class="player-color-dot" style="background:${pColor}"></span>
          ${isDealer ? `<span class="dealer-badge" title="${I18n.t('deals')}">D</span>` : ''}
          ${p.name}${isMe ? ` <span class="bid-player-you">(${I18n.t('you')})</span>` : ''}
          ${deckAbbr ? `<span class="seat-deck-badge deck-${p.deckStyle}" title="${p.deckStyle}">${deckAbbr}</span>` : ''}
        </span>
        ${hasBid
          ? `<span class="bid-player-bid">${p.bid}</span>`
          : (isCurrent ? `<span class="bid-player-waiting">${I18n.t('thinking')}</span>` : '<span class="bid-player-pending">-</span>')}
      </div>`;
    }).join('');

    const _RANK_ORDER = { 'A': 14, 'K': 13, 'Q': 12, 'J': 11, '10': 10, '9': 9, '8': 8, '7': 7, '6': 6, '5': 5, '4': 4, '3': 3, '2': 2 };
    const _SUIT_ORDER = ['hearts', 'diamonds', 'clubs', 'spades'];
    const sortedHand = [...State.hand].sort((a, b) => {
      const at = a.suit === State.trumpSuit ? 0 : 1, bt = b.suit === State.trumpSuit ? 0 : 1;
      if (at !== bt) return at - bt;
      const as = _SUIT_ORDER.indexOf(a.suit), bs = _SUIT_ORDER.indexOf(b.suit);
      if (as !== bs) return as - bs;
      return (_RANK_ORDER[b.rank] || 0) - (_RANK_ORDER[a.rank] || 0);
    });
    const handHtml = sortedHand.map(card => CardComponent.render(card)).join('');

    const trumpCardHtml = State.trumpCard
      ? `<div class="bid-trump-display">
          <div class="bid-trump-card">${CardComponent.render(State.trumpCard, { neutral: true })}</div>
          <div class="bid-trump-info">
            <span class="bid-trump-label">${I18n.t('trumpCard')}</span>
            <span class="bid-trump-suit ${SUIT_COLORS[State.trumpSuit]}">${SUIT_SYMBOLS[State.trumpSuit]} ${SUIT_NAMES[State.trumpSuit]}</span>
          </div>
        </div>`
      : '';

    const emoteBtn = typeof Emotes !== 'undefined' ? Emotes.renderButton() : '';
    const emotePanel = typeof Emotes !== 'undefined' ? Emotes.renderPanel() : '';

    return `<div class="game-layout">
      <div class="game-main">
        ${topBar}
        ${trumpCardHtml}
        <div class="bid-players-list">${playersList}</div>
        <div class="hand" id="player-hand">${handHtml}</div>
        ${emoteBtn}
        ${emotePanel}
      </div>
      <div class="game-sidebar">
        ${sidebarBid}
        ${MatchScoreboardComponent.renderSidebar()}
        ${typeof GameLog !== 'undefined' ? GameLog.render() : ''}
      </div>
    </div>`;
  },

  _getRecommendation() {
    const hand = State.hand;
    if (!hand || hand.length === 0) return '';

    const trumpSuit = State.trumpSuit;
    const numPlayers = State.gamePlayers.length;
    const cardsThisRound = State.cardsThisRound;
    const RANK_VAL = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
    const allSuits = ['hearts', 'diamonds', 'clubs', 'spades'];

    // --- Analyze hand by suit ---
    const suitData = {};
    allSuits.forEach(s => { suitData[s] = { cards: [], highCount: 0 }; });
    hand.forEach(card => {
      suitData[card.suit].cards.push(card);
      if (['A', 'K', 'Q'].includes(card.rank)) suitData[card.suit].highCount++;
    });
    const trumpCards = suitData[trumpSuit].cards;
    const trumpCount = trumpCards.length;
    const trumpHighCount = suitData[trumpSuit].highCount;

    // === PLAYER-COUNT-AWARE PROBABILITY MODEL ===
    //
    // With more players: trump cards face more competition, non-trump cards face higher ruff risk.
    // With fewer players: individual cards are worth more.

    // Trump scaling: each extra player beyond 2 reduces trump reliability by ~3.5%
    // 2p→1.00, 4p→0.93, 6p→0.86, 8p→0.79, 10p→0.72
    const trumpScale = Math.max(0.55, 1.0 - (numPlayers - 2) * 0.035);

    // Ruff risk: probability at least one of N-1 opponents will be void in a suit and play trump
    // Per-player void probability decreases as round cards increase (more cards = harder to be void)
    // pVoid ≈ (78/104)^cardsPerPlayer — probability a player draws NO cards of a given suit
    const pVoidOneSuit = Math.pow(78 / 104, cardsThisRound); // (non-suit / total)^cards
    const ruffRisk = 1 - Math.pow(1 - pVoidOneSuit, numPlayers - 1);

    // Trump win probability by rank
    const trumpWinProb = (rv) => {
      if (rv >= 14) return Math.min(0.98, 1.00 * trumpScale); // A
      if (rv >= 13) return 0.88 * trumpScale; // K
      if (rv >= 12) return 0.70 * trumpScale; // Q
      if (rv >= 11) return 0.52 * trumpScale; // J
      if (rv >= 10) return 0.38 * trumpScale; // 10
      if (rv >= 9)  return 0.28 * trumpScale; // 9
      if (rv >= 8)  return 0.20 * trumpScale; // 8
      return 0.13 * trumpScale; // 2-7
    };

    // Non-trump win probability: high card must avoid both higher suit card AND ruff
    // Higher cards in same suit I hold protect me (they prevent higher same-suit plays)
    const nonTrumpWinProb = (rv, numSuitCards) => {
      // Base probability of not being over-beaten in suit, scaled by player count
      // More players = more likely someone holds a higher card
      // higher-rank cards available = 2*(14-rv) copies in full deck (2 decks)
      const higherCards = 2 * Math.max(0, 14 - rv); // cards in deck that beat this
      const deckRemaining = 104 - hand.length;
      const pBeatInSuit = 1 - Math.pow(Math.max(0, (deckRemaining - higherCards) / deckRemaining), numPlayers - 1);
      let base = 0;
      if (rv >= 14) base = (1 - ruffRisk * 0.85);         // A: only ruff beats it
      else if (rv >= 13 && numSuitCards >= 2) base = (1 - pBeatInSuit * 0.5) * (1 - ruffRisk * 0.7);
      else if (rv >= 12 && numSuitCards >= 3) base = (1 - pBeatInSuit * 0.7) * (1 - ruffRisk * 0.6);
      return Math.max(0, base);
    };

    // Void suit ruff value: how much a void is worth given current trump count
    // Each void + trump gives ruff potential, but diminishes per extra void
    const voidSuits = allSuits.filter(s => suitData[s].cards.length === 0 && s !== trumpSuit);
    const voidBonus = voidSuits.reduce((acc, _, i) => {
      if (i >= trumpCount) return acc; // no trump to ruff with
      const voidValue = Math.max(0.15, 0.45 - numPlayers * 0.02); // less value with more players
      return acc + voidValue;
    }, 0);

    // --- Score each card ---
    let winnerScore = 0;
    let probableScore = 0;

    // Trump cards (sorted best first)
    trumpCards.slice().sort((a, b) => RANK_VAL[b.rank] - RANK_VAL[a.rank]).forEach(c => {
      const p = trumpWinProb(RANK_VAL[c.rank]);
      if (p >= 0.7) winnerScore += p;
      else probableScore += p;
    });

    // Non-trump cards
    allSuits.forEach(suit => {
      if (suit === trumpSuit) return;
      const cards = suitData[suit].cards;
      if (cards.length === 0) return;
      cards.slice().sort((a, b) => RANK_VAL[b.rank] - RANK_VAL[a.rank]).forEach(c => {
        const p = nonTrumpWinProb(RANK_VAL[c.rank], cards.length);
        if (p >= 0.65) winnerScore += p;
        else if (p >= 0.2) probableScore += p;
      });
    });

    // --- Position & bid state ---
    const totalBid = Object.values(State.bids).reduce((sum, b) => sum + b, 0);
    const bidsPlaced = Object.keys(State.bids).length;
    const isLastBidder = bidsPlaced === numPlayers - 1;
    const isEarlyBidder = bidsPlaced <= 1;
    const positionLabel = isLastBidder ? I18n.t('recLate') : (isEarlyBidder ? I18n.t('recEarly') : I18n.t('recMiddle'));

    // Late position bonus: you can see exactly how many tricks are "available"
    let positionAdj = 0;
    if (isLastBidder) {
      const available = cardsThisRound - totalBid;
      if (available > 0) positionAdj = Math.min(0.5, available * 0.2); // underbid → go up
      else if (available < 0) positionAdj = Math.max(-0.5, available * 0.25); // overbid → go down
    }

    // --- Final estimate ---
    const rawEstimate = winnerScore + probableScore * 0.55 + voidBonus + positionAdj;
    const estimated = Math.round(rawEstimate);
    const low = Math.max(0, estimated - 1);
    const high = Math.min(cardsThisRound, estimated + 1);

    // --- Tips ---
    const tips = [];
    const totalHighCards = allSuits.reduce((sum, s) => sum + suitData[s].highCount, 0);

    if (trumpCount >= 3 && trumpHighCount >= 2) {
      tips.push(I18n.t('tipDominant'));
    } else if (trumpCount >= 3) {
      tips.push(I18n.t('tipAggressive'));
    } else if (trumpCount === 0 && totalHighCards <= 1) {
      tips.push(I18n.t('tipWeak'));
    } else if (totalHighCards >= 3 && trumpCount === 0) {
      tips.push(I18n.t('tipHighCards'));
    } else {
      tips.push(I18n.t('tipBalanced'));
    }

    if (isLastBidder) {
      tips.push(I18n.t('tipLatePosition'));
      if (totalBid > cardsThisRound) tips.push(I18n.t('tipOverbid'));
      else if (totalBid < cardsThisRound - 1) tips.push(I18n.t('tipUnderbid'));
    }

    // Player count tip
    if (numPlayers >= 6 && trumpCount === 0) {
      tips.push(I18n.t('tipManyPlayersNoTrump'));
    }

    const rangeText = low === high ? `${low}` : `${low}-${high}`;

    // --- Suit breakdown ---
    const suitBreakdown = allSuits
      .filter(suit => suitData[suit].cards.length > 0)
      .map(suit => {
        const d = suitData[suit];
        const isTrump = suit === trumpSuit;
        const sorted = d.cards.slice().sort((a, b) => RANK_VAL[b.rank] - RANK_VAL[a.rank]);
        const topCards = sorted.slice(0, 3).map(c => c.rank).join(' ');
        return `<div class="rec-suit-row">
          <span class="rec-suit-icon ${SUIT_COLORS[suit]}">${SUIT_SYMBOLS[suit]}</span>
          <span class="rec-suit-name">${SUIT_NAMES[suit]}${isTrump ? ` (${I18n.t('trumpSuit')})` : ''}</span>
          <span class="rec-suit-count">${d.cards.length}</span>
          <span class="rec-suit-high">${topCards}</span>
        </div>`;
      }).join('');

    const voidInfo = voidSuits.length > 0
      ? `<div class="rec-void-info">${I18n.t('noSuit')} ${voidSuits.map(s => `${SUIT_SYMBOLS[s]} ${SUIT_NAMES[s]}`).join(', ')} &mdash; ${I18n.t('canTrump')}</div>`
      : '';

    // --- Strength meter ---
    const strengthPct = Math.min(100, Math.round((rawEstimate / Math.max(1, cardsThisRound)) * 100));
    const strengthLabel = strengthPct >= 60 ? I18n.t('recStrong') : (strengthPct >= 30 ? I18n.t('recMedium') : I18n.t('recWeakLabel'));
    const strengthColor = strengthPct >= 60 ? 'var(--green)' : (strengthPct >= 30 ? 'var(--yellow)' : 'var(--accent)');

    const expanded = State._recExpanded;

    return `<div class="sidebar-recommendation">
      <button class="rec-toggle" id="btn-rec-toggle">
        <span class="rec-toggle-icon">${expanded ? '&#9660;' : '&#9654;'}</span>
        <span>${I18n.t('suggestion')} <strong>${rangeText}</strong></span>
      </button>
      <div class="rec-summary">${tips[0]}</div>
      <div class="rec-expanded ${expanded ? 'rec-show' : ''}">
        <div class="rec-strength-bar">
          <div class="rec-strength-label">${I18n.t('recStrength')}: <strong>${strengthLabel}</strong></div>
          <div class="rec-strength-track"><div class="rec-strength-fill" style="width:${strengthPct}%;background:${strengthColor}"></div></div>
        </div>
        <div class="rec-stats-grid">
          <div class="rec-stat-item">
            <span class="rec-stat-num">${Math.round(winnerScore * 10) / 10}</span>
            <span class="rec-stat-lbl">${I18n.t('recWinners')}</span>
          </div>
          <div class="rec-stat-item">
            <span class="rec-stat-num">${Math.round(probableScore * 10) / 10}</span>
            <span class="rec-stat-lbl">${I18n.t('recProbable')}</span>
          </div>
          <div class="rec-stat-item">
            <span class="rec-stat-num">${trumpCount}</span>
            <span class="rec-stat-lbl">${I18n.t('trumps')}</span>
          </div>
          <div class="rec-stat-item">
            <span class="rec-stat-num">${positionLabel}</span>
            <span class="rec-stat-lbl">${I18n.t('recPosition')}</span>
          </div>
        </div>
        <div class="rec-detail-label">${I18n.t('handAnalysis')}</div>
        <div class="rec-suit-breakdown">${suitBreakdown}</div>
        ${voidInfo}
        ${tips.length > 1 ? `<div class="rec-extra-tips">${tips.slice(1).map(t => `<div class="rec-tip-item">${t}</div>`).join('')}</div>` : ''}
      </div>
    </div>`;
  },

  _keyHandler: null,

  attach() {
    const isMyTurn = State.currentPlayerId === State.playerId;
    const maxBid = State.cardsThisRound;

    document.querySelectorAll('.btn-bid-new').forEach(btn => {
      btn.addEventListener('click', () => {
        Socket.emitBid(parseInt(btn.dataset.bid));
        if (typeof Sound !== 'undefined') Sound.play('bidPlaced');
      });
    });

    // Keyboard number keys for quick bidding
    if (isMyTurn) {
      this._keyHandler = (e) => {
        const num = parseInt(e.key);
        if (!isNaN(num) && num >= 0 && num <= maxBid) {
          Socket.emitBid(num);
          if (typeof Sound !== 'undefined') Sound.play('bidPlaced');
        }
      };
      document.addEventListener('keydown', this._keyHandler);
    }

    document.getElementById('btn-rec-toggle')?.addEventListener('click', () => {
      State._recExpanded = !State._recExpanded;
      App.render();
    });

    MatchScoreboardComponent.attachSidebarEvents();
    HandDragDrop.attach();
    if (typeof Emotes !== 'undefined') Emotes.attach();
    if (typeof GameLog !== 'undefined') GameLog.attach();
  },

  detach() {
    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
  }
};
