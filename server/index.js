const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const RoomManager = require('./RoomManager');
const setupSocketHandlers = require('./socketHandlers');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, '..', 'client')));

const roomManager = new RoomManager();
setupSocketHandlers(io, roomManager);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Triunfo server running on http://localhost:${PORT}`);
});
