const PlayingScreen = {
  render() {
    const isMyTurn = State.currentPlayerId === State.playerId;
    const currentPlayer = State.gamePlayers.find(p => p.id === State.currentPlayerId);
    const me = State.gamePlayers.find(p => p.id === State.playerId);
    const others = State.gamePlayers.filter(p => p.id !== State.playerId);

    const firstPlayerIndex = (State.dealerIndex + 1) % State.gamePlayers.length;
    const firstPlayer = State.gamePlayers[firstPlayerIndex];

    const trickLeaderId = State.currentTrick.length > 0
      ? State.currentTrick[0].playerId
      : State.currentPlayerId;

    const currentWinningId = this._getCurrentWinner();

    const totalBid = State.gamePlayers.reduce((sum, p) => sum + (p.bid || 0), 0);

    const justPlayedId = State._lastPlayedBy;
    const animAge = State._lastPlayedAt ? (Date.now() - State._lastPlayedAt) : 9999;
    const showPlayAnim = animAge < 2000;

    // --- My index in player list ---
    const myIdx = State.gamePlayers.findIndex(p => p.id === State.playerId);

    // --- Play position ---
    const n = State.gamePlayers.length;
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
      ${me && me.bid !== null ? `<div class="top-bar-mybid">
        ${I18n.t('youBid')} <strong>${me.bid}</strong> &middot; ${I18n.t('won')} <strong>${me.tricksWon}</strong>
        &middot; <span class="${me.tricksWon === me.bid ? 'positive' : ''}">${me.bid - me.tricksWon > 0 ? `${I18n.t('remaining')} ${me.bid - me.tricksWon}` : (me.tricksWon === me.bid ? I18n.t('ok') : `+${me.tricksWon - me.bid}`)}</span>
      </div>` : ''}
    </div>`;

    // --- Opponents arranged by TRICK PLAY ORDER ---
    // Start from whoever leads this trick (or the last trick winner, or firstPlayer)
    const trickOrderStartId = State.showTrickResult
      ? State.lastTrickWinner
      : (State.currentTrick.length > 0 ? trickLeaderId : firstPlayer?.id);
    const trickOrderStartIdx = State.gamePlayers.findIndex(p => p.id === trickOrderStartId);
    const startIdx = trickOrderStartIdx >= 0 ? trickOrderStartIdx : firstPlayerIndex;
    const orderedOthers = [];
    for (let i = 0; i < n; i++) {
      const p = State.gamePlayers[(startIdx + i) % n];
      if (p.id !== State.playerId) orderedOthers.push(p);
    }
    const leftPlayers = [];
    const rightPlayers = [];
    orderedOthers.forEach((p, i) => {
      if (i % 2 === 0) leftPlayers.push(p);
      else rightPlayers.push(p);
    });

    const _DECK_ABBR = { classic: null, filigree: 'Fig', animated: 'Ani', retro: 'Ret', futuristic: 'Fut', animals: 'Zoo', nature: 'Nat', astronomy: 'Ast', architecture: 'Arc', mythology: 'Myt' };

    const renderSeat = (p) => {
      const isTurn = p.id === State.currentPlayerId && !State.showTrickResult;
      const isLeader = p.id === trickLeaderId && !State.showTrickResult;
      const isRoundStarter = p.id === firstPlayer?.id;
      const isDealer = State.gamePlayers.indexOf(p) === State.dealerIndex;
      const isWinning = !State.showTrickResult && currentWinningId === p.id;
      const isDisconnected = p.connected === false;
      const playedCard = State.showTrickResult
        ? (State.lastTrick || []).find(tc => tc.playerId === p.id)
        : State.currentTrick.find(tc => tc.playerId === p.id);
      const isWinner = State.showTrickResult && p.id === State.lastTrickWinner;
      const justPlayed = showPlayAnim && justPlayedId === p.id && playedCard;
      const pColor = State.getPlayerColor(p.id);
      const deckAbbr = p.deckStyle && p.deckStyle !== 'classic' ? (_DECK_ABBR[p.deckStyle] || null) : null;

      const seatClasses = [
        'seat',
        isTurn ? 'seat-active' : '',
        isWinner ? 'seat-winner-glow' : '',
        isLeader ? 'seat-leader' : '',
        isWinning ? 'seat-winning' : '',
        justPlayed ? 'seat-just-played' : '',
        isDisconnected ? 'seat-disconnected' : ''
      ].filter(Boolean).join(' ');

      return `<div class="${seatClasses}" data-player-id="${p.id}" data-leader-label="${I18n.t('starts')}" data-winning-label="${I18n.t('winning')}" style="--player-color:${pColor}">
        <div class="seat-header">
          <span class="player-color-dot" style="background:${pColor}"></span>
          ${isDealer ? '<span class="seat-dealer-badge" title="Dealer">D</span>' : ''}
          ${isRoundStarter ? `<span class="seat-starter-badge" title="${I18n.t('startsRound')}">1</span>` : ''}
          ${isDisconnected ? `<span class="seat-disconnected-badge" title="${I18n.t('disconnected')}">⚡</span>` : ''}
          <span class="seat-name">${p.name}</span>
          ${deckAbbr ? `<span class="seat-deck-badge deck-${p.deckStyle}" title="${p.deckStyle}">${deckAbbr}</span>` : ''}
          ${p.bid !== null && p.bid !== undefined
            ? `<span class="seat-bid-chip ${isWinning ? 'seat-bid-winning' : ''}">${p.tricksWon}/${p.bid}</span>`
            : ''}
        </div>
        <div class="seat-card ${justPlayed ? 'card-enter' : ''}">
          ${isDisconnected
            ? `<div class="seat-disconnected-card"><span>⚡</span><span class="seat-disconnected-label">${I18n.t('disconnected')}</span></div>`
            : (playedCard
              ? CardComponent.render(playedCard.card, { small: true, neutral: true })
              : (isTurn ? '<div class="seat-thinking-dots"><span></span><span></span><span></span></div>' : '<div class="seat-empty"><span class="seat-empty-icon">&#9654;</span></div>'))}
        </div>
        ${isTurn && !isDisconnected ? `<div class="seat-turn-indicator">${I18n.t('playing')}</div>` : ''}
      </div>`;
    };

    const leftHtml = leftPlayers.map(renderSeat).join('');
    const rightHtml = rightPlayers.map(renderSeat).join('');

    // --- Center: trump card (big) + my played card ---
    const myPlayedCard = State.showTrickResult
      ? (State.lastTrick || []).find(tc => tc.playerId === State.playerId)
      : State.currentTrick.find(tc => tc.playerId === State.playerId);
    const amWinner = State.showTrickResult && State.playerId === State.lastTrickWinner;
    const amWinning = !State.showTrickResult && currentWinningId === State.playerId;
    const myJustPlayed = showPlayAnim && justPlayedId === State.playerId && myPlayedCard;
    const iAmRoundStarter = State.playerId === firstPlayer?.id;

    const trumpCorner = State.trumpCard
      ? `<div class="tca-trump-corner">
          ${CardComponent.render(State.trumpCard, { neutral: true })}
          <span class="tca-trump-label">${I18n.t('trump')}</span>
        </div>`
      : '';

    const myCardContent = myPlayedCard
      ? CardComponent.render(myPlayedCard.card, { small: true, neutral: true })
      : `<div class="tca-my-empty"><span>${iAmRoundStarter ? `&#9733;` : ''}${I18n.t('you')}</span></div>`;

    const myCardCenter = `<div class="tca-my-slot ${amWinner ? 'seat-winner-glow' : ''} ${amWinning ? 'seat-winning' : ''} ${myJustPlayed ? 'card-enter' : ''} ${myPlayedCard ? 'has-card' : ''}">
        ${myCardContent}
        <span class="tca-my-name">${iAmRoundStarter ? `&#9733; ${I18n.t('you')}` : I18n.t('you')}</span>
      </div>`;

    const winnerText = State.showTrickResult
      ? `<div class="table-winner-banner">${State.lastTrickWinnerName || State.gamePlayers.find(p => p.id === State.lastTrickWinner)?.name || '?'} ${I18n.t('wonTrick')}</div>`
      : '';

    // --- Trick info bar: current turn + all players' bids ---
    // Players sorted in round play order starting from firstPlayer
    const playersInOrder = [];
    for (let i = 0; i < State.gamePlayers.length; i++) {
      playersInOrder.push(State.gamePlayers[(firstPlayerIndex + i) % State.gamePlayers.length]);
    }
    const trickInfoBar = (() => {
      const turnLabel = State.showTrickResult
        ? `<span class="tib-winner-label">${State.lastTrickWinnerName || '?'} ${I18n.t('wonTrick')}</span>`
        : (isMyTurn
          ? `<span class="tib-turn-me">${I18n.t('yourTurn')}</span>`
          : `<span class="tib-turn-other">${I18n.t('turnOf')} <strong>${currentPlayer?.name || '...'}</strong></span>`);
      const playerChips = playersInOrder.map(p => {
        const isActive = p.id === State.currentPlayerId && !State.showTrickResult;
        const isMe = p.id === State.playerId;
        const hasBid = p.bid !== null && p.bid !== undefined;
        const won = p.tricksWon || 0;
        const bid = p.bid ?? 0;
        const hitBid = hasBid && won === bid;
        const over = hasBid && won > bid;
        const pColor = State.getPlayerColor(p.id);
        return `<div class="tib-player ${isActive ? 'tib-active' : ''} ${isMe ? 'tib-me' : ''}">
          <span class="tib-dot" style="background:${pColor}"></span>
          <span class="tib-name">${p.name}</span>
          ${hasBid
            ? `<span class="tib-bid ${hitBid ? 'tib-bid-hit' : over ? 'tib-bid-over' : ''}">${won}/${bid}</span>`
            : '<span class="tib-bid tib-bid-pending">—</span>'}
        </div>`;
      }).join('');
      return `<div class="trick-info-bar ${isMyTurn && !State.showTrickResult ? 'tib-your-turn' : ''}">
        <div class="tib-turn">${turnLabel}</div>
        <div class="tib-divider"></div>
        <div class="tib-players">${playerChips}</div>
      </div>`;
    })();

    // --- Hand (sorted once on deal; user can reorder by drag) ---
    const handHtml = State.hand.map(card => {
      const isValid = State.validCardIds.includes(card.id);
      const isBeingPlayed = State._playingCardId === card.id;
      const cardEl = CardComponent.render(card, {
        clickable: isMyTurn && isValid && !isBeingPlayed,
        dimmed: isMyTurn && !isValid
      });
      // Only wrap when launching (animation) — otherwise card is a direct child for drag-drop
      return isBeingPlayed ? `<div class="card-play-launch">${cardEl}</div>` : cardEl;
    }).join('');

    const emoteBtn = typeof Emotes !== 'undefined' ? Emotes.renderButton() : '';
    const emotePanel = typeof Emotes !== 'undefined' ? Emotes.renderPanel() : '';

    // --- Won tricks mini-deck ---
    const tricksWonDeck = (me && me.bid !== null) ? (() => {
      const won = me.tricksWon || 0;
      const rot = won * 90;
      const cards = Array.from({ length: Math.min(won, 10) }, (_, i) =>
        `<div class="twc" style="--ti:${i}"></div>`
      ).join('');
      return `<div class="tricks-deck-wrap">
        <div class="tricks-deck" style="transform:rotate(${rot}deg)">${cards}</div>
        <span class="tricks-deck-label">${I18n.t('wonTricksLabel')}: ${won}/${me.bid}</span>
      </div>`;
    })() : '';

    // --- Reconnect banner (shown when just reconnected on your turn) ---
    const reconnectBanner = (State._justReconnected && isMyTurn)
      ? `<div class="reconnect-turn-banner">${I18n.t('reconnectedYourTurn')}</div>`
      : '';
    // Clear the flag after first render
    if (State._justReconnected) State._justReconnected = false;

    return `<div class="game-layout">
      <div class="game-main">
        ${reconnectBanner}
        ${topBar}
        <div class="game-table ${State.showTrickResult ? 'table-showing-result' : ''}">
          <div class="table-side table-side-left">${leftHtml}</div>
          <div class="table-center-area">
            ${trumpCorner}
            ${winnerText}
            ${myCardCenter}
          </div>
          <div class="table-side table-side-right">${rightHtml}</div>
        </div>
        ${trickInfoBar}
        <div class="hand-row">
          ${tricksWonDeck}
          <div class="hand ${isMyTurn && !State.showTrickResult ? 'hand-active' : ''}" id="player-hand">${handHtml}</div>
        </div>
        ${emoteBtn}
        ${emotePanel}
      </div>
      <div class="game-sidebar">
        ${MatchScoreboardComponent.renderSidebar()}
        ${typeof GameLog !== 'undefined' ? GameLog.render() : ''}
      </div>
    </div>`;
  },

  _getCurrentWinner() {
    const trick = State.currentTrick;
    if (!trick || trick.length === 0) return null;
    const trumpSuit = State.trumpSuit;

    const RANK_VALUES = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };

    let winnerId = trick[0].playerId;
    let winCard = trick[0].card;
    const ledSuit = trick[0].card.suit;

    for (let i = 1; i < trick.length; i++) {
      const c = trick[i].card;
      const curIsTrump = winCard.suit === trumpSuit;
      const newIsTrump = c.suit === trumpSuit;

      if (newIsTrump && !curIsTrump) {
        winnerId = trick[i].playerId;
        winCard = c;
      } else if (newIsTrump && curIsTrump) {
        if (RANK_VALUES[c.rank] > RANK_VALUES[winCard.rank]) {
          winnerId = trick[i].playerId;
          winCard = c;
        }
      } else if (!newIsTrump && !curIsTrump && c.suit === ledSuit) {
        if (RANK_VALUES[c.rank] > RANK_VALUES[winCard.rank]) {
          winnerId = trick[i].playerId;
          winCard = c;
        }
      }
    }
    return winnerId;
  },

  attach() {
    document.querySelectorAll('.card.clickable').forEach(el => {
      el.addEventListener('click', () => Socket.emitCard(el.dataset.cardId));
    });
    MatchScoreboardComponent.attachSidebarEvents();
    HandDragDrop.attach();
    if (typeof Emotes !== 'undefined') Emotes.attach();
    if (typeof GameLog !== 'undefined') GameLog.attach();
  }
};
