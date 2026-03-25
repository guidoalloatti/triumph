const Emotes = (() => {
  const EMOTES = [
    { id: 'well_played', emoji: '👏', textKey: 'emoteWellPlayed' },
    { id: 'wow', emoji: '😱', textKey: 'emoteWow' },
    { id: 'haha', emoji: '😂', textKey: 'emoteHaha' },
    { id: 'ugh', emoji: '😤', textKey: 'emoteUgh' },
    { id: 'lets_go', emoji: '🎉', textKey: 'emoteLetsGo' },
    { id: 'rip', emoji: '💀', textKey: 'emoteRip' },
    { id: 'hmm', emoji: '🤔', textKey: 'emoteHmm' },
    { id: 'hi', emoji: '👋', textKey: 'emoteHi' },
  ];

  let _panelOpen = false;

  function renderButton() {
    return `<button class="emote-trigger" id="emote-trigger" title="Emotes">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    </button>`;
  }

  function renderPanel() {
    const emoteButtons = EMOTES.map(e =>
      `<button class="emote-btn" data-emote-id="${e.id}">
        <span class="emote-btn-emoji">${e.emoji}</span>
        <span class="emote-btn-text">${I18n.t(e.textKey)}</span>
      </button>`
    ).join('');

    return `<div class="emote-panel ${_panelOpen ? 'emote-panel-open' : ''}" id="emote-panel">
      <div class="emote-grid">${emoteButtons}</div>
    </div>`;
  }

  function renderFloating(emoteData) {
    return `<div class="emote-floating">
      <span class="emote-floating-emoji">${emoteData.emoji}</span>
      <span class="emote-floating-text">${emoteData.text}</span>
    </div>`;
  }

  function attach() {
    const trigger = document.getElementById('emote-trigger');
    const panel = document.getElementById('emote-panel');
    if (!trigger || !panel) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      _panelOpen = !_panelOpen;
      panel.classList.toggle('emote-panel-open', _panelOpen);
    });

    panel.querySelectorAll('.emote-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const emoteId = btn.dataset.emoteId;
        Socket.emit('emote', { emoteId });
        // Show own emote locally
        showEmote(State.playerId, emoteId);
        if (typeof Sound !== 'undefined') Sound.play('emote');
        _panelOpen = false;
        panel.classList.remove('emote-panel-open');
      });
    });

    // Close panel when clicking outside
    document.addEventListener('click', _handleOutsideClick);
  }

  function _handleOutsideClick(e) {
    const panel = document.getElementById('emote-panel');
    const trigger = document.getElementById('emote-trigger');
    if (!panel || !trigger) {
      document.removeEventListener('click', _handleOutsideClick);
      return;
    }
    if (!panel.contains(e.target) && !trigger.contains(e.target)) {
      _panelOpen = false;
      panel.classList.remove('emote-panel-open');
    }
  }

  function showEmote(playerId, emoteId) {
    const emote = EMOTES.find(e => e.id === emoteId);
    if (!emote) return;

    const text = I18n.t(emote.textKey);

    // Find the player's seat element in the DOM
    const seatEl = _findPlayerSeat(playerId);

    const bubble = document.createElement('div');
    bubble.innerHTML = renderFloating({ emoji: emote.emoji, text });
    const floatingEl = bubble.firstElementChild;

    if (seatEl) {
      // Position relative to the player's seat
      seatEl.style.position = seatEl.style.position || 'relative';
      seatEl.appendChild(floatingEl);
    } else {
      // Fallback: show in the center of the game table
      const table = document.querySelector('.game-table') || document.body;
      floatingEl.style.position = 'fixed';
      floatingEl.style.top = '50%';
      floatingEl.style.left = '50%';
      floatingEl.style.transform = 'translate(-50%, -50%) scale(0)';
      table.appendChild(floatingEl);
    }

    // Trigger animation on next frame
    requestAnimationFrame(() => {
      floatingEl.classList.add('emote-floating-show');
    });

    // Auto-remove after 2.5s
    setTimeout(() => {
      floatingEl.classList.add('emote-floating-hide');
      floatingEl.addEventListener('animationend', () => floatingEl.remove(), { once: true });
      // Safety fallback removal
      setTimeout(() => { if (floatingEl.parentNode) floatingEl.remove(); }, 500);
    }, 2500);
  }

  function _findPlayerSeat(playerId) {
    // Players are rendered as .seat elements. Match by finding the player's
    // name in seat headers. We use gamePlayers from State to map ID -> name,
    // then find the seat with that name text.
    const players = State.gamePlayers || [];
    const player = players.find(p => p.id === playerId);
    if (!player) return null;

    // If emote is from "me", look for the hand area / center area
    if (playerId === State.playerId) {
      return document.querySelector('.table-center-area') ||
             document.querySelector('#player-hand');
    }

    // Search seat elements by data-player-id attribute
    const seat = document.querySelector(`.seat[data-player-id="${playerId}"]`);
    if (seat) return seat;

    // Fallback: search by name
    const seats = document.querySelectorAll('.seat');
    for (const s of seats) {
      const nameEl = s.querySelector('.seat-name');
      if (nameEl && nameEl.textContent.trim() === player.name) {
        return s;
      }
    }

    return null;
  }

  return { renderButton, renderPanel, renderFloating, attach, showEmote, EMOTES };
})();
