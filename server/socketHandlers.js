const { GAME_STATES, MIN_PLAYERS } = require('shared/constants');
const GameEngine = require('./GameEngine');
const BotGameManager = require('./BotGameManager');

const botGameManager = new BotGameManager();

// Disconnect timeouts: playerId → timer
const _disconnectTimers = new Map();
const DISCONNECT_TIMEOUT_MS = 3 * 60 * 1000; // 3 minutes

function _cancelDisconnectTimer(playerId) {
  const t = _disconnectTimers.get(playerId);
  if (t) { clearTimeout(t); _disconnectTimers.delete(playerId); }
}

// Auto-play a random valid card for a disconnected player
function _autoPlayCard(io, room, playerId) {
  const { GAME_STATES: GS } = require('shared/constants');
  if (!room.game) return;
  const state = room.game.state;
  if (state === GS.BIDDING) {
    // Auto bid 0
    const result = room.game.placeBid(playerId, 0);
    if (!result.error) {
      for (const p of room.players) {
        if (p.connected && !p.isBot) {
          io.to(p.id).emit('bid-update', room.game.getPlayerView(p.id));
        }
      }
    }
  } else if (state === GS.PLAYING) {
    const validIds = room.game.getValidCardsForPlayer(playerId);
    if (validIds.length > 0) {
      const cardId = validIds[Math.floor(Math.random() * validIds.length)];
      const result = room.game.playCard(playerId, cardId);
      if (!result.error) {
        _broadcastPlayResult(io, room, result);
      }
    }
  }
}

function _broadcastPlayResult(io, room, result) {
  const { GAME_STATES: GS } = require('shared/constants');
  if (result.trickComplete && result.roundEnd) {
    for (const p of room.players) {
      if (p.connected && !p.isBot) {
        const view = room.game.getPlayerView(p.id);
        io.to(p.id).emit('trick-won', { winnerId: result.winnerId, trick: result.trick, view });
      }
    }
    setTimeout(() => {
      if (result.isGameOver) {
        const gameOverData = room.game.getGameOverData();
        io.to(room.code).emit('game-over', gameOverData);
      } else {
        for (const p of room.players) {
          if (p.connected && !p.isBot) {
            const view = room.game.getPlayerView(p.id);
            io.to(p.id).emit('round-end', { roundScores: result.roundScores, roundIndex: result.roundIndex, view });
          }
        }
      }
    }, 2000);
  } else if (result.trickComplete) {
    for (const p of room.players) {
      if (p.connected && !p.isBot) {
        const view = room.game.getPlayerView(p.id);
        io.to(p.id).emit('trick-won', { winnerId: result.winnerId, trick: result.trick, view });
      }
    }
    setTimeout(() => {
      for (const p of room.players) {
        if (p.connected && !p.isBot) {
          const view = room.game.getPlayerView(p.id);
          io.to(p.id).emit('play-update', view);
        }
      }
    }, 2000);
  } else {
    for (const p of room.players) {
      if (p.connected && !p.isBot) {
        const view = room.game.getPlayerView(p.id);
        io.to(p.id).emit('play-update', view);
      }
    }
  }
}

function sendViewToAll(io, room) {
  for (const player of room.players) {
    if (!player.isBot) {
      const view = room.game.getPlayerView(player.id);
      io.to(player.id).emit('play-update', view);
    }
  }
}

function setupSocketHandlers(io, roomManager) {
  io.on('connection', (socket) => {
    console.log(`Connected: ${socket.id}`);

    // --- Bot game events ---
    socket.on('start-bot-game', ({ name, botCount, difficulty }) => {
      if (!name || name.trim().length === 0) {
        return socket.emit('error', { code: 'NAME_REQUIRED' });
      }
      const count = Math.max(1, Math.min(9, botCount || 3));
      const diff = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium';

      const { gameId, game, bots } = botGameManager.createGame(
        { id: socket.id, name: name.trim() },
        count,
        diff
      );

      const gameData = botGameManager.getGame(socket.id);
      botGameManager.startRound(gameData);

      const view = game.getPlayerView(socket.id);
      socket.emit('bot-game-started', { gameId });
      socket.emit('round-start', view);
    });

    socket.on('bot-place-bid', ({ bid }) => {
      const gameData = botGameManager.getGame(socket.id);
      if (!gameData) return socket.emit('error', { code: 'NO_GAME' });

      const result = botGameManager.processBid(gameData, bid);
      if (result.error) return socket.emit('error', { message: result.error });

      const view = gameData.engine.getPlayerView(socket.id);

      if (gameData.engine.state === GAME_STATES.PLAYING) {
        socket.emit('bid-update', view);
        // Small delay then send playing state
        setTimeout(() => {
          const playView = gameData.engine.getPlayerView(socket.id);
          socket.emit('play-update', playView);
        }, 500);
      } else if (gameData.engine.state === GAME_STATES.BIDDING) {
        socket.emit('bid-update', view);
      } else {
        socket.emit('bid-update', view);
      }
    });

    socket.on('bot-play-card', ({ cardId }) => {
      const gameData = botGameManager.getGame(socket.id);
      if (!gameData) return socket.emit('error', { code: 'NO_GAME' });

      const result = botGameManager.processCard(gameData, cardId);
      if (result.error) return socket.emit('error', { message: result.error });

      const { engine } = gameData;
      const lastAction = result.actions[result.actions.length - 1];

      if (engine.state === GAME_STATES.ROUND_SCORING) {
        const view = engine.getPlayerView(socket.id);
        const lastRound = engine.roundHistory[engine.roundHistory.length - 1];

        socket.emit('trick-won', {
          winnerId: lastAction?.result?.winnerId || null,
          trick: lastAction?.result?.trick || [],
          view
        });

        setTimeout(() => {
          if (engine.roundIndex >= 19) {
            const gameOverData = engine.getGameOverData();
            socket.emit('game-over', gameOverData);
          } else {
            const roundView = engine.getPlayerView(socket.id);
            socket.emit('round-end', {
              roundScores: lastRound,
              roundIndex: engine.roundIndex,
              view: roundView
            });
          }
        }, 2000);
      } else if (result.actions.some(a => a.result?.trickComplete)) {
        const trickAction = [...result.actions].reverse().find(a => a.result?.trickComplete);
        const view = engine.getPlayerView(socket.id);
        socket.emit('trick-won', {
          winnerId: trickAction.result.winnerId,
          trick: trickAction.result.trick,
          view
        });
        setTimeout(() => {
          const playView = engine.getPlayerView(socket.id);
          socket.emit('play-update', playView);
        }, 2000);
      } else {
        const view = engine.getPlayerView(socket.id);
        socket.emit('play-update', view);
      }
    });

    socket.on('bot-next-round', () => {
      const gameData = botGameManager.getGame(socket.id);
      if (!gameData) return socket.emit('error', { code: 'NO_GAME' });

      const result = botGameManager.nextRound(gameData);

      if (result.gameOver) {
        socket.emit('game-over', result);
      } else {
        const view = gameData.engine.getPlayerView(socket.id);
        socket.emit('round-start', view);
      }
    });

    socket.on('bot-new-game', () => {
      botGameManager.removeGame(socket.id);
      socket.emit('back-to-lobby', { players: [], hostId: null });
    });

    // --- Multiplayer events ---
    socket.on('create-room', ({ name }) => {
      if (!name || name.trim().length === 0) {
        return socket.emit('error', { code: 'NAME_REQUIRED' });
      }
      const room = roomManager.createRoom(name.trim(), socket.id);
      socket.join(room.code);
      socket.emit('room-created', {
        roomCode: room.code,
        players: room.players.map(p => ({ id: p.id, name: p.name })),
        hostId: room.hostId
      });
    });

    socket.on('join-room', ({ name, roomCode }) => {
      if (!name || name.trim().length === 0) {
        return socket.emit('error', { code: 'NAME_REQUIRED' });
      }
      if (!roomCode || roomCode.trim().length === 0) {
        return socket.emit('error', { code: 'ROOM_CODE_REQUIRED' });
      }

      const code = roomCode.trim().toUpperCase();
      const result = roomManager.joinRoom(code, name.trim(), socket.id);

      if (result.error) {
        return socket.emit('error', { message: result.error });
      }

      socket.join(code);

      if (result.reconnected) {
        const room = result.room;
        // Cancel disconnect timeout
        _cancelDisconnectTimer(result.player.id);
        if (room.game) {
          const oldId = result.player.id;
          room.game.updatePlayerId(oldId, socket.id);
          result.player.id = socket.id;
          // Fix room without valid host: if hostId is disconnected, give it to this reconnecting player
          const hostPlayer = room.players.find(p => p.id === room.hostId);
          if (!hostPlayer || hostPlayer.connected === false) {
            room.hostId = socket.id;
            io.to(code).emit('host-changed', {
              hostId: socket.id,
              hostName: result.player.name
            });
          }
          const view = room.game.getPlayerView(socket.id);
          socket.emit('game-state', view);
          socket.to(code).emit('player-reconnected', { playerId: socket.id, name: result.player.name });
          // Broadcast updated game state so others' UIs remove the disconnection indicator
          for (const p of room.players) {
            if (p.connected && p.id !== socket.id && !p.isBot) {
              const pView = room.game.getPlayerView(p.id);
              io.to(p.id).emit('game-state', pView);
            }
          }
        }
        return;
      }

      const room = result.room;
      socket.emit('room-joined', {
        roomCode: code,
        players: room.players.map(p => ({ id: p.id, name: p.name })),
        hostId: room.hostId
      });
      socket.to(code).emit('player-joined', {
        player: { id: result.player.id, name: result.player.name },
        players: room.players.map(p => ({ id: p.id, name: p.name }))
      });
    });

    socket.on('start-game', () => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room) return socket.emit('error', { code: 'NOT_IN_ROOM' });
      if (room.hostId !== socket.id) return socket.emit('error', { code: 'HOST_ONLY' });
      if (room.players.length < MIN_PLAYERS) {
        return socket.emit('error', { code: 'NOT_ENOUGH_PLAYERS' });
      }

      room.game = new GameEngine(room.players);
      room.game.startRound();

      for (const player of room.players) {
        const view = room.game.getPlayerView(player.id);
        io.to(player.id).emit('round-start', view);
      }
    });

    socket.on('place-bid', ({ bid }) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room || !room.game) return socket.emit('error', { code: 'NO_GAME' });

      const result = room.game.placeBid(socket.id, bid);
      if (result.error) return socket.emit('error', { message: result.error });

      for (const player of room.players) {
        const view = room.game.getPlayerView(player.id);
        io.to(player.id).emit('bid-update', view);
      }
    });

    socket.on('play-card', ({ cardId }) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room || !room.game) return socket.emit('error', { code: 'NO_GAME' });

      const result = room.game.playCard(socket.id, cardId);
      if (result.error) return socket.emit('error', { message: result.error });

      if (result.trickComplete && result.roundEnd) {
        for (const player of room.players) {
          const view = room.game.getPlayerView(player.id);
          io.to(player.id).emit('trick-won', {
            winnerId: result.winnerId,
            trick: result.trick,
            view
          });
        }

        setTimeout(() => {
          if (result.isGameOver) {
            const gameOverData = room.game.getGameOverData();
            io.to(room.code).emit('game-over', gameOverData);
          } else {
            for (const player of room.players) {
              const view = room.game.getPlayerView(player.id);
              io.to(player.id).emit('round-end', {
                roundScores: result.roundScores,
                roundIndex: result.roundIndex,
                view
              });
            }
          }
        }, 2000);
      } else if (result.trickComplete) {
        for (const player of room.players) {
          const view = room.game.getPlayerView(player.id);
          io.to(player.id).emit('trick-won', {
            winnerId: result.winnerId,
            trick: result.trick,
            view
          });
        }

        setTimeout(() => {
          for (const player of room.players) {
            const view = room.game.getPlayerView(player.id);
            io.to(player.id).emit('play-update', view);
          }
        }, 2000);
      } else {
        for (const player of room.players) {
          const view = room.game.getPlayerView(player.id);
          io.to(player.id).emit('play-update', view);
        }
      }
    });

    socket.on('next-round', () => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room || !room.game) return socket.emit('error', { code: 'NO_GAME' });
      if (room.hostId !== socket.id) return socket.emit('error', { code: 'HOST_ONLY' });

      const roundData = room.game.nextRound();

      if (roundData.gameOver) {
        io.to(room.code).emit('game-over', roundData);
      } else {
        for (const player of room.players) {
          const view = room.game.getPlayerView(player.id);
          io.to(player.id).emit('round-start', view);
        }
      }
    });

    socket.on('new-game', () => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room) return socket.emit('error', { code: 'NOT_IN_ROOM' });
      if (room.hostId !== socket.id) return socket.emit('error', { code: 'HOST_ONLY' });

      room.game = null;
      for (const player of room.players) {
        player.score = 0;
      }
      io.to(room.code).emit('back-to-lobby', {
        players: room.players.map(p => ({ id: p.id, name: p.name })),
        hostId: room.hostId
      });
    });

    // Leave room voluntarily (before game starts)
    socket.on('leave-room', () => {
      const result = roomManager.leaveRoom(socket.id);
      if (result && result.room) {
        socket.leave(result.room.code);
        io.to(result.room.code).emit('player-left', {
          playerId: socket.id,
          players: result.room.players.map(p => ({ id: p.id, name: p.name })),
          hostId: result.room.hostId
        });
      }
    });

    // Emote relay
    socket.on('emote', ({ emoteId }) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (room) {
        socket.to(room.code).emit('emote', { playerId: socket.id, emoteId });
      }
      // Also relay in bot games (show own emote)
      const botGame = botGameManager.getGame(socket.id);
      if (botGame) {
        // No-op for bots, but client handles own emote display
      }
    });

    socket.on('quick-join', ({ name }) => {
      if (!name || name.trim().length === 0) {
        return socket.emit('error', { code: 'NAME_REQUIRED' });
      }
      const code = roomManager.findAvailableRoom(name.trim());
      if (code) {
        socket.emit('quick-join-found', { roomCode: code });
      } else {
        const room = roomManager.createRoom(name.trim(), socket.id);
        socket.join(room.code);
        socket.emit('room-created', {
          roomCode: room.code,
          players: room.players.map(p => ({ id: p.id, name: p.name })),
          hostId: room.hostId
        });
      }
    });

    // Deck style: store on player so others can see what deck they use
    socket.on('set-deck', ({ deckStyle }) => {
      const VALID_DECKS = ['classic', 'filigree', 'animated', 'retro', 'futuristic', 'animals', 'nature', 'astronomy', 'architecture', 'mythology'];
      const deck = VALID_DECKS.includes(deckStyle) ? deckStyle : 'classic';
      const room = roomManager.getRoomBySocket(socket.id);
      if (room) {
        const player = room.players.find(p => p.id === socket.id);
        if (player) player.deckStyle = deck;
        if (room.game) {
          const gp = room.game.players.find(p => p.id === socket.id);
          if (gp) gp.deckStyle = deck;
          // Broadcast updated views so others see the deck badge change
          for (const p of room.players) {
            if (p.connected !== false && p.id !== socket.id && !p.isBot) {
              const view = room.game.getPlayerView(p.id);
              io.to(p.id).emit('game-state', view);
            }
          }
        }
      }
    });

    // Keep-alive ping (no-op, just keeps the socket active)
    socket.on('ping-keep-alive', () => {});

    // Request current game state (for tab-switch recovery)
    socket.on('request-state', () => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (room && room.game) {
        const view = room.game.getPlayerView(socket.id);
        socket.emit('game-state', view);
      }
    });

    socket.on('bot-request-state', () => {
      const gameData = botGameManager.getGame(socket.id);
      if (gameData && gameData.game) {
        const view = gameData.game.getPlayerView(socket.id);
        socket.emit('game-state', view);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Disconnected: ${socket.id}`);
      botGameManager.removeGame(socket.id);
      const result = roomManager.leaveRoom(socket.id);
      if (result && result.room) {
        if (result.disconnected) {
          const disconnectedPlayer = result.room.players.find(p => p.id === socket.id);
          // Mark as disconnected in the game engine too
          if (result.room.game) {
            result.room.game.setPlayerConnected(socket.id, false);
            // Broadcast updated game state so everyone sees the disconnection indicator
            for (const p of result.room.players) {
              if (p.connected && p.id !== socket.id && !p.isBot) {
                const view = result.room.game.getPlayerView(p.id);
                io.to(p.id).emit('game-state', view);
              }
            }
          }
          io.to(result.room.code).emit('player-disconnected', {
            playerId: socket.id,
            playerName: disconnectedPlayer?.name,
            players: result.room.players.map(p => ({ id: p.id, name: p.name, connected: p.connected }))
          });
          if (result.room.hostId !== socket.id) {
            io.to(result.room.code).emit('host-changed', {
              hostId: result.room.hostId,
              hostName: result.room.players.find(p => p.id === result.room.hostId)?.name
            });
          }
          // Start disconnect timeout — auto-play if player doesn't return
          if (result.room.game && disconnectedPlayer) {
            const roomCode = result.room.code;
            const playerName = disconnectedPlayer.name;
            const timer = setTimeout(() => {
              _disconnectTimers.delete(socket.id);
              const room = roomManager.getRoom(roomCode);
              if (!room || !room.game) return;
              const player = room.players.find(p => p.name === playerName && !p.connected);
              if (!player) return; // reconnected
              io.to(roomCode).emit('player-timeout', { playerName, playerId: player.id });
              // Auto-play until it's no longer their turn
              let safety = 0;
              while (safety++ < 15) {
                const cur = room.game.players[room.game.currentPlayerIndex];
                if (!cur || cur.id !== player.id) break;
                _autoPlayCard(io, room, player.id);
                if (room.game.state !== GAME_STATES.BIDDING && room.game.state !== GAME_STATES.PLAYING) break;
              }
            }, DISCONNECT_TIMEOUT_MS);
            _disconnectTimers.set(socket.id, timer);
          }
        } else {
          io.to(result.room.code).emit('player-left', {
            playerId: socket.id,
            players: result.room.players.map(p => ({ id: p.id, name: p.name })),
            hostId: result.room.hostId
          });
        }
      }
    });
  });
}

module.exports = setupSocketHandlers;
