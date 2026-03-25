const I18n = (() => {
  let _lang = localStorage.getItem('triumphLang') || 'es';

  const translations = {
    es: {
      // General
      gameTitle: 'Triunfo',
      gameSubtitle: 'Juego de cartas multijugador',

      // Header
      dark: 'Oscuro',
      light: 'Claro',

      // Lobby
      yourName: 'Tu nombre',
      multiplayer: 'Multijugador',
      vsBots: 'vs Bots',
      createRoom: 'Crear Sala',
      joinRoom: 'Unirse',
      roomCodePlaceholder: 'Codigo de sala',
      or: 'o',
      botCount: 'Cantidad de bots:',
      difficulty: 'Dificultad:',
      easy: 'Facil',
      normal: 'Normal',
      hard: 'Dificil',
      play: 'Jugar',
      deckStyle: 'Baraja',
      deckClassic: 'Clasica',
      deckFiligree: 'Filigrana',
      deckAnimated: 'Animada',
      deckRetro: 'Retro',
      deckFuturistic: 'Futurista',
      deckAnimals: 'Animales',
      deckNature: 'Naturaleza',
      deckAstronomy: 'Astronomía',
      deckArchitecture: 'Arquitectura',
      deckMythology: 'Mitología',
      enterName: 'Ingresa tu nombre',
      enterRoomCode: 'Ingresa el codigo de sala',

      // Waiting Room
      waitingRoom: 'Sala de Espera',
      code: 'Codigo:',
      copy: 'Copiar',
      codeCopied: 'Codigo copiado',
      players: 'Jugadores',
      startGame: 'Iniciar Partida',
      waitingForHost: 'Esperando que el host inicie la partida...',

      // Game common
      cards: 'cartas',
      trump: 'Triunfo',
      trumpCard: 'Carta de Triunfo',
      bids: 'Pedidas',
      overbid: 'sobre-pedido',
      underbid: 'sobran',
      exact: 'justo',
      round: 'R',
      total: 'Total',
      deals: 'Reparte',
      starts: 'Empieza',
      you: 'tu',
      thinking: 'pensando...',

      // Bidding
      bidQuestion: 'Cuantos triunfos piensas ganar?',
      totalCards: 'Totales',
      bidCards: 'Pedidas',
      available: 'Disponibles',
      waitingFor: 'Esperando a',
      suggestion: 'Sugerencia:',
      handAnalysis: 'Analisis de tu mano',
      trumps: 'triunfos',
      highCards: 'cartas altas',
      tipAggressive: 'Mano fuerte en triunfo, podes ser agresivo.',
      tipWeak: 'Mano debil, se conservador.',
      tipHighCards: 'Buenas cartas altas, pero cuidado sin triunfos.',
      tipBalanced: 'Mano equilibrada.',
      tipDominant: 'Mano dominante, pedi alto con confianza.',
      tipVoids: '',
      tipLatePosition: 'Ultima posicion: ya sabes cuantas pidieron.',
      tipOverbid: 'Ojo: ya hay sobre-pedido, se conservador.',
      tipUnderbid: 'Sobran bazas, oportunidad de pedir mas.',
      tipManyPlayersNoTrump: 'Con muchos jugadores y sin triunfos, las altas son riesgosas.',
      cardsSingular: 'carta',
      cardsPlural: 'cartas',
      highSingular: 'alta',
      highPlural: 'altas',
      noSuit: 'Sin',
      canTrump: 'podes cortar con triunfo',
      trumpSuit: 'triunfo',
      recWinners: 'Ganadoras seguras',
      recProbable: 'Probables',
      recLongSuit: 'Palo largo',
      recShortSuit: 'Palo corto',
      recPosition: 'Posicion',
      recEarly: 'temprana',
      recMiddle: 'media',
      recLate: 'ultima',
      recStrength: 'Fuerza',
      recStrong: 'fuerte',
      recMedium: 'media',
      recWeakLabel: 'debil',

      // Playing
      youBid: 'Pediste',
      won: 'Ganadas',
      remaining: 'Faltan',
      ok: 'OK',
      startsRound: 'Empieza la ronda',
      playing: 'Jugando...',
      wonTrick: 'gano la mano',
      yourTurn: 'Tu turno — Elige una carta',
      turnOf: 'Turno de',
      winning: 'Ganando',

      // Scoreboard
      gameOver: 'Fin de la Partida',
      winsWithPoints: 'gana con {score} puntos!',
      player: 'Jugador',
      points: 'Puntos',
      newGame: 'Nueva Partida',
      waitingForHostShort: 'Esperando al host...',

      // Round overlay
      wonRoundMessages: [
        'Crack total!',
        'Maquina!',
        'Genio!',
        'Imparable!',
        'Sos un maestro!',
        'Nailed it!',
        'De otro planeta!',
        'Fenomeno!',
      ],
      lostRoundMessages: [
        'Auch...',
        'La proxima va!',
        'No pasa nada',
        'Se viene la revancha',
        'Mala suerte!',
        'A seguir!',
      ],
      pts: 'pts',

      // Scoreboard sidebar
      scoreboard: 'Marcador',
      details: 'Detalles',
      hide: 'Ocultar',
      roundCol: 'Ronda',
      legendText: 'ganadas/pedidas | pts ronda',

      // Card / suits
      suitHearts: 'Corazones',
      suitDiamonds: 'Diamantes',
      suitClubs: 'Treboles',
      suitSpades: 'Picas',
      of: 'de',

      // Trick area
      waitingFirstCard: 'Esperando primera carta...',
      trickWinner: 'Gano:',

      // Player list
      bid: 'Pidio:',
      wonTricks: 'Ganadas:',

      // Connection
      reconnecting: 'Reconectando...',
      reconnectingAttempt: 'Reconectando... (intento {n})',
      connectionLost: 'Conexion perdida. Reconectando...',
      reconnectFailed: 'No se pudo reconectar',
      retry: 'Reintentar',
      reconnected: 'Reconectado',
      playerDisconnected: 'Un jugador se desconecto',
      playerDisconnectedName: '{name} se desconecto',
      playerReconnected: '{name} se reconecto',
      disconnected: 'Desconectado',
      unknownPlayer: 'Jugador',
      leaveGameWarning: 'Hay una partida en curso. Si sales, se interrumpira para todos los jugadores.',

      // Positions
      pos1: '1ro',
      pos2: '2do',
      pos3: '3ro',
      posOrdinals: ['', '1ro', '2do', '3ro', '4to', '5to', '6to', '7mo', '8vo', '9no', '10mo'],
      posLast: 'Ultimo',
      posSecondLast: 'Penultimo',
      yourPosition: 'Posicion',

      // Help
      help: 'Ayuda',
      helpTitle: 'Como jugar Triunfo',
      helpClose: 'Cerrar',
      helpOverview: 'Resumen',
      helpOverviewText: 'Triunfo es un juego de bazas para 2-10 jugadores. Se juegan 20 rondas con cantidades variables de cartas. El objetivo es predecir exactamente cuantas bazas vas a ganar.',
      helpRounds: 'Rondas',
      helpRoundsText: 'Se juegan 20 rondas: 1, 2, 3... 10, 10, 9, 8... 1 cartas. El repartidor rota cada ronda.',
      helpBidding: 'Pedido',
      helpBiddingText: 'Al inicio de cada ronda, cada jugador dice cuantas bazas piensa ganar. El pedido va en orden desde el jugador a la izquierda del repartidor.',
      helpPlaying: 'Juego',
      helpPlayingText: 'El primer jugador pone una carta. Los demas deben seguir el palo y si pueden, jugar una carta mas alta. Si no tienen el palo, pueden jugar cualquier carta (incluido triunfo). La carta mas alta del palo inicial gana, a menos que se juegue un triunfo.',
      helpTrump: 'Triunfo',
      helpTrumpText: 'Al repartir, se voltea una carta que define el palo de triunfo. Las cartas de triunfo ganan sobre cualquier otro palo.',
      helpScoring: 'Puntuacion',
      helpScoringText: 'Si acertas tu pedido: 10 + 5 x bazas ganadas. Si no acertas: -5 x diferencia entre pedido y ganadas.',
      helpMustBeat: 'Obligacion de superar',
      helpMustBeatText: 'Si podes seguir el palo, debes hacerlo. Ademas, si tenes cartas que superan la mas alta jugada de ese palo, debes jugar una de ellas.',
      helpCurrentGame: 'Partida actual',
      helpNoGame: 'No hay partida en curso.',
      helpPlayersInGame: 'Jugadores',
      helpCurrentRound: 'Ronda actual',
      helpDealer: 'Reparte',
      helpPhase: 'Fase',
      helpPhaseBidding: 'Pidiendo',
      helpPhasePlaying: 'Jugando',
      helpPhaseLobby: 'Lobby',
      helpPhaseWaiting: 'Esperando',
      helpPhaseScoreboard: 'Resultados',

      // Emotes
      emoteWellPlayed: 'Bien jugado',
      emoteWow: 'Wow',
      emoteHaha: 'Jaja',
      emoteUgh: 'Uff',
      emoteLetsGo: 'Vamos!',
      emoteRip: 'RIP',
      emoteHmm: 'Hmm',
      emoteHi: 'Hola',

      // Leave room
      leaveRoom: 'Abandonar Sala',

      // Continue round
      continueRound: 'Continuar',

      // Error codes
      error_NAME_REQUIRED: 'Ingresa tu nombre',
      error_ROOM_CODE_REQUIRED: 'Ingresa el codigo de sala',
      error_NOT_IN_ROOM: 'No estas en una sala',
      error_HOST_ONLY: 'Solo el host puede hacer eso',
      error_NOT_ENOUGH_PLAYERS: 'Se necesitan al menos 2 jugadores',
      error_NO_GAME: 'No hay partida en curso',
      error_ROOM_NOT_FOUND: 'Sala no encontrada',
      error_GAME_ALREADY_STARTED: 'La partida ya comenzo',
      error_ROOM_FULL: 'Sala llena',
      error_NAME_TAKEN: 'Nombre ya en uso',

      // Stats
      statsTitle: 'Estadisticas',
      statsGamesPlayed: 'Partidas',
      statsGamesWon: 'Ganadas',
      statsWinRate: 'Victorias',
      statsBidAccuracy: 'Acierto',
      statsBestScore: 'Mejor puntaje',
      statsBestStreak: 'Mejor racha',
      statsTotalTricks: 'Bazas ganadas',
      statsReset: 'Reiniciar',
      statsResetConfirm: 'Reiniciar estadisticas?',

      // Sound
      soundOn: 'Sonido',
      soundOff: 'Silencio',
      musicToggle: 'Musica',

      // Keyboard hint
      keyboardHint: 'Presiona un numero para pedir',

      // Game log
      logNarration: 'Narración',
      logMinimize: '−',
      logExpand: '+',
      logRoundStart: 'Ronda {round}/20 · {cards} cartas · Triunfo: {suit} · Reparte: {dealer}',
      logBid: '{name} pide {bid}',
      logPlay: '{name} juega {card}',
      logTrickWon: '{name} gana la mano ({won}/{bid})',
      logRoundEnd: 'Fin ronda {round}: {scores}',
      logGameOver: 'Fin del partido! Ganador: {winner}',
      logMe: '★ ',
      wonTricksLabel: 'Manos',

      // Round phase
      roundPeak: 'Pico',
      roundDown: 'Baja',

      // Reconnect turn banner
      reconnectedYourTurn: '⚡ Reconectado — Es tu turno, elige una carta!',

      // Host transfer / quick join
      hostChanged: 'El host ahora es {name}',
      quickJoin: 'Unirse rápido',
      playerTimeout: '{name} no volvió — se jugaron sus cartas automáticamente',
    },

    en: {
      // General
      gameTitle: 'Triunfo',
      gameSubtitle: 'Multiplayer card game',

      // Header
      dark: 'Dark',
      light: 'Light',

      // Lobby
      yourName: 'Your name',
      multiplayer: 'Multiplayer',
      vsBots: 'vs Bots',
      createRoom: 'Create Room',
      joinRoom: 'Join',
      roomCodePlaceholder: 'Room code',
      or: 'or',
      botCount: 'Number of bots:',
      difficulty: 'Difficulty:',
      easy: 'Easy',
      normal: 'Normal',
      hard: 'Hard',
      play: 'Play',
      deckStyle: 'Deck',
      deckClassic: 'Classic',
      deckFiligree: 'Filigree',
      deckAnimated: 'Animated',
      deckRetro: 'Retro',
      deckFuturistic: 'Futuristic',
      deckAnimals: 'Animals',
      deckNature: 'Nature',
      deckAstronomy: 'Astronomy',
      deckArchitecture: 'Architecture',
      deckMythology: 'Mythology',
      enterName: 'Enter your name',
      enterRoomCode: 'Enter room code',

      // Waiting Room
      waitingRoom: 'Waiting Room',
      code: 'Code:',
      copy: 'Copy',
      codeCopied: 'Code copied',
      players: 'Players',
      startGame: 'Start Game',
      waitingForHost: 'Waiting for the host to start the game...',

      // Game common
      cards: 'cards',
      trump: 'Trump',
      trumpCard: 'Trump Card',
      bids: 'Bids',
      overbid: 'overbid',
      underbid: 'spare',
      exact: 'exact',
      round: 'R',
      total: 'Total',
      deals: 'Deals',
      starts: 'Starts',
      you: 'you',
      thinking: 'thinking...',

      // Bidding
      bidQuestion: 'How many tricks will you win?',
      totalCards: 'Total',
      bidCards: 'Bids',
      available: 'Available',
      waitingFor: 'Waiting for',
      suggestion: 'Suggestion:',
      handAnalysis: 'Hand analysis',
      trumps: 'trumps',
      highCards: 'high cards',
      tipAggressive: 'Strong trump hand, be aggressive.',
      tipWeak: 'Weak hand, play conservatively.',
      tipHighCards: 'Good high cards, but careful without trumps.',
      tipBalanced: 'Balanced hand.',
      tipDominant: 'Dominant hand, bid high with confidence.',
      tipVoids: 'You have voids to ruff, use them.',
      tipLatePosition: 'Last position: you know how many were bid.',
      tipOverbid: 'Watch out: overbid already, be conservative.',
      tipUnderbid: 'Tricks left over, chance to bid higher.',
      tipManyPlayersNoTrump: 'Many players + no trumps = high cards are risky.',
      cardsSingular: 'card',
      cardsPlural: 'cards',
      highSingular: 'high',
      highPlural: 'high',
      noSuit: 'No',
      canTrump: 'you can ruff with trump',
      trumpSuit: 'trump',
      recWinners: 'Sure winners',
      recProbable: 'Probable',
      recLongSuit: 'Long suit',
      recShortSuit: 'Short suit',
      recPosition: 'Position',
      recEarly: 'early',
      recMiddle: 'middle',
      recLate: 'last',
      recStrength: 'Strength',
      recStrong: 'strong',
      recMedium: 'medium',
      recWeakLabel: 'weak',

      // Playing
      youBid: 'Bid',
      won: 'Won',
      remaining: 'Need',
      ok: 'OK',
      startsRound: 'Starts the round',
      playing: 'Playing...',
      wonTrick: 'won the trick',
      yourTurn: 'Your turn — Pick a card',
      turnOf: 'Turn of',
      winning: 'Winning',

      // Scoreboard
      gameOver: 'Game Over',
      winsWithPoints: 'wins with {score} points!',
      player: 'Player',
      points: 'Points',
      newGame: 'New Game',
      waitingForHostShort: 'Waiting for host...',

      // Round overlay
      wonRoundMessages: [
        'Nailed it!',
        'Brilliant!',
        'On fire!',
        'Unstoppable!',
        'Big brain!',
        'Crushed it!',
        'Pro move!',
        'Legend!',
      ],
      lostRoundMessages: [
        'Ouch...',
        'Next time!',
        'No worries',
        'Comeback incoming',
        'Tough luck!',
        'Keep going!',
      ],
      pts: 'pts',

      // Scoreboard sidebar
      scoreboard: 'Scoreboard',
      details: 'Details',
      hide: 'Hide',
      roundCol: 'Round',
      legendText: 'won/bid | round pts',

      // Card / suits
      suitHearts: 'Hearts',
      suitDiamonds: 'Diamonds',
      suitClubs: 'Clubs',
      suitSpades: 'Spades',
      of: 'of',

      // Trick area
      waitingFirstCard: 'Waiting for first card...',
      trickWinner: 'Won:',

      // Player list
      bid: 'Bid:',
      wonTricks: 'Won:',

      // Connection
      reconnecting: 'Reconnecting...',
      reconnectingAttempt: 'Reconnecting... (attempt {n})',
      connectionLost: 'Connection lost. Reconnecting...',
      reconnectFailed: 'Could not reconnect',
      retry: 'Retry',
      reconnected: 'Reconnected',
      playerDisconnected: 'A player disconnected',
      playerDisconnectedName: '{name} disconnected',
      playerReconnected: '{name} reconnected',
      disconnected: 'Disconnected',
      unknownPlayer: 'Player',
      leaveGameWarning: 'A game is in progress. Leaving will break the game for all players.',

      // Positions
      pos1: '1st',
      pos2: '2nd',
      pos3: '3rd',
      posOrdinals: ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'],
      posLast: 'Last',
      posSecondLast: '2nd to last',
      yourPosition: 'Position',

      // Help
      help: 'Help',
      helpTitle: 'How to play Triunfo',
      helpClose: 'Close',
      helpOverview: 'Overview',
      helpOverviewText: 'Triunfo is a trick-taking card game for 2-10 players. 20 rounds are played with varying card counts. The goal is to predict exactly how many tricks you will win.',
      helpRounds: 'Rounds',
      helpRoundsText: '20 rounds are played: 1, 2, 3... 10, 10, 9, 8... 1 cards. The dealer rotates each round.',
      helpBidding: 'Bidding',
      helpBiddingText: 'At the start of each round, each player bids how many tricks they expect to win. Bidding goes in order from the player to the left of the dealer.',
      helpPlaying: 'Playing',
      helpPlayingText: 'The first player leads a card. Others must follow suit and play a higher card if possible. If you have no cards of that suit, you can play anything (including trump). The highest card of the led suit wins, unless a trump is played.',
      helpTrump: 'Trump',
      helpTrumpText: 'When dealing, a card is flipped to determine the trump suit. Trump cards beat any other suit.',
      helpScoring: 'Scoring',
      helpScoringText: 'If you match your bid: 10 + 5 x tricks won. If you miss: -5 x difference between bid and tricks won.',
      helpMustBeat: 'Must beat rule',
      helpMustBeatText: 'If you can follow suit, you must. Also, if you have cards that beat the highest card of that suit in the trick, you must play one of them.',
      helpCurrentGame: 'Current game',
      helpNoGame: 'No game in progress.',
      helpPlayersInGame: 'Players',
      helpCurrentRound: 'Current round',
      helpDealer: 'Dealer',
      helpPhase: 'Phase',
      helpPhaseBidding: 'Bidding',
      helpPhasePlaying: 'Playing',
      helpPhaseLobby: 'Lobby',
      helpPhaseWaiting: 'Waiting',
      helpPhaseScoreboard: 'Results',

      // Emotes
      emoteWellPlayed: 'Well played',
      emoteWow: 'Wow',
      emoteHaha: 'Haha',
      emoteUgh: 'Ugh',
      emoteLetsGo: "Let's go!",
      emoteRip: 'RIP',
      emoteHmm: 'Hmm',
      emoteHi: 'Hi',

      // Leave room
      leaveRoom: 'Leave Room',

      // Continue round
      continueRound: 'Continue',

      // Error codes
      error_NAME_REQUIRED: 'Enter your name',
      error_ROOM_CODE_REQUIRED: 'Enter room code',
      error_NOT_IN_ROOM: 'You are not in a room',
      error_HOST_ONLY: 'Only the host can do that',
      error_NOT_ENOUGH_PLAYERS: 'At least 2 players needed',
      error_NO_GAME: 'No game in progress',
      error_ROOM_NOT_FOUND: 'Room not found',
      error_GAME_ALREADY_STARTED: 'Game already started',
      error_ROOM_FULL: 'Room is full',
      error_NAME_TAKEN: 'Name already taken',

      // Stats
      statsTitle: 'Statistics',
      statsGamesPlayed: 'Games',
      statsGamesWon: 'Won',
      statsWinRate: 'Win Rate',
      statsBidAccuracy: 'Bid Accuracy',
      statsBestScore: 'Best Score',
      statsBestStreak: 'Best Streak',
      statsTotalTricks: 'Tricks Won',
      statsReset: 'Reset',
      statsResetConfirm: 'Reset statistics?',

      // Sound
      soundOn: 'Sound',
      soundOff: 'Muted',
      musicToggle: 'Music',

      // Keyboard hint
      keyboardHint: 'Press a number key to bid',

      // Game log
      logNarration: 'Narration',
      logMinimize: '−',
      logExpand: '+',
      logRoundStart: 'Round {round}/20 · {cards} cards · Trump: {suit} · Dealer: {dealer}',
      logBid: '{name} bids {bid}',
      logPlay: '{name} plays {card}',
      logTrickWon: '{name} wins the trick ({won}/{bid})',
      logRoundEnd: 'Round {round} end: {scores}',
      logGameOver: 'Game over! Winner: {winner}',
      logMe: '★ ',
      wonTricksLabel: 'Tricks',

      // Round phase
      roundPeak: 'Peak',
      roundDown: 'Down',

      // Reconnect turn banner
      reconnectedYourTurn: '⚡ Reconnected — It\'s your turn, pick a card!',

      // Host transfer / quick join
      hostChanged: 'Host is now {name}',
      quickJoin: 'Quick Join',
      playerTimeout: '{name} did not return — their cards were played automatically',
    }
  };

  function t(key, params) {
    let str = (translations[_lang] && translations[_lang][key]) || translations.es[key] || key;
    // If it's an array, pick a random element
    if (Array.isArray(str)) {
      str = str[Math.floor(Math.random() * str.length)];
    }
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        str = str.replace(`{${k}}`, v);
      });
    }
    return str;
  }

  function lang() { return _lang; }

  function setLang(l) {
    _lang = l;
    localStorage.setItem('triumphLang', l);
    // Update suit names for current language
    _updateSuitNames();
    if (typeof App !== 'undefined' && App.render) App.render();
  }

  function _updateSuitNames() {
    SUIT_NAMES.hearts = t('suitHearts');
    SUIT_NAMES.diamonds = t('suitDiamonds');
    SUIT_NAMES.clubs = t('suitClubs');
    SUIT_NAMES.spades = t('suitSpades');
  }

  // Initialize suit names on load
  function init() {
    _updateSuitNames();
  }

  return { t, lang, setLang, init };
})();
