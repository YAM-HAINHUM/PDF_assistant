import Groq from 'groq-sdk';
import { searchSimilarChunks } from './embeddingService.js';
import dotenv from 'dotenv';

dotenv.config();

export const generateRAGResponse = async (query, history = [], modelOption = 'llama3-8b-8192') => {
    // Step 1: get context chunks (never throws)
    const relevantChunks = await searchSimilarChunks(query, 6);
    console.log(`[RAG] Found ${relevantChunks.length} chunks for: "${query}"`);

    let contextString = '';
    const sources = [];
    relevantChunks.forEach((chunk) => {
        contextString += `Source: ${chunk.documentName} Page ${chunk.pageNumber}\n${chunk.text}\n\n`;
        sources.push({
            documentName: chunk.documentName,
            pageNumber: chunk.pageNumber,
            textSnippet: chunk.text.substring(0, 100) + '...',
            confidence: chunk.confidence
        });
    });

    const historyMessages = history.map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
    }));

    const systemPrompt = `You are an intelligent document assistant.
Answer using the provided context. If the answer is not in the context, say: "I could not find this information in the uploaded documents."

Context:
${contextString || 'No documents uploaded yet. Answer from general knowledge.'}`;

    const validModels = ['llama3-8b-8192', 'llama3-70b-8192', 'mixtral-8x7b-32768'];
    const targetModel = validModels.includes(modelOption) ? modelOption : 'llama3-8b-8192';

    // Step 2: call Groq — catch every possible error
    try {
        const key = process.env.GROQ_API_KEY;
        if (!key || key.includes('PASTE') || key.length < 20) {
            return {
                answer: '⚠️ No valid GROQ_API_KEY found in .env\n\nGet a **free** key in 30 seconds:\n1. Go to https://console.groq.com\n2. Sign up → API Keys → Create Key\n3. Paste it in `backend/.env` as `GROQ_API_KEY=gsk_...`\n4. Restart the backend',
                sources: []
            };
        }

        const groq = new Groq({ apiKey: key });
        const response = await groq.chat.completions.create({
            model: targetModel,
            messages: [
                { role: 'system', content: systemPrompt },
                ...historyMessages,
                { role: 'user', content: query }
            ],
            temperature: 0.7,
            max_tokens: 1024,
        });

        return {
            answer: response.choices[0].message.content,
            sources,
        };

    } catch (error) {
        console.error('[RAG] Groq error:', error.status, error.message?.substring(0, 150));
        if (error.status === 401) {
            return {
                answer: '⚠️ **Invalid GROQ_API_KEY** (401 Unauthorized)\n\nGet a free key at: https://console.groq.com\nThen update `GROQ_API_KEY` in `backend/.env` and restart.',
                sources: []
            };
        }
        if (error.status === 429) {
            return { answer: '⚠️ Rate limit hit. Please wait a moment and try again.', sources: [] };
        }
        return { answer: `⚠️ AI error: ${error.message}`, sources: [] };
    }
};
