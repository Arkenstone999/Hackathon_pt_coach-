# Quick Start Guide

## First Time Setup

Run once to install all dependencies:

```bash
./setup.sh
```

This will:
- Check Python3 and npm are installed
- Create Python virtual environment
- Install backend dependencies
- Install frontend dependencies
- Create data directory

## Start Application

### Option 1: Start Everything (Recommended)

```bash
./start.sh
```

Starts both backend and frontend. Press Ctrl+C to stop.

### Option 2: Start Components Separately

**Terminal 1 - Backend:**
```bash
./start-backend.sh
```

**Terminal 2 - Frontend:**
```bash
./start-frontend.sh
```

### Stop Application

```bash
./stop.sh
```

## Option 3: Manual Start

### Terminal 1 - Backend

```bash
cd backend
python main.py
```

Backend will run on http://localhost:8000

### Terminal 2 - Frontend

```bash
cd frontend
npm install  # First time only
npm start
```

Frontend will open at http://localhost:3000

## Verify Installation

### Test Backend

Open http://localhost:8000 in browser
You should see: `{"status":"PT Coach API Running","version":"1.0"}`

### Test Exercises API

Open http://localhost:8000/exercises
You should see JSON with 3 exercises

### Test Frontend

Open http://localhost:3000
You should see the PT Coach interface

## Usage Flow

1. Grant webcam permission when prompted
2. Select an exercise from dropdown
3. Click "Start Session"
4. Perform exercise in front of camera
5. Watch for real-time feedback (green = correct, red = incorrect)
6. Click "End Session" to save
7. Go to "Therapist Reports" to view progress

## Troubleshooting

### Backend won't start

```bash
cd backend
pip install -r requirements.txt
python main.py
```

### Frontend won't start

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

### Webcam not working

- Check browser permissions (Chrome/Firefox settings)
- Ensure no other app is using the webcam
- Try reloading the page

### WebSocket connection fails

- Ensure backend is running on port 8000
- Check browser console for errors
- Verify CORS settings in backend/main.py

## System Requirements

- Python 3.8+
- Node.js 16+
- Webcam
- Chrome, Firefox, or Safari
- 4GB RAM minimum
- Good lighting for pose detection
