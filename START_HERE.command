#!/bin/bash

# Auto-launcher for Portable LLM Dream Team
# Double-click this file to start!

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Create logs directory if it doesn't exist
mkdir -p logs

# Check if storage server is already running
if ! lsof -Pi :11435 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "🗄️  Starting storage server..."
    python3 storage-server.py > logs/storage.log 2>&1 &
    sleep 1
else
    echo "✅ Storage server is already running!"
fi

# Check if Ollama is already running
if lsof -Pi :11434 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "✅ Ollama is already running!"
else
    echo "🚀 Starting Ollama server..."
    ./run-ollama.sh &
    sleep 3
fi

# Open the web UI
echo "🌐 Opening Dream Team web interface..."
open index.html

echo ""
echo "✅ Dream Team is ready!"
echo ""
echo "The web interface should open automatically."
echo "If not, open: $SCRIPT_DIR/web-ui/index.html"
echo ""
echo "To stop all servers: Click 'Shutdown' in web UI or run: ./stop-ollama.sh"
echo ""
echo "This window will close in 3 seconds..."
sleep 3
