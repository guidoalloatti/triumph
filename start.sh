#!/bin/bash
cd "$(dirname "$0")"
PORT=${1:-3000}

# Stop any existing server first
./stop.sh "$PORT" 2>/dev/null

# Brief pause to ensure port is freed
sleep 0.3

# Cleanup on exit (Ctrl+C, kill, etc.)
trap './stop.sh "$PORT" 2>/dev/null; exit 0' INT TERM EXIT

# Start the server
echo "Starting Triunfo on port $PORT..."
PORT=$PORT node server/index.js &
SERVER_PID=$!
echo $SERVER_PID > .server.pid

# Verify it started
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "Server running (PID: $SERVER_PID) - http://localhost:$PORT"
  echo "Press Ctrl+C to stop."
else
  echo "ERROR: Server failed to start. Check logs."
  rm -f .server.pid
  exit 1
fi

# Keep script alive so Ctrl+C triggers the trap
wait "$SERVER_PID"
