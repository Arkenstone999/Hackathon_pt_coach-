#!/bin/bash

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/frontend"
PID_FILE="$PROJECT_ROOT/.frontend.pid"

if [ -f "$PID_FILE" ]; then
    OLD_PID=$(cat "$PID_FILE")
    if ps -p "$OLD_PID" > /dev/null 2>&1; then
        echo "Frontend is already running (PID: $OLD_PID)"
        echo "Stop it first with: ./stop.sh"
        exit 1
    else
        rm "$PID_FILE"
    fi
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo "Error: Frontend not set up"
    echo "Run: ./setup.sh"
    exit 1
fi

echo "Starting PT Coach Frontend..."
echo "------------------------------"

cd "$FRONTEND_DIR"

echo "Frontend server starting on http://localhost:3000"
BROWSER=none npm start > "$PROJECT_ROOT/.frontend.log" 2>&1 &
FRONTEND_PID=$!

echo $FRONTEND_PID > "$PID_FILE"

sleep 3

if ps -p "$FRONTEND_PID" > /dev/null; then
    echo "Frontend started successfully (PID: $FRONTEND_PID)"
    echo "Logs: .frontend.log"
    echo ""
    echo "Open in browser: http://localhost:3000"
else
    echo "Error: Frontend failed to start"
    echo "Check logs in .frontend.log"
    rm "$PID_FILE"
    exit 1
fi
