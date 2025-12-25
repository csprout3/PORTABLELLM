#!/bin/bash

# Portable Ollama Launcher
# This script starts Ollama server from your USB drive

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OLLAMA_DIR="$SCRIPT_DIR/ollama"

# Set environment variables to use USB drive
export OLLAMA_MODELS="$OLLAMA_DIR/models"
export OLLAMA_HOST="127.0.0.1:11434"
export OLLAMA_ORIGINS="*"  # Allow CORS from file:// and all origins

# Check if Ollama is already running
if lsof -Pi :11434 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "⚠️  Ollama is already running on port 11434"
    echo "To stop it: kill $(lsof -t -i:11434)"
    exit 1
fi

# Start Ollama server
echo "🚀 Starting Ollama server from USB drive..."
echo "📁 Models directory: $OLLAMA_MODELS"
echo "🌐 Server: http://localhost:11434"
echo ""

"$OLLAMA_DIR/bin/ollama" serve > "$OLLAMA_DIR/logs/ollama.log" 2>&1 &
OLLAMA_PID=$!

echo "✅ Ollama server started (PID: $OLLAMA_PID)"
echo ""
echo "📝 Usage:"
echo "  - Chat: $OLLAMA_DIR/bin/ollama run llama3.2"
echo "  - List models: $OLLAMA_DIR/bin/ollama list"
echo "  - Stop server: ./stop-ollama.sh"
echo ""
echo "📋 Log file: $OLLAMA_DIR/logs/ollama.log"
echo ""
echo "Server running in background. Use shutdown button in web UI to stop."
