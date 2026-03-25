// I18n keys needed: statsTitle, statsGamesPlayed, statsGamesWon, statsWinRate,
// statsBidAccuracy, statsBestScore, statsBestStreak, statsTotalTricks, statsReset, statsResetConfirm

const Stats = (() => {
  const STORAGE_KEY = 'triunfo_stats';
  let _stats = {};

  function _defaults() {
    return {
      gamesPlayed: 0,
      gamesWon: 0,
      roundsPlayed: 0,
      bidsCorrect: 0,
      bidsTotal: 0,
      bestScore: 0,
      totalScore: 0,
      currentStreak: 0,
      bestStreak: 0,
      tricksWon: 0
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const defaults = _defaults();
        _stats = Object.assign(defaults, parsed);
      } else {
        _stats = _defaults();
      }
    } catch (e) {
      console.warn('Stats: failed to load from localStorage, using defaults', e);
      _stats = _defaults();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_stats));
    } catch (e) {
      console.warn('Stats: failed to save to localStorage', e);
    }
  }

  function recordBid(bid, tricksWon) {
    _stats.roundsPlayed++;
    _stats.bidsTotal++;
    _stats.tricksWon += tricksWon;

    if (bid === tricksWon) {
      _stats.bidsCorrect++;
      _stats.currentStreak++;
      if (_stats.currentStreak > _stats.bestStreak) {
        _stats.bestStreak = _stats.currentStreak;
      }
    } else {
      _stats.currentStreak = 0;
    }

    save();
  }

  function recordGameEnd(finalScore, isWinner) {
    _stats.gamesPlayed++;
    _stats.totalScore += finalScore;

    if (isWinner) {
      _stats.gamesWon++;
    }

    if (finalScore > _stats.bestScore) {
      _stats.bestScore = finalScore;
    }

    save();
  }

  function getAll() {
    return Object.assign({}, _stats);
  }

  function getBidAccuracy() {
    if (_stats.bidsTotal === 0) return 0;
    return (_stats.bidsCorrect / _stats.bidsTotal) * 100;
  }

  function getWinRate() {
    if (_stats.gamesPlayed === 0) return 0;
    return (_stats.gamesWon / _stats.gamesPlayed) * 100;
  }

  function reset() {
    _stats = _defaults();
    save();
  }

  function renderPanel() {
    const t = (key) => (typeof I18n !== 'undefined' ? I18n.t(key) : key);

    const winRate = getWinRate().toFixed(0);
    const bidAcc = getBidAccuracy().toFixed(0);

    return `<div class="stats-panel">
      <div class="stats-panel-title">${t('statsTitle')}</div>
      <div class="stats-grid">
        <div class="stat-item">
          <div class="stat-value">${_stats.gamesWon}/${_stats.gamesPlayed}</div>
          <div class="stat-label">${t('statsGamesWon')}</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${winRate}%</div>
          <div class="stat-label">${t('statsWinRate')}</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${bidAcc}%</div>
          <div class="stat-label">${t('statsBidAccuracy')}</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${_stats.bestScore}</div>
          <div class="stat-label">${t('statsBestScore')}</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${_stats.bestStreak}</div>
          <div class="stat-label">${t('statsBestStreak')}</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${_stats.tricksWon}</div>
          <div class="stat-label">${t('statsTotalTricks')}</div>
        </div>
      </div>
      <button class="stats-reset-btn" id="btn-stats-reset">${t('statsReset')}</button>
    </div>`;
  }

  // Auto-load on init
  load();

  return { load, save, recordBid, recordGameEnd, getAll, getBidAccuracy, getWinRate, reset, renderPanel };
})();
