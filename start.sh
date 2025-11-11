#!/bin/bash

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PID_FILE="$PROJECT_ROOT/.backend.pid"
FRONTEND_PID_FILE="$PROJECT_ROOT/.frontend.pid"

cleanup() {
    echo ""
    echo "Shutting down PT Coach..."

    if [ -f "$BACKEND_PID_FILE" ]; then
        BACKEND_PID=$(cat "$BACKEND_PID_FILE")
        if ps -p "$BACKEND_PID" > /dev/null 2>&1; then
            echo "Stopping backend (PID: $BACKEND_PID)..."
            kill "$BACKEND_PID"
        fi
        rm "$BACKEND_PID_FILE"
    fi

    if [ -f "$FRONTEND_PID_FILE" ]; then
        FRONTEND_PID=$(cat "$FRONTEND_PID_FILE")
        if ps -p "$FRONTEND_PID" > /dev/null 2>&1; then
            echo "Stopping frontend (PID: $FRONTEND_PID)..."
            kill "$FRONTEND_PID"
        fi
        rm "$FRONTEND_PID_FILE"
    fi

    echo "Cleanup complete"
    exit 0
}

trap cleanup INT TERM

echo "============================================"
echo "PT Coach - Starting Application"
echo "============================================"
echo ""

if [ ! -d "$PROJECT_ROOT/backend/venv" ] || [ ! -d "$PROJECT_ROOT/frontend/node_modules" ]; then
    echo "Error: Application not set up"
    echo "Please run: ./setup.sh"
    exit 1
fi

if [ -f "$BACKEND_PID_FILE" ] || [ -f "$FRONTEND_PID_FILE" ]; then
    echo "Application may already be running"
    echo "Run: ./stop.sh to stop existing instances"
    exit 1
fi

echo "[1/2] Starting Backend..."
"$PROJECT_ROOT/start-backend.sh"
echo ""

echo "[2/2] Starting Frontend..."
"$PROJECT_ROOT/start-frontend.sh"
echo ""

echo "============================================"
echo "PT Coach is Running!"
echo "============================================"
echo ""
echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo ""
echo "Logs:"
echo "  Backend:  .backend.log"
echo "  Frontend: .frontend.log"
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

while true; do
    if [ -f "$BACKEND_PID_FILE" ]; then
        BACKEND_PID=$(cat "$BACKEND_PID_FILE")
        if ! ps -p "$BACKEND_PID" > /dev/null 2>&1; then
            echo "Error: Backend stopped unexpectedly"
            cleanup
        fi
    fi

    if [ -f "$FRONTEND_PID_FILE" ]; then
        FRONTEND_PID=$(cat "$FRONTEND_PID_FILE")
        if ! ps -p "$FRONTEND_PID" > /dev/null 2>&1; then
            echo "Error: Frontend stopped unexpectedly"
            cleanup
        fi
    fi

    sleep 2
done
