/**
 * Portable RAG Engine
 * A lightweight, browser-based Retrieval Augmented Generation system.
 * Zero external dependencies (besides pdf.js for PDFs).
 */

class RagEngine {
    constructor() {
        this.chunks = []; // Store all document chunks { text: "", filename: "" }
        this.isProcessing = false;
        
        // Configure PDF.js worker
        if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdfjs/pdf.worker.min.js';
        }
    }

    /**
     * Ingest a file (PDF or Text)
     * @param {File} file 
     * @returns {Promise<string>} Status message
     */
    async ingest(file) {
        this.isProcessing = true;
        let text = "";

        try {
            if (file.type === 'application/pdf') {
                text = await this.readPdf(file);
            } else {
                text = await this.readText(file);
            }

            // Chunk the text
            const newChunks = this.chunkText(text, 1000, 200, file.name); // 1000 char chunks, 200 overlap
            this.chunks = [...this.chunks, ...newChunks];
            
            console.log(`Ingested ${file.name}: ${newChunks.length} chunks created.`);
            return `Parsed ${file.name} (${newChunks.length} segments)`;
        } catch (e) {
            console.error("Ingestion failed", e);
            throw e;
        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Retrieve relevant chunks for a query
     * Uses simple keyword density + token overlap (Jaccard-ish)
     */
    retrieve(query, limit = 3) {
        if (this.chunks.length === 0) return [];

        const queryTokens = this.tokenize(query);
        
        // Score each chunk
        const scored = this.chunks.map(chunk => {
            const chunkTokens = this.tokenize(chunk.text);
            const score = this.calculateScore(queryTokens, chunkTokens);
            return { ...chunk, score };
        });

        // Sort by score desc and take top N
        return scored
            .filter(c => c.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }

    /**
     * Clear all memory
     */
    clear() {
        this.chunks = [];
    }

    // --- Helpers ---

    readText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsText(file);
        });
    }

    async readPdf(file) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = "";

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const strings = content.items.map(item => item.str);
            fullText += strings.join(" ") + "\n";
        }
        return fullText;
    }

    chunkText(text, size = 1000, overlap = 200, filename) {
        const chunks = [];
        let i = 0;
        
        while (i < text.length) {
            const end = Math.min(i + size, text.length);
            chunks.push({
                text: text.slice(i, end),
                filename: filename,
                id: Math.random().toString(36).substring(7)
            });
            
            if (end === text.length) break;
            i += (size - overlap);
        }
        return chunks;
    }

    tokenize(text) {
        return text.toLowerCase()
            .replace(/[^\w\s]/g, '') // Remove punctuation
            .split(/\s+/)
            .filter(w => w.length > 2); // Ignore tiny words
    }

    calculateScore(queryToks, docToks) {
        if (!queryToks.length || !docToks.length) return 0;
        
        let matches = 0;
        const docSet = new Set(docToks);
        
        queryToks.forEach(t => {
            if (docSet.has(t)) matches++;
        });

        return matches / queryToks.length; // Simple overlap ratio
    }
}
