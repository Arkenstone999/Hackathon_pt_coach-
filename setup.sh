#!/bin/bash

set -e

echo "============================================"
echo "PT Coach - Initial Setup"
echo "============================================"
echo ""

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

check_command() {
    if ! command -v "$1" &> /dev/null; then
        echo "Error: $1 is not installed"
        echo "Please install $1 and try again"
        exit 1
    fi
}

echo "[1/4] Checking prerequisites..."
check_command python3
check_command npm
echo "Prerequisites OK"
echo ""

echo "[2/4] Setting up backend..."
cd "$BACKEND_DIR"

if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
else
    echo "Virtual environment already exists"
fi

echo "Activating virtual environment..."
source venv/bin/activate

echo "Installing Python dependencies..."
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo "Backend setup complete"
echo ""

echo "[3/4] Setting up frontend..."
cd "$FRONTEND_DIR"

if [ ! -d "node_modules" ]; then
    echo "Installing Node.js dependencies..."
    npm install
else
    echo "Node modules already installed"
    echo "Updating dependencies..."
    npm install
fi

echo "Frontend setup complete"
echo ""

echo "[4/4] Creating data directory..."
mkdir -p "$BACKEND_DIR/data"
echo "Data directory created"
echo ""

echo "============================================"
echo "Setup Complete!"
echo "============================================"
echo ""
echo "Next steps:"
echo "  1. Run: ./start.sh"
echo "  2. Open http://localhost:3000 in your browser"
echo ""
echo "Or run backend/frontend separately:"
echo "  Backend:  ./start-backend.sh"
echo "  Frontend: ./start-frontend.sh"
echo ""
