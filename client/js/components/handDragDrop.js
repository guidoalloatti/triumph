const HandDragDrop = (() => {
  let _draggedEl = null;
  let _placeholder = null;
  let _startX = 0;
  let _startY = 0;
  let _offsetX = 0;
  let _offsetY = 0;
  let _isDragging = false;
  let _handEl = null;

  function attach() {
    _handEl = document.getElementById('player-hand');
    if (!_handEl) return;

    const cards = _handEl.querySelectorAll('.card');
    cards.forEach((card) => {
      card.style.cursor = 'grab';
      card.addEventListener('mousedown', (e) => _onStart(e, card));
      card.addEventListener('touchstart', (e) => _onStart(e, card), { passive: false });
    });
  }

  function _onStart(e, card) {
    e.preventDefault();
    const pt = e.touches ? e.touches[0] : e;
    _startX = pt.clientX;
    _startY = pt.clientY;

    // Reset hover transform immediately so measurements are accurate
    card.classList.add('hand-drag-prep');

    const rect = card.getBoundingClientRect();
    _offsetX = pt.clientX - rect.left;
    _offsetY = pt.clientY - rect.top;

    _draggedEl = card;
    _isDragging = false;

    document.addEventListener('mousemove', _onMove);
    document.addEventListener('mouseup', _onEnd);
    document.addEventListener('touchmove', _onMove, { passive: false });
    document.addEventListener('touchend', _onEnd);
  }

  function _onMove(e) {
    e.preventDefault();
    const pt = e.touches ? e.touches[0] : e;
    const dx = pt.clientX - _startX;
    const dy = pt.clientY - _startY;

    // Require minimum movement to start drag
    if (!_isDragging) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      _isDragging = true;
      _startDrag(pt);
    }

    // Move the dragged card
    _draggedEl.style.left = (pt.clientX - _offsetX) + 'px';
    _draggedEl.style.top = (pt.clientY - _offsetY) + 'px';

    // Find insertion point
    _updatePlaceholder(pt.clientX);
  }

  function _startDrag(pt) {
    // Use layout size (offsetWidth/Height) — unaffected by CSS transforms
    const w = _draggedEl.offsetWidth;
    const h = _draggedEl.offsetHeight;
    // hand-drag-prep is already set, so getBoundingClientRect gives natural position
    const rect = _draggedEl.getBoundingClientRect();

    // Create placeholder with natural card size
    _placeholder = document.createElement('div');
    _placeholder.className = 'hand-drop-placeholder';
    _placeholder.style.width = w + 'px';
    _placeholder.style.height = h + 'px';
    _handEl.insertBefore(_placeholder, _draggedEl);

    // Make card floating
    _draggedEl.classList.add('hand-dragging');
    _draggedEl.classList.remove('hand-drag-prep');
    _draggedEl.style.width = w + 'px';
    _draggedEl.style.height = h + 'px';
    _draggedEl.style.left = rect.left + 'px';
    _draggedEl.style.top = rect.top + 'px';
    document.body.appendChild(_draggedEl);
  }

  function _updatePlaceholder(clientX) {
    if (!_placeholder || !_handEl) return;

    const cards = Array.from(_handEl.querySelectorAll('.card:not(.hand-dragging)'));
    let insertBefore = null;

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const midX = rect.left + rect.width / 2;
      if (clientX < midX) {
        insertBefore = card;
        break;
      }
    }

    // Move placeholder
    if (insertBefore) {
      _handEl.insertBefore(_placeholder, insertBefore);
    } else {
      // After last card but before any non-card elements
      const lastCard = cards[cards.length - 1];
      if (lastCard && lastCard.nextSibling) {
        _handEl.insertBefore(_placeholder, lastCard.nextSibling);
      } else {
        _handEl.appendChild(_placeholder);
      }
    }
  }

  function _onEnd(e) {
    document.removeEventListener('mousemove', _onMove);
    document.removeEventListener('mouseup', _onEnd);
    document.removeEventListener('touchmove', _onMove);
    document.removeEventListener('touchend', _onEnd);

    if (!_isDragging) {
      // It was a click, not a drag — trigger card click if clickable
      if (_draggedEl && _draggedEl.classList.contains('clickable')) {
        const cardId = _draggedEl.dataset.cardId;
        if (cardId) Socket.emitCard(cardId);
      }
      _cleanup();
      return;
    }

    // Put card back into hand at placeholder position
    if (_placeholder && _draggedEl) {
      _draggedEl.classList.remove('hand-dragging');
      _draggedEl.style.cssText = '';
      _draggedEl.style.cursor = 'grab';
      _handEl.insertBefore(_draggedEl, _placeholder);

      // Rebuild State.hand from DOM order
      const domCards = Array.from(_handEl.querySelectorAll('.card'));
      const newHand = domCards.map(el => State.hand.find(c => c.id === el.dataset.cardId)).filter(Boolean);
      if (newHand.length === State.hand.length) {
        State.hand = newHand;
      }
    }

    _cleanup();

    // Re-render to sync state
    App.render();
  }

  function _cleanup() {
    if (_placeholder && _placeholder.parentNode) {
      _placeholder.parentNode.removeChild(_placeholder);
    }
    if (_draggedEl) {
      _draggedEl.classList.remove('hand-dragging', 'hand-drag-prep');
      _draggedEl.style.cssText = '';
    }
    _draggedEl = null;
    _placeholder = null;
    _isDragging = false;
  }

  return { attach };
})();
