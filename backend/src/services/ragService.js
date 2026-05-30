import { GoogleGenAI } from '@google/genai';
import { searchSimilarChunks } from './embeddingService.js';
import dotenv from 'dotenv';

dotenv.config();

export const generateRAGResponse = async (query, history = [], modelOption = 'gemini-2.0-flash') => {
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

    const systemPrompt = `You are an intelligent document assistant.
Answer using the provided context. If the answer is not in the context, say: "I could not find this information in the uploaded documents."

Context:
${contextString || 'No documents uploaded yet. Answer from general knowledge.'}`;

    const historyText = history.map(m => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`).join('\n');
    const fullPrompt = `${systemPrompt}\n\n${historyText ? historyText + '\n' : ''}User: ${query}\nAssistant:`;

    try {
        const key = process.env.GEMINI_API_KEY;
        if (!key || key.length < 10) {
            return { answer: '⚠️ No valid GEMINI_API_KEY found in .env', sources: [] };
        }

        const ai = new GoogleGenAI({ apiKey: key });
        const response = await ai.models.generateContent({
            model: modelOption,
            contents: fullPrompt,
        });

        return { answer: response.text, sources };

    } catch (error) {
        console.error('[RAG] Gemini error:', error.message?.substring(0, 150));
        if (error.status === 429) {
            return { answer: '⚠️ Rate limit hit. Please wait a moment and try again.', sources: [] };
        }
        return { answer: `⚠️ AI error: ${error.message}`, sources: [] };
    }
};
