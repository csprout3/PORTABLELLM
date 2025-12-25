/**
 * FileStorage - Handles conversation persistence to filesystem
 * Uses USB server (Python bridge) for USB storage + localStorage for resilience
 */

class FileStorage {
    constructor() {
        this.basePath = '/Volumes/PORTABLELLM/conversations/';
        this.usbServerUrl = 'http://localhost:11435';
        this.usbAvailable = false;
        this.syncInProgress = false;
    }

    /**
     * Initialize storage and check USB server availability
     * @returns {Promise<boolean>}
     */
    async initialize() {
        try {
            // Check if USB storage server is available
            const response = await fetch(`${this.usbServerUrl}/ping`, {
                method: 'GET',
                signal: AbortSignal.timeout(2000)
            });
            this.usbAvailable = response.ok;
            
            if (this.usbAvailable) {
                console.log('✅ USB storage server connected');
                // Sync localStorage with USB on startup
                await this.syncWithUSB();
            } else {
                console.warn('⚠️ USB storage server not available, using localStorage only');
            }
            
            return true;
        } catch (err) {
            this.usbAvailable = false;
            console.warn('⚠️ USB storage server not available, using localStorage only');
            return false;
        }
    }

    /**
     * Sync conversations between localStorage and USB
     * @returns {Promise<void>}
     */
    async syncWithUSB() {
        if (this.syncInProgress) return;
        this.syncInProgress = true;
        
        try {
            // Get conversations from USB
            const usbResponse = await fetch(`${this.usbServerUrl}/list`);
            const usbConversations = await usbResponse.json();
            
            // Get conversations from localStorage
            const localIndex = this.getConversationIndex();
            
            // Build maps for easier comparison
            const usbMap = new Map();
            usbConversations.forEach(conv => {
                usbMap.set(conv.id, conv);
            });
            
            const localMap = new Map();
            for (const id of localIndex) {
                const key = `conv_${id}`;
                const data = localStorage.getItem(key);
                if (data) {
                    const conv = JSON.parse(data);
                    localMap.set(id, conv);
                }
            }
            
            // Upload localStorage-only conversations to USB
            for (const [id, conv] of localMap.entries()) {
                if (!usbMap.has(id)) {
                    console.log(`📤 Uploading ${id} to USB`);
                    await this.saveToUSB(conv);
                } else {
                    // Check if local is newer
                    const usbConv = usbMap.get(id);
                    if (conv.updated_at > usbConv.updated_at) {
                        console.log(`📤 Updating ${id} on USB (local is newer)`);
                        await this.saveToUSB(conv);
                    }
                }
            }
            
            // Download USB-only conversations to localStorage
            for (const [id, usbMeta] of usbMap.entries()) {
                if (!localMap.has(id)) {
                    console.log(`📥 Downloading ${id} from USB`);
                    const fullConv = await this.loadFromUSB(id);
                    if (fullConv) {
                        const key = `conv_${id}`;
                        localStorage.setItem(key, JSON.stringify(fullConv));
                        if (!localIndex.includes(id)) {
                            localIndex.push(id);
                        }
                    }
                } else {
                    // Check if USB is newer
                    const localConv = localMap.get(id);
                    if (usbMeta.updated_at > localConv.updated_at) {
                        console.log(`📥 Updating ${id} from USB (USB is newer)`);
                        const fullConv = await this.loadFromUSB(id);
                        if (fullConv) {
                            const key = `conv_${id}`;
                            localStorage.setItem(key, JSON.stringify(fullConv));
                        }
                    }
                }
            }
            
            // Update local index
            localStorage.setItem('conv_index', JSON.stringify(localIndex));
            
            console.log('✅ Sync completed');
        } catch (err) {
            console.error('Sync failed:', err);
        } finally {
            this.syncInProgress = false;
        }
    }

    /**
     * Save conversation to USB server
     * @param {Object} conversation
     * @returns {Promise<boolean>}
     */
    async saveToUSB(conversation) {
        try {
            const response = await fetch(`${this.usbServerUrl}/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(conversation)
            });
            return response.ok;
        } catch (err) {
            console.error('USB save failed:', err);
            return false;
        }
    }

    /**
     * Load conversation from USB server
     * @param {string} conversationId
     * @returns {Promise<Object|null>}
     */
    async loadFromUSB(conversationId) {
        try {
            const response = await fetch(`${this.usbServerUrl}/load/${conversationId}`);
            if (response.ok) {
                return await response.json();
            }
            return null;
        } catch (err) {
            console.error('USB load failed:', err);
            return null;
        }
    }

    /**
     * Get storage status
     * @returns {Object}
     */
    getStatus() {
        return {
            usbAvailable: this.usbAvailable,
            storageType: this.usbAvailable ? 'USB + localStorage' : 'localStorage only'
        };
    }

    /**
     * Save a conversation (dual write to localStorage + USB)
     * @param {Object} conversation - Conversation object
     * @returns {Promise<boolean>}
     */
    async saveConversation(conversation) {
        try {
            const content = JSON.stringify(conversation, null, 2);
            
            // Always save to localStorage first (immediate, guaranteed)
            const key = `conv_${conversation.id}`;
            localStorage.setItem(key, content);
            
            // Update conversation index
            const index = this.getConversationIndex();
            if (!index.includes(conversation.id)) {
                index.push(conversation.id);
                localStorage.setItem('conv_index', JSON.stringify(index));
            }
            
            // Save to USB in background (best effort)
            if (this.usbAvailable) {
                this.saveToUSB(conversation).catch(err => {
                    console.warn('Background USB save failed:', err);
                });
            }
            
            return true;
        } catch (err) {
            console.error('Failed to save conversation:', err);
            return false;
        }
    }

    /**
     * Load a conversation by ID (try USB first, fallback to localStorage)
     * @param {string} conversationId
     * @returns {Promise<Object|null>}
     */
    async loadConversation(conversationId) {
        try {
            // Try USB first if available
            if (this.usbAvailable) {
                const usbConv = await this.loadFromUSB(conversationId);
                if (usbConv) {
                    // Cache in localStorage
                    const key = `conv_${conversationId}`;
                    localStorage.setItem(key, JSON.stringify(usbConv));
                    return usbConv;
                }
            }
            
            // Fallback to localStorage
            const key = `conv_${conversationId}`;
            const content = localStorage.getItem(key);
            return content ? JSON.parse(content) : null;
        } catch (err) {
            console.error('Failed to load conversation:', err);
            return null;
        }
    }

    /**
     * Get list of all conversations (merged from USB + localStorage)
     * @returns {Promise<Array>}
     */
    async listConversations() {
        try {
            const conversationsMap = new Map();
            
            // Get from localStorage first
            const index = this.getConversationIndex();
            for (const id of index) {
                const key = `conv_${id}`;
                const content = localStorage.getItem(key);
                if (content) {
                    const conv = JSON.parse(content);
                    conversationsMap.set(id, {
                        id: conv.id,
                        title: conv.title,
                        model: conv.model,
                        created_at: conv.created_at,
                        updated_at: conv.updated_at,
                        messageCount: conv.messages ? conv.messages.length : 0
                    });
                }
            }
            
            // Merge with USB if available
            if (this.usbAvailable) {
                try {
                    const response = await fetch(`${this.usbServerUrl}/list`);
                    if (response.ok) {
                        const usbConversations = await response.json();
                        for (const usbConv of usbConversations) {
                            const existingConv = conversationsMap.get(usbConv.id);
                            if (!existingConv || usbConv.updated_at > existingConv.updated_at) {
                                conversationsMap.set(usbConv.id, usbConv);
                            }
                        }
                    }
                } catch (err) {
                    console.warn('Failed to get USB conversations, using localStorage only');
                }
            }
            
            // Convert map to array and sort
            const conversations = Array.from(conversationsMap.values());
            return conversations.sort((a, b) => b.updated_at - a.updated_at);
        } catch (err) {
            console.error('Failed to list conversations:', err);
            return [];
        }
    }

    /**
     * Delete a conversation (from both USB and localStorage)
     * @param {string} conversationId
     * @returns {Promise<boolean>}
     */
    async deleteConversation(conversationId) {
        try {
            // Delete from localStorage
            const key = `conv_${conversationId}`;
            localStorage.removeItem(key);
            
            // Update index
            const index = this.getConversationIndex();
            const newIndex = index.filter(id => id !== conversationId);
            localStorage.setItem('conv_index', JSON.stringify(newIndex));
            
            // Delete from USB if available
            if (this.usbAvailable) {
                try {
                    await fetch(`${this.usbServerUrl}/delete/${conversationId}`, {
                        method: 'DELETE'
                    });
                } catch (err) {
                    console.warn('USB delete failed:', err);
                }
            }
            
            return true;
        } catch (err) {
            console.error('Failed to delete conversation:', err);
            return false;
        }
    }

    /**
     * Get conversation index from localStorage
     * @returns {Array<string>}
     */
    getConversationIndex() {
        const index = localStorage.getItem('conv_index');
        return index ? JSON.parse(index) : [];
    }

    /**
     * Load all conversations (full data)
     * @returns {Promise<Array>}
     */
    async loadAllConversations() {
        try {
            const list = await this.listConversations();
            const conversations = [];
            
            for (const meta of list) {
                const conv = await this.loadConversation(meta.id);
                if (conv) {
                    conversations.push(conv);
                }
            }
            
            return conversations;
        } catch (err) {
            console.error('Failed to load all conversations:', err);
            return [];
        }
    }
}

