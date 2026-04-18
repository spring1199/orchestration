#!/bin/bash
# ============================================================
# Conductor — Start development servers
# ============================================================

export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🎵 Starting Conductor..."
echo ""

# Kill existing processes on ports 3000, 3001
lsof -ti :3000 | xargs kill -9 2>/dev/null
lsof -ti :3001 | xargs kill -9 2>/dev/null
sleep 1

# Start backend
echo "🔧 Starting backend server (port 3001)..."
cd "$DIR/apps/server"
pnpm run dev &
BACKEND_PID=$!

sleep 2

# Start frontend
echo "🌐 Starting frontend (port 3000)..."
cd "$DIR/apps/web"
pnpm run dev &
FRONTEND_PID=$!

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║         🎵 Conductor is running!                ║"
echo "║                                                  ║"
echo "║  Dashboard:  http://localhost:3000               ║"
echo "║  API:        http://localhost:3001/api           ║"
echo "║  WebSocket:  ws://localhost:3001/ws              ║"
echo "║                                                  ║"
echo "║  Agents: Claude Code, Codex CLI, Gemini CLI     ║"
echo "║                                                  ║"
echo "║  Press Ctrl+C to stop                           ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# Wait for both
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM
wait
