const { MIN_PLAYERS, MAX_PLAYERS } = require('shared/constants');

class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.playerRooms = new Map();
  }

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code;
    do {
      code = '';
      for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }

  createRoom(hostName, hostSocketId) {
    const code = this.generateCode();
    const player = { id: hostSocketId, name: hostName, score: 0, connected: true };
    const room = {
      code,
      players: [player],
      hostId: hostSocketId,
      game: null
    };
    this.rooms.set(code, room);
    this.playerRooms.set(hostSocketId, code);
    return room;
  }

  joinRoom(code, playerName, socketId) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'ROOM_NOT_FOUND' };
    if (room.game) {
      const disconnected = room.players.find(p => p.name === playerName && !p.connected);
      if (disconnected) {
        disconnected.id = socketId;
        disconnected.connected = true;
        this.playerRooms.set(socketId, code);
        return { room, reconnected: true, player: disconnected };
      }
      return { error: 'GAME_ALREADY_STARTED' };
    }
    if (room.players.length >= MAX_PLAYERS) return { error: 'ROOM_FULL' };
    if (room.players.some(p => p.name === playerName)) return { error: 'NAME_TAKEN' };

    const player = { id: socketId, name: playerName, score: 0, connected: true };
    room.players.push(player);
    this.playerRooms.set(socketId, code);
    return { room, player };
  }

  leaveRoom(socketId) {
    const code = this.playerRooms.get(socketId);
    if (!code) return null;

    const room = this.rooms.get(code);
    if (!room) return null;

    this.playerRooms.delete(socketId);

    if (room.game) {
      const player = room.players.find(p => p.id === socketId);
      if (player) player.connected = false;
      if (room.hostId === socketId) {
        const nextHost = room.players.find(p => p.id !== socketId && p.connected !== false);
        if (nextHost) room.hostId = nextHost.id;
      }
      return { room, disconnected: true };
    }

    room.players = room.players.filter(p => p.id !== socketId);

    if (room.players.length === 0) {
      this.rooms.delete(code);
      return { room: null };
    }

    if (room.hostId === socketId) {
      room.hostId = room.players[0].id;
    }

    return { room };
  }

  findAvailableRoom(playerName) {
    for (const [code, room] of this.rooms) {
      if (!room.game && room.players.length < 10 && !room.players.some(p => p.name === playerName)) {
        return code;
      }
    }
    return null;
  }

  getRoom(code) {
    return this.rooms.get(code);
  }

  getRoomBySocket(socketId) {
    const code = this.playerRooms.get(socketId);
    return code ? this.rooms.get(code) : null;
  }
}

module.exports = RoomManager;
