#!/bin/bash

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
PID_FILE="$PROJECT_ROOT/.backend.pid"

if [ -f "$PID_FILE" ]; then
    OLD_PID=$(cat "$PID_FILE")
    if ps -p "$OLD_PID" > /dev/null 2>&1; then
        echo "Backend is already running (PID: $OLD_PID)"
        echo "Stop it first with: ./stop.sh"
        exit 1
    else
        rm "$PID_FILE"
    fi
fi

if [ ! -d "$BACKEND_DIR/venv" ]; then
    echo "Error: Backend not set up"
    echo "Run: ./setup.sh"
    exit 1
fi

echo "Starting PT Coach Backend..."
echo "-----------------------------"

cd "$BACKEND_DIR"
source venv/bin/activate

mkdir -p data

echo "Backend server starting on http://localhost:8000"
python main.py > "$PROJECT_ROOT/.backend.log" 2>&1 &
BACKEND_PID=$!

echo $BACKEND_PID > "$PID_FILE"

sleep 2

if ps -p "$BACKEND_PID" > /dev/null; then
    echo "Backend started successfully (PID: $BACKEND_PID)"
    echo "Logs: .backend.log"
    echo ""
    echo "API available at: http://localhost:8000"
    echo "API docs at: http://localhost:8000/docs"
else
    echo "Error: Backend failed to start"
    echo "Check logs in .backend.log"
    rm "$PID_FILE"
    exit 1
fi
