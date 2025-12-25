# Conversations Storage

This directory stores all conversation history as JSON files.

## Structure

Each conversation is saved as a separate JSON file with the format:
- Filename: `conv_[timestamp]_[random].json`
- Content: Conversation metadata and messages

## Data Format

```json
{
  "id": "conv_1234567890_abc123",
  "title": "Conversation Title",
  "model": "parser",
  "created_at": 1703123456789,
  "updated_at": 1703123456789,
  "messages": [
    {
      "role": "user",
      "content": "User message",
      "timestamp": 1703123456789
    },
    {
      "role": "assistant",
      "content": "AI response",
      "timestamp": 1703123456790
    }
  ]
}
```

## Storage Strategy

The system uses a hybrid approach:
1. **Primary**: Browser localStorage (works immediately, no permissions needed)
2. **Optional**: File System Access API (requires user permission, better for large datasets)

localStorage keys:
- `conv_[id]` - Individual conversation data
- `conv_index` - Array of conversation IDs for quick listing

## Features

- Auto-save after each message
- AI-generated conversation titles
- Full-text search across conversations
- Cross-conversation context injection
- Date-grouped conversation list

## Backup

To backup conversations:
1. Copy all `conv_*.json` files from this directory
2. Or export from localStorage using browser DevTools

To restore:
1. Place JSON files in this directory
2. Or import to localStorage with matching keys

