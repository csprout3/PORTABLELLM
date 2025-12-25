/**
 * ContextEngine - Manages conversation context and history injection
 */

class ContextEngine {
    constructor(storage) {
        this.storage = storage;
        this.contextWindowSize = 10; // Default: 10 messages
        this.enableContext = true;
    }

    /**
     * Set the context window size (number of past messages to include)
     * @param {number} size
     */
    setContextWindowSize(size) {
        this.contextWindowSize = Math.max(0, Math.min(50, size)); // Limit between 0-50
    }

    /**
     * Get the context window size
     * @returns {number}
     */
    getContextWindowSize() {
        return this.contextWindowSize;
    }

    /**
     * Enable or disable context injection
     * @param {boolean} enabled
     */
    setContextEnabled(enabled) {
        this.enableContext = enabled;
    }

    /**
     * Check if context is enabled
     * @returns {boolean}
     */
    isContextEnabled() {
        return this.enableContext;
    }

    /**
     * Retrieve recent messages from past conversations
     * @param {string} excludeConversationId - Current conversation to exclude
     * @returns {Promise<Array>}
     */
    async getRecentMessages(excludeConversationId = null) {
        if (!this.enableContext || this.contextWindowSize === 0) {
            return [];
        }

        try {
            const allConversations = await this.storage.loadAllConversations();
            
            // Filter out the current conversation
            const pastConversations = allConversations.filter(conv => 
                conv.id !== excludeConversationId && conv.messages && conv.messages.length > 0
            );

            // Collect all messages with metadata
            const allMessages = [];
            for (const conv of pastConversations) {
                for (const msg of conv.messages) {
                    allMessages.push({
                        ...msg,
                        conversationId: conv.id,
                        conversationTitle: conv.title
                    });
                }
            }

            // Sort by timestamp descending and take the N most recent
            const recentMessages = allMessages
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, this.contextWindowSize);

            // Reverse to get chronological order
            return recentMessages.reverse();
        } catch (err) {
            console.error('Failed to retrieve recent messages:', err);
            return [];
        }
    }

    /**
     * Format context messages for prompt injection
     * @param {Array} messages
     * @returns {string}
     */
    formatContextMessages(messages) {
        if (!messages || messages.length === 0) {
            return '';
        }

        const formattedMessages = messages.map(msg => {
            const roleLabel = msg.role === 'user' ? 'User' : 'Assistant';
            return `${roleLabel}: ${msg.content.substring(0, 200)}${msg.content.length > 200 ? '...' : ''}`;
        });

        return `PREVIOUS CONTEXT (from past conversations, for background only):\n${formattedMessages.join('\n')}\n\n`;
    }

    /**
     * Inject context into a user prompt
     * @param {string} userPrompt
     * @param {string} excludeConversationId
     * @returns {Promise<string>}
     */
    async injectContext(userPrompt, excludeConversationId = null) {
        if (!this.enableContext || this.contextWindowSize === 0) {
            return userPrompt;
        }

        const recentMessages = await this.getRecentMessages(excludeConversationId);
        
        if (recentMessages.length === 0) {
            return userPrompt;
        }

        const contextSection = this.formatContextMessages(recentMessages);
        return `${contextSection}CURRENT CONVERSATION:\nUser: ${userPrompt}`;
    }

    /**
     * Get context summary for UI display
     * @param {string} excludeConversationId
     * @returns {Promise<Object>}
     */
    async getContextSummary(excludeConversationId = null) {
        const messages = await this.getRecentMessages(excludeConversationId);
        
        return {
            enabled: this.enableContext,
            windowSize: this.contextWindowSize,
            messagesRetrieved: messages.length,
            conversations: [...new Set(messages.map(m => m.conversationTitle))].length
        };
    }

    /**
     * Get recent messages from current conversation for context
     * @param {Object} conversation
     * @param {number} limit
     * @returns {Array}
     */
    getCurrentConversationContext(conversation, limit = 5) {
        if (!conversation || !conversation.messages) {
            return [];
        }

        // Get the last N messages (excluding the one about to be sent)
        return conversation.messages.slice(-limit);
    }

    /**
     * Build full prompt with current conversation history and past context
     * @param {string} userPrompt
     * @param {Object} currentConversation
     * @param {number} currentContextLimit
     * @returns {Promise<string>}
     */
    async buildFullPrompt(userPrompt, currentConversation, currentContextLimit = 5) {
        let fullPrompt = '';

        // Add past conversation context if enabled
        if (this.enableContext && this.contextWindowSize > 0) {
            const pastMessages = await this.getRecentMessages(currentConversation?.id);
            if (pastMessages.length > 0) {
                fullPrompt += this.formatContextMessages(pastMessages);
            }
        }

        // Add current conversation context
        if (currentConversation && currentConversation.messages.length > 0) {
            const currentContext = this.getCurrentConversationContext(currentConversation, currentContextLimit);
            if (currentContext.length > 0) {
                fullPrompt += 'CURRENT CONVERSATION HISTORY:\n';
                currentContext.forEach(msg => {
                    const roleLabel = msg.role === 'user' ? 'User' : 'Assistant';
                    fullPrompt += `${roleLabel}: ${msg.content}\n`;
                });
                fullPrompt += '\n';
            }
        }

        // Add current user message
        fullPrompt += `CURRENT USER MESSAGE:\n${userPrompt}`;

        return fullPrompt;
    }
}

