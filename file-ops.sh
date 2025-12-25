#!/bin/bash
# File Operations Script for Conversation Storage
# Handles read/write/list/delete operations for conversation JSON files

CONV_DIR="/Volumes/PORTABLELLM/conversations"

# Ensure conversations directory exists
mkdir -p "$CONV_DIR"

save_conversation() {
    local id="$1"
    local json="$2"
    
    if [ -z "$id" ] || [ -z "$json" ]; then
        echo "error:missing_parameters"
        return 1
    fi
    
    # Write JSON to file
    echo "$json" > "$CONV_DIR/${id}.json"
    
    if [ $? -eq 0 ]; then
        echo "saved:${id}"
        return 0
    else
        echo "error:write_failed"
        return 1
    fi
}

load_conversation() {
    local id="$1"
    
    if [ -z "$id" ]; then
        echo "error:missing_id"
        return 1
    fi
    
    if [ -f "$CONV_DIR/${id}.json" ]; then
        cat "$CONV_DIR/${id}.json"
        return 0
    else
        echo "error:not_found"
        return 1
    fi
}

list_conversations() {
    # Return JSON array of conversation metadata
    echo "["
    local first=true
    
    for file in "$CONV_DIR"/conv_*.json; do
        [ -e "$file" ] || continue
        
        if [ "$first" = false ]; then
            echo ","
        fi
        first=false
        
        # Read the JSON file and extract metadata
        local id=$(basename "$file" .json)
        local updated=$(stat -f %m "$file" 2>/dev/null || stat -c %Y "$file" 2>/dev/null)
        local size=$(wc -c < "$file" | tr -d ' ')
        
        # Read title and model from JSON if available (handle spaces after colons)
        local title=$(grep -o '"title"[[:space:]]*:[[:space:]]*"[^"]*"' "$file" | head -1 | sed 's/.*"title"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/' | sed 's/\\/\\\\/g; s/"/\\"/g')
        local model=$(grep -o '"model"[[:space:]]*:[[:space:]]*"[^"]*"' "$file" | head -1 | sed 's/.*"model"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/')
        local created=$(grep -o '"created_at"[[:space:]]*:[[:space:]]*[0-9]*' "$file" | head -1 | sed 's/.*:[[:space:]]*\([0-9]*\).*/\1/')
        local msg_count=$(grep -o '"messageCount"[[:space:]]*:[[:space:]]*[0-9]*' "$file" | head -1 | sed 's/.*:[[:space:]]*\([0-9]*\).*/\1/')
        
        # If messageCount not found in file, default to 0
        if [ -z "$msg_count" ]; then
            msg_count=0
        fi
        
        # Output as JSON object
        echo -n "{"
        echo -n "\"id\":\"$id\","
        echo -n "\"title\":\"${title:-New Conversation}\","
        echo -n "\"model\":\"${model:-parser}\","
        echo -n "\"created_at\":${created:-0},"
        echo -n "\"updated_at\":${updated}000,"
        echo -n "\"messageCount\":$msg_count"
        echo -n "}"
    done
    
    echo ""
    echo "]"
}

delete_conversation() {
    local id="$1"
    
    if [ -z "$id" ]; then
        echo "error:missing_id"
        return 1
    fi
    
    if [ -f "$CONV_DIR/${id}.json" ]; then
        rm -f "$CONV_DIR/${id}.json"
        if [ $? -eq 0 ]; then
            echo "deleted:${id}"
            return 0
        else
            echo "error:delete_failed"
            return 1
        fi
    else
        echo "error:not_found"
        return 1
    fi
}

# CLI interface
case "$1" in
    save)
        save_conversation "$2" "$3"
        ;;
    load)
        load_conversation "$2"
        ;;
    list)
        list_conversations
        ;;
    delete)
        delete_conversation "$2"
        ;;
    *)
        echo "Usage: $0 {save|load|list|delete} [id] [json]"
        exit 1
        ;;
esac



