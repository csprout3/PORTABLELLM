#!/bin/bash

# Model Switcher - Quick access to specialized models

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OLLAMA_BIN="$SCRIPT_DIR/ollama/bin/ollama"

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

echo -e "${BLUE}🤖 Specialized Model Selector${NC}"
echo ""
echo "Choose a task:"
echo ""
echo -e "${GREEN}1)${NC} ${PURPLE}Daily Reasoning & Logic${NC}    → Phi-3 Mini (2.3GB)"
echo -e "${GREEN}2)${NC} ${PURPLE}Grammar & Writing${NC}          → Mistral 7B (4.1GB)"
echo -e "${GREEN}3)${NC} ${PURPLE}Coding Assistant${NC}           → Qwen2.5-Coder 7B (4.7GB)"
echo -e "${GREEN}4)${NC} ${PURPLE}Document Parsing (RAG)${NC}     → Llama 3.2 (2.0GB)"
echo -e "${GREEN}5)${NC} ${PURPLE}Search & Extraction${NC}        → Gemma 2 2B (1.6GB)"
echo ""
read -p "Enter choice (1-5): " choice

case $choice in
    1)
        MODEL="reasoning"
        BASE_MODEL="phi3"
        TASK="Daily Reasoning"
        ;;
    2)
        MODEL="writing"
        BASE_MODEL="mistral"
        TASK="Grammar & Writing"
        ;;
    3)
        MODEL="coding"
        BASE_MODEL="qwen2.5-coder:7b"
        TASK="Coding Assistant"
        ;;
    4)
        MODEL="parser"
        BASE_MODEL="llama3.2"
        TASK="Document Parsing"
        ;;
    5)
        MODEL="search"
        BASE_MODEL="gemma2:2b"
        TASK="Search & Extraction"
        ;;
    *)
        echo "Invalid choice"
        exit 1
        ;;
esac

echo ""
echo -e "${YELLOW}Starting $TASK mode with $MODEL...${NC}"
echo ""

export OLLAMA_MODELS="$SCRIPT_DIR/ollama/models"

# Check if custom model exists, otherwise use base model
if "$OLLAMA_BIN" list | grep -q "^$MODEL"; then
    "$OLLAMA_BIN" run "$MODEL"
else
    echo -e "${YELLOW}Custom model not found, using base model: $BASE_MODEL${NC}"
    "$OLLAMA_BIN" run "$BASE_MODEL"
fi
