#!/bin/bash
cd "$(dirname "$0")"
PORT=${1:-3000}
KILLED=0

# 1. Kill from PID file
if [ -f .server.pid ]; then
  PID=$(cat .server.pid)
  if kill -0 "$PID" 2>/dev/null; then
    kill "$PID" 2>/dev/null
    echo "Stopped server PID $PID (from .server.pid)"
    KILLED=$((KILLED + 1))
  fi
  rm -f .server.pid
fi

# 2. Kill ALL node processes using the port (handles orphans/stale instances)
PIDS=$(lsof -ti :"$PORT" 2>/dev/null)
if [ -n "$PIDS" ]; then
  for PID in $PIDS; do
    kill "$PID" 2>/dev/null
    echo "Stopped process PID $PID (port $PORT)"
    KILLED=$((KILLED + 1))
  done
fi

# 3. Wait briefly, then force-kill any survivors
sleep 0.5
PIDS=$(lsof -ti :"$PORT" 2>/dev/null)
if [ -n "$PIDS" ]; then
  for PID in $PIDS; do
    kill -9 "$PID" 2>/dev/null
    echo "Force-killed PID $PID"
    KILLED=$((KILLED + 1))
  done
fi

if [ "$KILLED" -eq 0 ]; then
  echo "No server found on port $PORT"
else
  echo "Done. Cleaned up $KILLED process(es)."
fi
