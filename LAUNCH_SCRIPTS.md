# Launch Scripts Documentation

Complete set of shell scripts for managing the PT Coach application.

## Scripts Overview

```
setup.sh             - Initial setup (run once)
start.sh             - Start both backend and frontend
start-backend.sh     - Start backend only
start-frontend.sh    - Start frontend only
stop.sh              - Stop all running instances
```

---

## Quick Start

### First Time Setup

```bash
./setup.sh
```

This will:
- Check for Python3 and npm
- Create Python virtual environment
- Install backend dependencies
- Install frontend dependencies
- Create data directory

### Start Application

```bash
./start.sh
```

Opens:
- Backend: http://localhost:8000
- Frontend: http://localhost:3000

### Stop Application

```bash
./stop.sh
```

Or press `Ctrl+C` in the terminal running start.sh

---

## Script Details

### setup.sh

**Purpose:** One-time initial setup

**What it does:**
1. Checks if Python3 and npm are installed
2. Creates Python virtual environment in `backend/venv`
3. Installs Python dependencies from `backend/requirements.txt`
4. Installs Node.js dependencies in `frontend/node_modules`
5. Creates `backend/data` directory

**When to run:**
- First time after cloning the repository
- After pulling major updates
- When dependencies change

**Example output:**
```
============================================
PT Coach - Initial Setup
============================================

[1/4] Checking prerequisites...
Prerequisites OK

[2/4] Setting up backend...
Creating Python virtual environment...
Installing Python dependencies...
Backend setup complete

[3/4] Setting up frontend...
Installing Node.js dependencies...
Frontend setup complete

[4/4] Creating data directory...
Data directory created

============================================
Setup Complete!
============================================
```

---

### start.sh

**Purpose:** Start complete application (both backend and frontend)

**What it does:**
1. Checks if setup has been run
2. Checks if instances are already running
3. Starts backend server
4. Starts frontend server
5. Monitors both processes
6. Handles graceful shutdown on Ctrl+C

**Features:**
- Automatic process monitoring
- Clean shutdown handler
- PID file management
- Log file redirection
- Error detection

**PID Files:**
- `.backend.pid` - Backend process ID
- `.frontend.pid` - Frontend process ID

**Log Files:**
- `.backend.log` - Backend output
- `.frontend.log` - Frontend output

**Example output:**
```
============================================
PT Coach - Starting Application
============================================

[1/2] Starting Backend...
Backend started successfully (PID: 12345)

[2/2] Starting Frontend...
Frontend started successfully (PID: 12346)

============================================
PT Coach is Running!
============================================

Backend:  http://localhost:8000
Frontend: http://localhost:3000

Logs:
  Backend:  .backend.log
  Frontend: .frontend.log

Press Ctrl+C to stop all servers
```

---

### start-backend.sh

**Purpose:** Start backend server only

**What it does:**
1. Checks if backend is already running
2. Activates Python virtual environment
3. Creates data directory if needed
4. Starts FastAPI server on port 8000
5. Saves PID to `.backend.pid`
6. Redirects output to `.backend.log`

**Use cases:**
- Frontend development (use frontend dev server separately)
- Backend debugging
- API testing without UI
- Production deployment (backend on separate server)

**Example output:**
```
Starting PT Coach Backend...
-----------------------------
Backend server starting on http://localhost:8000
Backend started successfully (PID: 12345)
Logs: .backend.log

API available at: http://localhost:8000
API docs at: http://localhost:8000/docs
```

---

### start-frontend.sh

**Purpose:** Start frontend server only

**What it does:**
1. Checks if frontend is already running
2. Verifies node_modules exist
3. Starts React development server on port 3000
4. Saves PID to `.frontend.pid`
5. Redirects output to `.frontend.log`
6. Prevents automatic browser opening

**Use cases:**
- Frontend development with mock backend
- UI testing
- Design work
- Production build testing

**Example output:**
```
Starting PT Coach Frontend...
------------------------------
Frontend server starting on http://localhost:3000
Frontend started successfully (PID: 12346)
Logs: .frontend.log

Open in browser: http://localhost:3000
```

---

### stop.sh

**Purpose:** Stop all running instances

**What it does:**
1. Reads PID files
2. Checks if processes are running
3. Sends kill signal to each process
4. Removes PID files
5. Cleans up stale PID files

**Safe to run:**
- Multiple times (idempotent)
- When nothing is running
- With stale PID files

**Example output:**
```
Stopping PT Coach...
--------------------
Stopping backend (PID: 12345)...
Stopping frontend (PID: 12346)...
PT Coach stopped successfully
```

---

## Process Management

### Check Running Processes

```bash
# Check if backend is running
ps aux | grep "main.py"

# Check if frontend is running
ps aux | grep "react-scripts"

# Check PID files
cat .backend.pid
cat .frontend.pid
```

### Manual Process Killing

```bash
# Kill backend
kill $(cat .backend.pid)

# Kill frontend
kill $(cat .frontend.pid)

# Force kill if needed
kill -9 $(cat .backend.pid)
```

### View Logs in Real-Time

```bash
# Backend logs
tail -f .backend.log

# Frontend logs
tail -f .frontend.log

# Both logs simultaneously
tail -f .backend.log .frontend.log
```

---

## Common Workflows

### Development Workflow

```bash
# Initial setup
./setup.sh

# Start development
./start.sh

# Make code changes (servers auto-reload)

# Stop when done
./stop.sh
```

### Backend-Only Development

```bash
./start-backend.sh

# Test API at http://localhost:8000/docs

./stop.sh
```

### Frontend-Only Development

```bash
# Start backend once
./start-backend.sh

# Start frontend (can restart multiple times)
./start-frontend.sh

# Stop frontend, work on it
./stop.sh

# Restart frontend
./start-frontend.sh
```

### Update Dependencies

```bash
# Stop everything
./stop.sh

# Update
./setup.sh

# Restart
./start.sh
```

---

## Troubleshooting

### Problem: "Application not set up"

**Solution:**
```bash
./setup.sh
```

### Problem: "Application may already be running"

**Solution:**
```bash
./stop.sh
./start.sh
```

### Problem: Backend fails to start

**Check logs:**
```bash
cat .backend.log
```

**Common causes:**
- Port 8000 in use
- Missing dependencies
- Python version incompatible

**Solutions:**
```bash
# Check port
lsof -i :8000

# Reinstall dependencies
cd backend
source venv/bin/activate
pip install -r requirements.txt
```

### Problem: Frontend fails to start

**Check logs:**
```bash
cat .frontend.log
```

**Common causes:**
- Port 3000 in use
- Node modules corrupted
- npm version incompatible

**Solutions:**
```bash
# Check port
lsof -i :3000

# Reinstall dependencies
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Problem: Stale PID files

**Symptoms:**
- Can't start even though nothing is running
- PID files exist but processes are dead

**Solution:**
```bash
# Remove stale PID files
rm .backend.pid .frontend.pid

# Restart
./start.sh
```

### Problem: Processes won't stop

**Solution:**
```bash
# Force kill
kill -9 $(cat .backend.pid)
kill -9 $(cat .frontend.pid)

# Clean up
rm .backend.pid .frontend.pid
```

---

## Production Deployment

These scripts are for development. For production:

### Backend Production

```bash
# Use gunicorn with uvicorn workers
cd backend
source venv/bin/activate
gunicorn main:app \
  -w 4 \
  -k uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --daemon \
  --pid /var/run/ptcoach-backend.pid \
  --log-file /var/log/ptcoach-backend.log
```

### Frontend Production

```bash
# Build static files
cd frontend
npm run build

# Serve with nginx or similar
```

### Systemd Service

Create `/etc/systemd/system/ptcoach-backend.service`:

```ini
[Unit]
Description=PT Coach Backend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/ptcoach/backend
ExecStart=/opt/ptcoach/backend/venv/bin/python main.py
Restart=always

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable ptcoach-backend
sudo systemctl start ptcoach-backend
sudo systemctl status ptcoach-backend
```

---

## File Locations

```
Project Root/
├── setup.sh                 # Setup script
├── start.sh                 # Main launcher
├── start-backend.sh         # Backend launcher
├── start-frontend.sh        # Frontend launcher
├── stop.sh                  # Stop script
├── .backend.pid             # Backend process ID (created at runtime)
├── .frontend.pid            # Frontend process ID (created at runtime)
├── .backend.log             # Backend output (created at runtime)
├── .frontend.log            # Frontend output (created at runtime)
├── backend/
│   ├── venv/               # Python virtual environment (created by setup)
│   ├── data/               # Session data (created by setup/backend)
│   └── ...
└── frontend/
    ├── node_modules/       # Node dependencies (created by setup)
    └── ...
```

---

## Script Maintenance

### Adding New Dependencies

**Backend:**
```bash
cd backend
source venv/bin/activate
pip install new-package
pip freeze > requirements.txt
```

**Frontend:**
```bash
cd frontend
npm install new-package
# package.json automatically updated
```

### Changing Ports

Edit the relevant files:
- Backend: `backend/main.py` (line: `uvicorn.run(app, port=8000)`)
- Frontend: `frontend/package.json` (add `"start": "PORT=3001 react-scripts start"`)

### Custom Environment Variables

Create `.env` files:

**backend/.env:**
```
PORT=8000
LOG_LEVEL=INFO
```

**frontend/.env:**
```
PORT=3000
REACT_APP_API_URL=http://localhost:8000
```

---

## Summary

**For first-time users:**
```bash
./setup.sh
./start.sh
```

**For daily development:**
```bash
./start.sh
# Develop
./stop.sh
```

**For backend-only work:**
```bash
./start-backend.sh
./stop.sh
```

**For debugging:**
```bash
tail -f .backend.log
tail -f .frontend.log
```

All scripts are safe, idempotent, and include error handling.
