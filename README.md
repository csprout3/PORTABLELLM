# Cohort AI - Portable LLM Toolkit

Your complete offline AI assistant system running entirely from a USB drive. No internet required, full privacy, complete portability.

---

## 🚀 Quick Start

**3 Simple Steps:**

1. **Double-click `START_HERE.command`**
   - Starts AI servers automatically
   - Terminal opens and auto-closes after 3 seconds

2. **Wait for landing page to open** (~5 seconds)
   - Browser opens automatically at `index.html`
   - Status shows: ⏳ Checking... → ✅ Ready!

3. **Click "Launch Chat Interface"**
   - Chat interface opens
   - Select a model and start chatting!

**That's it!** You're ready to use your portable AI.

---

## 💡 What's Inside

Your toolkit includes 5 specialized AI models:

- **🧠 Reasoning** (Phi-3 Mini, 2.2GB) - Logic puzzles, decision-making, analytical thinking
- **✍️ Writing** (Mistral 7B, 4.4GB) - Grammar polishing, style matching, elegant writing  
- **💻 Coding** (Qwen2.5-Coder 7B, 4.7GB) - Code generation, debugging, best practices
- **📚 Document Parsing** (Llama 3.2, 2.0GB) - Reading docs, extracting facts, summarization
- **🔍 Search & Extract** (Gemma 2 2B, 1.6GB) - Finding data, structured extraction, patterns

**Total Storage Used**: 14 GB / 256 GB available

---

## 📖 Using the Models

### When to Use Each Model

**🧠 Reasoning (Phi-3)**
```
- "What's wrong with this argument?"
- "Help me think through this decision"
- "What are the pros and cons of..."
```

**✍️ Writing (Mistral)**
```
- "Rewrite this email more formally"
- "Improve this paragraph's flow"
- "Fix the grammar in this text"
```

**💻 Coding (Qwen2.5-Coder)**
```
- "Write a Python function to..."
- "Debug this code: [paste code]"
- "Explain what this code does"
```

**📚 Document Parser (Llama 3.2)**
```
- "Summarize this document: [paste text]"
- "Extract the main points from..."
- "Find all mentions of..."
```

**🔍 Search & Extract (Gemma 2)**
```
- "Extract all dates from this text"
- "List all the names mentioned"
- "Convert this to a table format"
```

---

## 💬 Conversation History

Your chat interface includes a full conversation history system:

### Features
- **Persistent Storage**: All conversations saved automatically (USB + browser)
- **Smart Organization**: Grouped by date (Today, Yesterday, Last 7 Days, Older)
- **Search**: Find past conversations instantly
- **Context Awareness**: AI remembers context from previous conversations
- **AI Titles**: Auto-generates descriptive titles after 2nd message

### Using Conversations

**Start New Conversation:**
- Click "+ New Conversation" in sidebar
- Select model, start chatting

**Switch Conversations:**
- Click any conversation in sidebar to load it
- Continue where you left off

**Search:**
- Use search box at top of sidebar
- Filters in real-time by title

**Delete:**
- Hover over conversation
- Click 🗑️ trash icon

**Toggle Sidebar:**
- Click ☰ hamburger menu
- Saves screen space when needed

### Context System

The AI includes context from your previous conversations:
- Default: Last 10 messages from all past conversations
- Helps AI remember facts and maintain continuity
- Configurable (see Advanced Usage)

---

## 💾 Storage System

### Dual Storage Architecture

Your conversations are saved in **two places** for reliability:

1. **USB Drive** (`/conversations/` folder)
   - Persistent across devices
   - Survives browser clearing
   - Portable to other computers

2. **Browser localStorage**
   - Instant access
   - Fast loading
   - Automatic fallback

### How It Works

- **Auto-Sync**: On startup, syncs USB ↔ localStorage (newest wins)
- **Dual Write**: Saves to both locations simultaneously  
- **Smart Fallback**: If USB unavailable, uses localStorage only
- **Status Indicator**: Shows "USB Storage" (green) or "Local Only" (gray)

### Storage Location

Conversations stored as JSON files:
```
/Volumes/PORTABLELLM/conversations/conv_[timestamp]_[id].json
```

Each file contains:
- Conversation ID, title, model
- All messages with timestamps
- Creation and update dates

---

## 🎯 Performance

| Model | Load Time | Response Time | RAM Usage |
|-------|-----------|---------------|-----------|
| Gemma 2 (2B) | ~2-3s | <1s | ~2.5 GB |
| Llama 3.2 (3B) | ~3-4s | ~1s | ~3.5 GB |
| Phi-3 (3.8B) | ~3-4s | ~1s | ~3 GB |
| Mistral (7B) | ~5-7s | ~1-2s | ~5 GB |
| Qwen2.5-Coder (7B) | ~6-8s | ~1-2s | ~5.5 GB |

> **Note**: Only one model loads into RAM at a time. Switching automatically unloads the previous model.

---

## 🔧 Advanced Usage

### Manual Server Control

**Start servers manually:**
```bash
cd /Volumes/PORTABLELLM
./START_HERE.command
```

**Stop all servers:**
```bash
./stop-ollama.sh
```

**Or click "Shutdown" button in web UI**

### Terminal Commands

```bash
# List installed models
./ollama/bin/ollama list

# Run model directly in terminal
./ollama/bin/ollama run reasoning

# Check server status
curl http://localhost:11434/api/tags

# Check storage server
curl http://localhost:11435/ping
```

### Creating Custom Models

```bash
# Create a Modelfile
cat > models/Modelfile.custom << 'EOF'
FROM mistral

SYSTEM """You are a helpful assistant specialized in [your domain]."""

PARAMETER temperature 0.7
EOF

# Build the model
export OLLAMA_MODELS=/Volumes/PORTABLELLM/ollama/models
./ollama/bin/ollama create mycustom -f models/Modelfile.custom

# Use it
./ollama/bin/ollama run mycustom
```

### API Usage

```bash
curl http://localhost:11434/api/generate -d '{
  "model": "reasoning",
  "prompt": "Your question here",
  "stream": false
}'
```

### Adjusting Context Window

Open browser console (F12) and run:

```javascript
// Change number of past messages included (default: 10)
contextEngine.setContextWindowSize(20);

// Disable context from past conversations
contextEngine.setContextEnabled(false);

// Re-enable context
contextEngine.setContextEnabled(true);
```

---

## 🔧 Troubleshooting

### First-Time macOS Security

**"Cannot be opened because it is from an unidentified developer"**
- Right-click `START_HERE.command`
- Click "Open"
- Click "Open" again in dialog
- Only needed once

### Server Issues

**Connection refused / Cannot connect:**
- Make sure servers started: Run `START_HERE.command`
- Check Ollama: `lsof -i:11434`
- Check storage server: `lsof -i:11435`

**Server won't start:**
- Kill existing processes: `./stop-ollama.sh`
- Check logs: `cat logs/storage.log` and `cat ollama/logs/ollama.log`
- Try starting again

### Storage Issues

**"Local Only" showing (not "USB Storage"):**
- Storage server may not be running
- Restart: `./START_HERE.command`
- Check: `lsof -i:11435`

**Conversations not saving:**
- Check browser console (F12) for errors
- Verify conversations folder exists: `ls conversations/`
- Check localStorage isn't full (browser limit ~5-10MB)

### Performance Issues

**Slow responses:**
- Use smaller models (Gemma 2, Llama 3.2)
- Close other applications to free RAM
- Ensure USB is in USB 3.0+ port (not USB 2.0)

**Model takes long to load:**
- First load is always slower (loading into RAM)
- Subsequent queries are much faster
- Your drive's 900 MB/s read speed helps!

### Web UI Issues

**Landing page doesn't open:**
- Manually open: `file:///Volumes/PORTABLELLM/index.html`
- Check if browser blocked pop-up

**Chat interface doesn't load:**
- Manually open: `file:///Volumes/PORTABLELLM/web-ui/index.html`
- Check browser console (F12) for errors
- Verify servers running: `curl http://localhost:11434/api/tags`

---

## 💡 Tips & Best Practices

### Getting the Best Results

1. **Match Task to Model**: Use specialized model for each task type
2. **Start Small**: Smaller models (2B-3B) load faster, work great for most tasks
3. **Keep Prompts Clear**: Specific questions = better answers
4. **Use Context**: AI remembers previous conversations automatically
5. **Organize Conversations**: Use descriptive first messages for better auto-titles

### Model Selection

- **Quick tasks**: Gemma 2 (fastest)
- **Balanced**: Llama 3.2 or Phi-3
- **Complex tasks**: Mistral or Qwen2.5-Coder (best quality)

### Storage Management

- **Backup conversations**: Copy `/conversations/` folder
- **Clear old chats**: Delete from sidebar to keep organized
- **Check storage**: You have 242 GB available for more models/docs

---

## 📂 File Structure

```
/Volumes/PORTABLELLM/
├── START_HERE.command      ⭐ Main launcher (double-click this!)
├── index.html              ⭐ Landing page
├── README.md               ⭐ This documentation
├── stop-ollama.sh          Stop all servers
├── run-ollama.sh           Start Ollama server
├── storage-server.py       USB storage server
├── file-ops.sh             Storage operations
├── switch-model.sh         Quick model switcher
├── ditheredsenate.png      Background image
├── web-ui/                 Chat interface
│   ├── index.html          Main chat UI
│   ├── storage.js          Storage management
│   ├── conversation-manager.js
│   ├── context-engine.js
│   └── rag.js              Document processing
├── conversations/          Your saved chats (JSON files)
├── models/                 Model configurations
├── ollama/                 AI binaries and models
│   ├── bin/ollama          Ollama executable
│   ├── models/             Model files (~14 GB)
│   └── logs/               Server logs
└── logs/                   Application logs
```

---

## 🌐 macOS Auto-Open (Optional)

macOS blocks auto-execution for security, but you can set up folder auto-open:

### Method 1: Finder Auto-Open

1. Select "PORTABLELLM" drive in Finder
2. Press Cmd+I (Get Info)
3. Check: "Open folder in Finder" (if available)
4. Eject and re-plug USB
5. Finder opens automatically, then double-click `START_HERE.command`

### Method 2: Login Item

1. System Settings → General → Login Items
2. Click "+" under "Open at Login"
3. Select `START_HERE.command` from USB

> Note: This runs on every login, not just when USB is plugged in

### Why Doesn't It Auto-Run?

macOS security prevents external drives from running code automatically (protects against malware). This is intentional and cannot be bypassed. The best approach is visible launcher files with clear names.

---

## 📊 System Information

- **Drive**: Vansuny 256GB USB (1000 MB/s write, 900 MB/s read)
- **Ollama Version**: 0.13.5
- **Platform**: macOS (optimized for Apple Silicon)
- **Models**: 10 total (5 base + 5 custom specialized)
- **Storage Used**: ~14 GB
- **Available**: ~242 GB

---

## 🎉 What's Included

✨ **5 Specialized AI Models** - Each optimized for specific tasks
✨ **Conversation History** - Full ChatGPT/Claude-style interface with sidebar
✨ **USB + Cloud Storage** - Dual storage for reliability and portability
✨ **Context Awareness** - AI remembers previous conversations
✨ **Document Processing** - Upload PDFs and documents for analysis
✨ **Auto-Save** - Never lose a conversation
✨ **Search** - Find past conversations instantly
✨ **Completely Offline** - No internet required, full privacy

---

## 🌐 Resources

- **Ollama Docs**: https://github.com/ollama/ollama
- **Model Library**: https://ollama.com/library
- **API Reference**: https://github.com/ollama/ollama/blob/main/docs/api.md

---

**Setup Date**: December 2024  
**Status**: ✅ Fully Functional

**Enjoy your portable AI toolkit!** 🚀

---

## 📄 License & Credits

- Ollama: Apache 2.0 License
- Models: Individual licenses (see model cards)
- This toolkit: Created for portable, private AI usage
