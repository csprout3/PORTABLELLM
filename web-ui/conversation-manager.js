/**
 * ConversationManager - Manages conversation lifecycle and state
 */

class ConversationManager {
    constructor(storage) {
        this.storage = storage;
        this.activeConversation = null;
        this.conversations = [];
        this.listeners = [];
    }

    /**
     * Initialize the manager and load conversations
     */
    async initialize() {
        await this.storage.initialize();
        await this.loadConversations();
        
        // Create a default conversation if none exist
        if (this.conversations.length === 0) {
            await this.createNewConversation();
        } else {
            // Load the most recent conversation
            this.activeConversation = this.conversations[0];
        }
        
        this.notifyListeners();
    }

    /**
     * Load all conversations from storage
     */
    async loadConversations() {
        const list = await this.storage.listConversations();
        this.conversations = list;
    }

    /**
     * Create a new conversation
     * @param {string} model - The model to use (default: 'parser')
     * @returns {Promise<Object>}
     */
    async createNewConversation(model = 'parser') {
        const conversation = {
            id: `conv_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            title: 'New Conversation',
            model: model,
            created_at: Date.now(),
            updated_at: Date.now(),
            messages: []
        };

        // Save to storage
        await this.storage.saveConversation(conversation);
        
        // Add to local list
        this.conversations.unshift({
            id: conversation.id,
            title: conversation.title,
            model: conversation.model,
            created_at: conversation.created_at,
            updated_at: conversation.updated_at,
            messageCount: 0
        });
        
        // Set as active
        this.activeConversation = conversation;
        this.notifyListeners();
        
        return conversation;
    }

    /**
     * Load a conversation by ID
     * @param {string} conversationId
     */
    async loadConversation(conversationId) {
        const conversation = await this.storage.loadConversation(conversationId);
        if (conversation) {
            this.activeConversation = conversation;
            this.notifyListeners();
            return conversation;
        }
        return null;
    }

    /**
     * Add a message to the active conversation
     * @param {string} role - 'user' or 'assistant'
     * @param {string} content - Message content
     */
    async addMessage(role, content) {
        if (!this.activeConversation) {
            await this.createNewConversation();
        }

        const message = {
            role: role,
            content: content,
            timestamp: Date.now()
        };

        this.activeConversation.messages.push(message);
        this.activeConversation.updated_at = Date.now();
        
        // Save to storage
        await this.storage.saveConversation(this.activeConversation);
        
        // Update conversation list metadata
        const convMeta = this.conversations.find(c => c.id === this.activeConversation.id);
        if (convMeta) {
            convMeta.updated_at = this.activeConversation.updated_at;
            convMeta.messageCount = this.activeConversation.messages.length;
        }
        
        this.notifyListeners();
    }

    /**
     * Update the title of the active conversation
     * @param {string} title
     */
    async updateTitle(title) {
        if (!this.activeConversation) return;

        this.activeConversation.title = title;
        this.activeConversation.updated_at = Date.now();
        
        // Save to storage
        await this.storage.saveConversation(this.activeConversation);
        
        // Update conversation list metadata
        const convMeta = this.conversations.find(c => c.id === this.activeConversation.id);
        if (convMeta) {
            convMeta.title = title;
            convMeta.updated_at = this.activeConversation.updated_at;
        }
        
        this.notifyListeners();
    }

    /**
     * Generate a title for the active conversation using AI
     * @param {string} model - The model to use for generation
     */
    async generateTitle(model = 'reasoning') {
        if (!this.activeConversation || this.activeConversation.messages.length < 2) {
            return;
        }

        // Don't regenerate if already has a custom title
        if (this.activeConversation.title !== 'New Conversation') {
            return;
        }

        try {
            const messages = this.activeConversation.messages.slice(0, 4);
            const conversationSummary = messages
                .map(m => `${m.role}: ${m.content.substring(0, 100)}`)
                .join('\n');

            const titlePrompt = `Generate a brief 3-5 word title for this conversation. Only respond with the title, nothing else:\n\n${conversationSummary}`;

            const response = await fetch('http://localhost:11434/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: model,
                    prompt: titlePrompt,
                    stream: false
                })
            });

            if (response.ok) {
                const data = await response.json();
                const title = data.response.trim().replace(/^["']|["']$/g, '').substring(0, 60);
                
                if (title && title.length > 0) {
                    await this.updateTitle(title);
                }
            }
        } catch (err) {
            console.error('Failed to generate title:', err);
        }
    }

    /**
     * Delete a conversation
     * @param {string} conversationId
     */
    async deleteConversation(conversationId) {
        await this.storage.deleteConversation(conversationId);
        
        // Remove from local list
        this.conversations = this.conversations.filter(c => c.id !== conversationId);
        
        // If active conversation was deleted, create a new one
        if (this.activeConversation && this.activeConversation.id === conversationId) {
            if (this.conversations.length > 0) {
                await this.loadConversation(this.conversations[0].id);
            } else {
                await this.createNewConversation();
            }
        }
        
        this.notifyListeners();
    }

    /**
     * Switch to a different conversation
     * @param {string} conversationId
     */
    async switchConversation(conversationId) {
        await this.loadConversation(conversationId);
    }

    /**
     * Get the active conversation
     * @returns {Object|null}
     */
    getActiveConversation() {
        return this.activeConversation;
    }

    /**
     * Get all conversation summaries
     * @returns {Array}
     */
    getConversations() {
        return this.conversations;
    }

    /**
     * Search conversations by title
     * @param {string} query
     * @returns {Array}
     */
    searchConversations(query) {
        if (!query || query.trim() === '') {
            return this.conversations;
        }

        const lowerQuery = query.toLowerCase();
        return this.conversations.filter(conv => 
            conv.title.toLowerCase().includes(lowerQuery)
        );
    }

    /**
     * Register a listener for conversation changes
     * @param {Function} callback
     */
    addListener(callback) {
        this.listeners.push(callback);
    }

    /**
     * Notify all listeners of changes
     */
    notifyListeners() {
        this.listeners.forEach(callback => {
            try {
                callback({
                    activeConversation: this.activeConversation,
                    conversations: this.conversations
                });
            } catch (err) {
                console.error('Listener error:', err);
            }
        });
    }

    /**
     * Change the model for the active conversation
     * @param {string} model
     */
    async changeModel(model) {
        if (!this.activeConversation) return;

        this.activeConversation.model = model;
        this.activeConversation.updated_at = Date.now();
        
        await this.storage.saveConversation(this.activeConversation);
        
        const convMeta = this.conversations.find(c => c.id === this.activeConversation.id);
        if (convMeta) {
            convMeta.model = model;
        }
        
        this.notifyListeners();
    }
}

