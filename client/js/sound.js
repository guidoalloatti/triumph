// Sound system for Triunfo — Web Audio API synthesized sounds + rotating background music
const Sound = (() => {
  let _ctx = null;
  let _enabled = true;
  let _musicEnabled = true;
  let _sfxVolume = 0.3;   // independent SFX volume
  let _musicVolume = 0.3; // independent music volume

  // Background music state
  let _musicGain = null;
  let _musicPlaying = false;
  let _musicScheduleTimer = null;
  let _currentTrack = 0;
  let _loopCount = 0;

  // Load preferences
  try {
    const saved = localStorage.getItem('triunfo_sound');
    if (saved) {
      const prefs = JSON.parse(saved);
      if (typeof prefs.enabled === 'boolean') _enabled = prefs.enabled;
      if (typeof prefs.musicEnabled === 'boolean') _musicEnabled = prefs.musicEnabled;
      // Legacy single-volume support
      if (typeof prefs.volume === 'number') {
        _sfxVolume = Math.max(0, Math.min(1, prefs.volume));
        _musicVolume = Math.max(0, Math.min(1, prefs.volume));
      }
      if (typeof prefs.sfxVolume === 'number') _sfxVolume = Math.max(0, Math.min(1, prefs.sfxVolume));
      if (typeof prefs.musicVolume === 'number') _musicVolume = Math.max(0, Math.min(1, prefs.musicVolume));
    }
  } catch (e) {}

  function _savePrefs() {
    try {
      localStorage.setItem('triunfo_sound', JSON.stringify({ enabled: _enabled, musicEnabled: _musicEnabled, sfxVolume: _sfxVolume, musicVolume: _musicVolume }));
    } catch (e) {}
  }

  function _getCtx() {
    if (!_ctx) {
      try { _ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    if (_ctx.state === 'suspended') _ctx.resume();
    return _ctx;
  }

  function _tone(ctx, freq, waveform, startTime, duration, peak, dest) {
    const osc = ctx.createOscillator();
    const attack = Math.min(0.02, duration * 0.1);
    const decay = duration - attack;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime((peak || 0.4) * _sfxVolume, startTime + attack);
    gain.gain.linearRampToValueAtTime(0, startTime + attack + decay);
    gain.connect(dest || ctx.destination);
    osc.type = waveform || 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.connect(gain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  function _toneGlide(ctx, freqStart, freqEnd, waveform, startTime, duration, peak, dest) {
    const osc = ctx.createOscillator();
    const attack = 0.01;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime((peak || 0.3) * _sfxVolume, startTime + attack);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    gain.connect(dest || ctx.destination);
    osc.type = waveform || 'sine';
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.linearRampToValueAtTime(freqEnd, startTime + duration);
    osc.connect(gain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  function _noise(ctx, startTime, duration, peak, filterFreq, filterType) {
    const bufferSize = Math.ceil(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime((peak || 0.15) * _sfxVolume, startTime + 0.003);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    gain.connect(ctx.destination);
    source.connect(filter);
    filter.connect(gain);
    source.start(startTime);
    source.stop(startTime + duration + 0.05);
  }

  // === SOUND EFFECTS ===

  function _cardPlay(ctx, t) {
    // Satisfying papery thwack — slight pitch variation each time
    const pitchVar = 0.88 + Math.random() * 0.25;
    _noise(ctx, t, 0.055, 0.28, 900 * pitchVar, 'bandpass');
    _tone(ctx, 2200 * pitchVar, 'sine', t, 0.022, 0.14);
    _tone(ctx, 700 * pitchVar, 'sine', t + 0.01, 0.035, 0.09);
  }

  function _trumpPlay(ctx, t) {
    // Glittery golden arpeggio — special sound for playing a trump
    const notes = [784, 988, 1175, 1568, 2093];
    notes.forEach((f, i) => {
      _tone(ctx, f, 'sine', t + i * 0.065, 0.22 - i * 0.02, 0.22 - i * 0.03);
    });
    // Bright shimmer
    _tone(ctx, 3136, 'sine', t + 0.18, 0.25, 0.07);
    _tone(ctx, 2637, 'sine', t + 0.22, 0.2, 0.06);
    // Low punch
    _tone(ctx, 196, 'sine', t, 0.06, 0.35);
  }

  function _trickWon(ctx, t) {
    // Triumphant ascending fanfare — C E G C
    const notes = [523, 659, 784, 1047];
    const durs  = [0.11, 0.10, 0.10, 0.35];
    const peaks = [0.30, 0.32, 0.34, 0.42];
    let cur = t;
    notes.forEach((f, i) => {
      _tone(ctx, f, 'triangle', cur, durs[i] + 0.1, peaks[i]);
      cur += durs[i];
    });
    // Harmony on final chord
    _tone(ctx, 1319, 'sine', cur - 0.35, 0.35, 0.14);
    _tone(ctx, 1568, 'sine', cur - 0.35, 0.35, 0.10);
    // Sparkle
    _tone(ctx, 2093, 'sine', t + 0.28, 0.28, 0.07);
    _tone(ctx, 130, 'sine', t, 0.08, 0.4);
  }

  function _trickLost(ctx, t) {
    // Subtle descending phrase
    _tone(ctx, 440, 'sine', t,       0.14, 0.20);
    _tone(ctx, 392, 'sine', t + 0.13, 0.14, 0.17);
    _tone(ctx, 330, 'sine', t + 0.26, 0.20, 0.14);
  }

  function _roundWon(ctx, t) {
    // Victorious 7-note fanfare in C major
    const notes = [523, 659, 784, 659, 784, 1047, 1319];
    const durs  = [0.09, 0.09, 0.09, 0.07, 0.07, 0.09, 0.40];
    const peaks = [0.28, 0.30, 0.32, 0.26, 0.30, 0.36, 0.48];
    let cur = t;
    notes.forEach((f, i) => {
      _tone(ctx, f, 'triangle', cur, durs[i] + 0.12, peaks[i]);
      cur += durs[i];
    });
    // Full chord at end
    _tone(ctx, 1047, 'sine', cur - 0.4, 0.45, 0.18);
    _tone(ctx, 1319, 'sine', cur - 0.4, 0.45, 0.14);
    _tone(ctx, 1568, 'sine', cur - 0.4, 0.45, 0.10);
    _tone(ctx, 2093, 'sine', cur - 0.4, 0.45, 0.07);
    // Bass
    _tone(ctx, 130, 'sine', t, 0.1, 0.5);
    _tone(ctx, 130, 'sine', cur - 0.4, 0.5, 0.45);
  }

  function _roundLost(ctx, t) {
    // Sad descending minor phrase — A G F E D C
    const notes = [440, 415, 370, 330, 294, 261];
    const step  = 0.14;
    notes.forEach((f, i) => {
      _tone(ctx, f, 'sine', t + i * step, step + 0.18, 0.22 - i * 0.02);
    });
    _tone(ctx, 110, 'triangle', t, 0.9, 0.14);
    _noise(ctx, t, 0.06, 0.07);
  }

  function _bidPlaced(ctx, t) {
    // Coin-like clink — bright short tap
    _tone(ctx, 1865, 'sine', t, 0.06, 0.32);
    _tone(ctx, 2349, 'sine', t + 0.012, 0.05, 0.20);
    _tone(ctx, 1480, 'sine', t + 0.025, 0.07, 0.12);
    _noise(ctx, t, 0.03, 0.12, 3000, 'highpass');
  }

  function _yourTurn(ctx, t) {
    // Three rising bell chimes — clear attention signal
    _tone(ctx, 784,  'sine', t,       0.12, 0.28);
    _tone(ctx, 1047, 'sine', t + 0.20, 0.12, 0.30);
    _tone(ctx, 1319, 'sine', t + 0.40, 0.18, 0.38);
    // Bright shimmer on last note
    _tone(ctx, 2637, 'sine', t + 0.40, 0.22, 0.07);
    _tone(ctx, 1760, 'sine', t + 0.40, 0.22, 0.10);
  }

  function _dealCards(ctx, t) {
    // Multiple soft card-flip sounds
    for (let i = 0; i < 5; i++) {
      const offset = i * 0.09;
      const pv = 0.85 + Math.random() * 0.3;
      _noise(ctx, t + offset, 0.045, 0.14, 800 * pv, 'bandpass');
      _tone(ctx, 1400 * pv, 'sine', t + offset, 0.018, 0.07);
    }
  }

  function _gameOver(ctx, t) {
    // Grand 8-note ascending finale
    const notes = [523, 587, 659, 784, 880, 1047, 1319, 1568];
    const step  = 0.075;
    notes.forEach((f, i) => _tone(ctx, f, 'triangle', t + i * step, 0.18, 0.22 + i * 0.025));
    // Final triumphant chord
    const chord = t + notes.length * step;
    _tone(ctx, 1047, 'sine', chord, 0.9, 0.24);
    _tone(ctx, 1319, 'sine', chord, 0.9, 0.19);
    _tone(ctx, 1568, 'sine', chord, 0.9, 0.16);
    _tone(ctx, 2093, 'sine', chord, 0.9, 0.11);
    _tone(ctx, 2637, 'sine', chord, 0.9, 0.07);
    // Bass swell
    _tone(ctx, 130, 'sine', t, 0.1, 0.5);
    _tone(ctx, 130, 'sine', chord, 1.0, 0.5);
    _tone(ctx, 65, 'sine', chord, 1.0, 0.35);
  }

  function _error(ctx, t) {
    _toneGlide(ctx, 220, 150, 'square', t, 0.13, 0.22);
    _tone(ctx, 110, 'square', t + 0.10, 0.10, 0.16);
    _noise(ctx, t, 0.07, 0.10, 300, 'lowpass');
  }

  function _playerJoined(ctx, t) {
    // Pleasant double ding — arrival sound
    _tone(ctx, 880,  'sine', t,       0.10, 0.28);
    _tone(ctx, 1175, 'sine', t + 0.14, 0.14, 0.32);
    _tone(ctx, 1480, 'sine', t + 0.25, 0.12, 0.24);
  }

  function _emote(ctx, t) {
    // Fun bouncy pop
    _toneGlide(ctx, 800, 1200, 'sine', t, 0.06, 0.24);
    _toneGlide(ctx, 1200, 600, 'sine', t + 0.06, 0.08, 0.18);
    _noise(ctx, t, 0.04, 0.10, 2000, 'highpass');
  }

  function _rivalTrumpWin(ctx, t) {
    // Ominous descending phrase — opponent won with trump
    _tone(ctx, 349.23, 'triangle', t,       0.12, 0.22); // F4
    _tone(ctx, 293.66, 'triangle', t + 0.13, 0.12, 0.20); // D4
    _tone(ctx, 246.94, 'sine',     t + 0.28, 0.18, 0.18); // B3
    _toneGlide(ctx, 220, 165, 'sine', t + 0.48, 0.30, 0.16); // A→E glide
    _tone(ctx, 110, 'triangle', t, 0.06, 0.28); // bass thud
    _noise(ctx, t + 0.48, 0.08, 0.07, 400, 'lowpass');
  }

  function _playerReconnected(ctx, t) {
    // Warm welcome-back chime — rising then falling
    _tone(ctx, 587.33, 'sine', t,       0.10, 0.22); // D5
    _tone(ctx, 783.99, 'sine', t + 0.12, 0.12, 0.26); // G5
    _tone(ctx, 1046.5, 'sine', t + 0.26, 0.14, 0.30); // C6 peak
    _tone(ctx, 783.99, 'sine', t + 0.42, 0.18, 0.22); // G5 resolve
    _tone(ctx, 2093,   'sine', t + 0.26, 0.18, 0.07); // shimmer
  }

  const _sounds = {
    cardPlay:     _cardPlay,
    trumpPlay:    _trumpPlay,
    trickWon:     _trickWon,
    trickLost:    _trickLost,
    roundWon:     _roundWon,
    roundLost:    _roundLost,
    bidPlaced:    _bidPlaced,
    yourTurn:     _yourTurn,
    dealCards:    _dealCards,
    gameOver:     _gameOver,
    error:            _error,
    playerJoined:     _playerJoined,
    emote:            _emote,
    rivalTrumpWin:    _rivalTrumpWin,
    playerReconnected: _playerReconnected,
  };

  // === BACKGROUND MUSIC — 3 ROTATING TRACKS ===

  // Track 0: "Sereno Andaluz" — Am/minor, dreamy atmospheric (10s)
  const _TRACK_0 = {
    chordDur: 2.5,
    chords: [
      { bass: 110,    pad: [220, 261.63, 329.63] },   // Am
      { bass: 87.31,  pad: [174.61, 220,  261.63] },  // F
      { bass: 130.81, pad: [261.63, 329.63, 392]  },  // C
      { bass: 82.41,  pad: [164.81, 196,  246.94] },  // Em
    ],
    bassWave: 'triangle',
    padPeak: 0.07,
    bassPeak: 0.18,
    melody: [
      // [offset, freq, dur, peak]
      [0.0,  659.25, 0.50, 0.12], // E5
      [0.6,  523.25, 0.40, 0.11], // C5
      [1.1,  587.33, 0.30, 0.10], // D5
      [1.5,  659.25, 0.70, 0.13], // E5
      [2.5,  783.99, 0.50, 0.13], // G5
      [3.2,  698.46, 0.40, 0.11], // F5
      [3.7,  659.25, 0.40, 0.11], // E5
      [4.2,  523.25, 0.65, 0.10], // C5
      [5.0,  493.88, 0.55, 0.12], // B4
      [5.7,  523.25, 0.45, 0.11], // C5
      [6.3,  587.33, 0.35, 0.10], // D5
      [6.8,  523.25, 0.65, 0.12], // C5
      [7.6,  440,    0.45, 0.10], // A4
      [8.2,  392,    0.40, 0.09], // G4
      [8.7,  440,    0.40, 0.10], // A4
      [9.3,  493.88, 0.45, 0.11], // B4
    ],
    melodyWave: 'triangle',
  };

  // Track 1: "Alegría" — C major, upbeat festive card-game energy (12s)
  const _TRACK_1 = {
    chordDur: 3.0,
    chords: [
      { bass: 65.41, pad: [261.63, 329.63, 392,    523.25] }, // C
      { bass: 49,    pad: [196,    246.94, 293.66,  392]   }, // G
      { bass: 55,    pad: [220,    261.63, 329.63,  440]   }, // Am
      { bass: 87.31, pad: [174.61, 220,   261.63,  349.23] }, // F
    ],
    bassWave: 'triangle',
    padPeak: 0.06,
    bassPeak: 0.20,
    melody: [
      [0.0,  523.25, 0.28, 0.14], // C5
      [0.35, 587.33, 0.22, 0.12], // D5
      [0.65, 659.25, 0.45, 0.15], // E5
      [1.2,  783.99, 0.38, 0.14], // G5
      [1.7,  880,    0.22, 0.13], // A5
      [2.05, 783.99, 0.22, 0.12], // G5
      [2.4,  659.25, 0.55, 0.14], // E5
      [3.1,  783.99, 0.28, 0.13], // G5
      [3.5,  880,    0.22, 0.13], // A5
      [3.85, 987.77, 0.30, 0.12], // B5
      [4.25, 880,    0.48, 0.14], // A5
      [4.85, 783.99, 0.32, 0.12], // G5
      [5.3,  659.25, 0.32, 0.12], // E5
      [5.75, 587.33, 0.38, 0.11], // D5
      [6.2,  523.25, 0.42, 0.13], // C5
      [6.75, 659.25, 0.38, 0.12], // E5
      [7.25, 587.33, 0.30, 0.11], // D5
      [7.65, 523.25, 0.28, 0.11], // C5
      [8.05, 493.88, 0.32, 0.12], // B4
      [8.5,  440,    0.38, 0.11], // A4
      [9.0,  523.25, 0.28, 0.12], // C5
      [9.4,  659.25, 0.48, 0.14], // E5
      [10.0, 783.99, 0.32, 0.13], // G5
      [10.5, 659.25, 0.28, 0.12], // E5
      [10.9, 587.33, 0.35, 0.11], // D5
      [11.4, 523.25, 0.55, 0.14], // C5
    ],
    melodyWave: 'triangle',
    // Rhythmic plucks — adds life
    plucks: [
      // [offset, freq, dur] — soft pizzicato feel
      [0.75, 261.63, 0.12],
      [1.5,  261.63, 0.10],
      [3.75, 196,    0.12],
      [4.5,  196,    0.10],
      [6.75, 220,    0.12],
      [7.5,  220,    0.10],
      [9.75, 174.61, 0.12],
      [10.5, 174.61, 0.10],
    ],
  };

  // Track 2: "Suspenso" — Dm/minor, tense and dramatic (10s)
  const _TRACK_2 = {
    chordDur: 2.5,
    chords: [
      { bass: 73.42, pad: [146.83, 174.61, 220]   }, // Dm
      { bass: 55,    pad: [110,    164.81, 220]    }, // A
      { bass: 58.27, pad: [116.54, 174.61, 233.08] }, // Bb
      { bass: 55,    pad: [110,    138.59, 164.81] }, // A (sus)
    ],
    bassWave: 'sawtooth',
    padPeak: 0.055,
    bassPeak: 0.22,
    melody: [
      [0.0,  293.66, 0.30, 0.13], // D4
      [0.38, 329.63, 0.20, 0.11], // E4
      [0.65, 293.66, 0.38, 0.12], // D4
      [1.1,  261.63, 0.28, 0.11], // C4
      [1.5,  246.94, 0.38, 0.12], // B3
      [2.0,  220,    0.50, 0.13], // A3
      [2.65, 246.94, 0.28, 0.11], // B3
      [3.05, 261.63, 0.35, 0.12], // C4
      [3.5,  329.63, 0.38, 0.13], // E4
      [4.0,  349.23, 0.28, 0.12], // F4
      [4.38, 329.63, 0.28, 0.11], // E4
      [4.75, 293.66, 0.38, 0.12], // D4
      [5.25, 261.63, 0.22, 0.10], // C4
      [5.6,  246.94, 0.22, 0.10], // B3
      [6.0,  220,    0.50, 0.13], // A3
      [6.65, 261.63, 0.28, 0.11], // C4
      [7.05, 293.66, 0.65, 0.14], // D4
      [7.85, 329.63, 0.30, 0.11], // E4
      [8.3,  349.23, 0.28, 0.10], // F4
      [8.7,  293.66, 0.28, 0.11], // D4
      [9.1,  261.63, 0.30, 0.11], // C4
      [9.55, 246.94, 0.40, 0.12], // B3
    ],
    melodyWave: 'sine',
    // Staccato bass pulses for tension
    pulses: [
      [0.62, 73.42], [1.25, 73.42], [1.88, 73.42],
      [3.12, 55],    [3.75, 55],    [4.38, 55],
      [6.25, 58.27], [6.88, 58.27],
      [8.12, 55],    [8.75, 55],    [9.38, 55],
    ],
  };

  const _TRACKS = [_TRACK_0, _TRACK_1, _TRACK_2];

  function _scheduleTrack(ctx, trackIndex, startTime) {
    if (!_musicPlaying || !_musicGain) return;
    const track = _TRACKS[trackIndex];
    const loopDur = track.chords.length * track.chordDur;

    // Schedule chord pads
    track.chords.forEach((chord, i) => {
      const t = startTime + i * track.chordDur;

      // Bass
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = track.bassWave || 'triangle';
      bassOsc.frequency.value = chord.bass;
      bassGain.gain.setValueAtTime(0, t);
      bassGain.gain.linearRampToValueAtTime(track.bassPeak, t + 0.4);
      bassGain.gain.linearRampToValueAtTime(track.bassPeak * 0.55, t + track.chordDur - 0.3);
      bassGain.gain.linearRampToValueAtTime(0, t + track.chordDur);
      bassOsc.connect(bassGain);
      bassGain.connect(_musicGain);
      bassOsc.start(t);
      bassOsc.stop(t + track.chordDur + 0.1);

      // Pad voices
      chord.pad.forEach(freq => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(track.padPeak, t + 0.7);
        gain.gain.linearRampToValueAtTime(track.padPeak * 0.55, t + track.chordDur - 0.4);
        gain.gain.linearRampToValueAtTime(0, t + track.chordDur);
        osc.connect(gain);
        gain.connect(_musicGain);
        osc.start(t);
        osc.stop(t + track.chordDur + 0.1);
      });
    });

    // Schedule melody
    if (track.melody) {
      track.melody.forEach(([offset, freq, dur, peak]) => {
        const t = startTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.melodyWave || 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(peak, t + 0.05);
        gain.gain.linearRampToValueAtTime(peak * 0.5, t + dur - 0.05);
        gain.gain.linearRampToValueAtTime(0, t + dur);
        osc.connect(gain);
        gain.connect(_musicGain);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      });
    }

    // Schedule rhythmic plucks (track 1)
    if (track.plucks) {
      track.plucks.forEach(([offset, freq, dur]) => {
        const t = startTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.09, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(_musicGain);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    }

    // Schedule staccato pulses (track 2)
    if (track.pulses) {
      track.pulses.forEach(([offset, freq]) => {
        const t = startTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
        gain.gain.linearRampToValueAtTime(0, t + 0.12);
        osc.connect(gain);
        gain.connect(_musicGain);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }

    // Reschedule next loop — possibly switch track
    const rescheduleIn = (loopDur - 0.6) * 1000;
    _musicScheduleTimer = setTimeout(() => {
      _loopCount++;
      // After 2+ loops, 50% chance to switch to a different track
      let nextTrack = trackIndex;
      if (_loopCount >= 2 && Math.random() < 0.5) {
        const options = [0, 1, 2].filter(i => i !== trackIndex);
        nextTrack = options[Math.floor(Math.random() * options.length)];
        _loopCount = 0;
      }
      _currentTrack = nextTrack;
      _scheduleTrack(ctx, nextTrack, startTime + loopDur);
    }, rescheduleIn);
  }

  function startMusic() {
    if (!_musicEnabled || _musicPlaying) return;
    const ctx = _getCtx();
    if (!ctx) return;
    _musicPlaying = true;
    _loopCount = 0;

    if (!_musicGain) {
      _musicGain = ctx.createGain();
      _musicGain.gain.value = _musicVolume * 0.32;
      _musicGain.connect(ctx.destination);
    } else {
      _musicGain.gain.value = _musicVolume * 0.32;
    }
    _scheduleTrack(ctx, _currentTrack, ctx.currentTime + 0.2);
  }

  function stopMusic() {
    _musicPlaying = false;
    if (_musicScheduleTimer) { clearTimeout(_musicScheduleTimer); _musicScheduleTimer = null; }
    if (_musicGain) {
      const ctx = _getCtx();
      if (ctx) {
        _musicGain.gain.cancelScheduledValues(ctx.currentTime);
        _musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
      }
    }
  }

  function toggleMusic() {
    _musicEnabled = !_musicEnabled;
    _savePrefs();
    if (_musicEnabled) startMusic();
    else stopMusic();
    return _musicEnabled;
  }

  function isMusicEnabled() { return _musicEnabled; }

  // === PUBLIC API ===

  function play(name) {
    if (!_enabled) return;
    const ctx = _getCtx();
    if (!ctx) return;
    const fn = _sounds[name];
    if (!fn) return;
    try { fn(ctx, ctx.currentTime); } catch (e) {}
  }

  function toggle() {
    _enabled = !_enabled;
    _savePrefs();
    return _enabled;
  }

  function setSfxVolume(v) {
    _sfxVolume = Math.max(0, Math.min(1, v));
    _savePrefs();
  }

  function setMusicVolume(v) {
    _musicVolume = Math.max(0, Math.min(1, v));
    if (_musicGain) _musicGain.gain.value = _musicVolume * 0.32;
    _savePrefs();
  }

  // Legacy single-volume setter (sets both)
  function setVolume(v) {
    setSfxVolume(v);
    setMusicVolume(v);
  }

  function isEnabled() { return _enabled; }
  function getSfxVolume() { return _sfxVolume; }
  function getMusicVolume() { return _musicVolume; }
  function getVolume() { return _sfxVolume; } // legacy compat

  return { play, toggle, setVolume, setSfxVolume, setMusicVolume, isEnabled, getSfxVolume, getMusicVolume, getVolume, startMusic, stopMusic, toggleMusic, isMusicEnabled };
})();
