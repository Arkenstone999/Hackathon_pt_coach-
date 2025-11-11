#!/bin/bash

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PID_FILE="$PROJECT_ROOT/.backend.pid"
FRONTEND_PID_FILE="$PROJECT_ROOT/.frontend.pid"

echo "Stopping PT Coach..."
echo "--------------------"

STOPPED_SOMETHING=false

if [ -f "$BACKEND_PID_FILE" ]; then
    BACKEND_PID=$(cat "$BACKEND_PID_FILE")
    if ps -p "$BACKEND_PID" > /dev/null 2>&1; then
        echo "Stopping backend (PID: $BACKEND_PID)..."
        kill "$BACKEND_PID"
        STOPPED_SOMETHING=true
    else
        echo "Backend not running (stale PID file)"
    fi
    rm "$BACKEND_PID_FILE"
fi

if [ -f "$FRONTEND_PID_FILE" ]; then
    FRONTEND_PID=$(cat "$FRONTEND_PID_FILE")
    if ps -p "$FRONTEND_PID" > /dev/null 2>&1; then
        echo "Stopping frontend (PID: $FRONTEND_PID)..."
        kill "$FRONTEND_PID"
        STOPPED_SOMETHING=true
    else
        echo "Frontend not running (stale PID file)"
    fi
    rm "$FRONTEND_PID_FILE"
fi

if [ "$STOPPED_SOMETHING" = false ]; then
    echo "No running instances found"
fi

sleep 1

if [ -f "$BACKEND_PID_FILE" ] || [ -f "$FRONTEND_PID_FILE" ]; then
    echo "Warning: Some processes may still be running"
    echo "Use 'ps aux | grep -E \"main.py|react-scripts\"' to check"
else
    echo "PT Coach stopped successfully"
fi
