#!/bin/bash

# Stop All Servers (Ollama and Storage)

echo "🛑 Stopping storage server..."

# Kill storage server (port 11435)
lsof -ti:11435 | xargs kill -9 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ Storage server stopped"
else
    echo "ℹ️  No storage server was running"
fi

echo "🛑 Stopping Ollama server..."

# Kill all ollama processes
pkill -f "ollama serve"

if [ $? -eq 0 ]; then
    echo "✅ Ollama server stopped successfully"
else
    echo "ℹ️  No Ollama server was running"
fi

echo "✅ All servers stopped. Safe to eject USB drive now!"
sleep 2
