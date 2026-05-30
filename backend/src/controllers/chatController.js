import ChatSession from '../models/ChatSession.js';
import { generateRAGResponse } from '../services/ragService.js';

export const handleChat = async (req, res) => {
    try {
        const { message, sessionId, modelOption } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        let session;
        if (sessionId) {
            session = await ChatSession.findById(sessionId);
        }

        if (!session) {
            session = new ChatSession({
                title: message.substring(0, 30) + (message.length > 30 ? '...' : ''),
                messages: []
            });
        }

        // Prepare history for LLM
        const history = session.messages.map(msg => ({
            role: msg.role,
            content: msg.content
        }));

        // Call RAG Service — never throws, always returns answer
        const { answer, sources } = await generateRAGResponse(message, history, modelOption);

        // Save to session
        session.messages.push({ role: 'user', content: message });
        session.messages.push({ role: 'assistant', content: answer, sources });
        await session.save();

        res.status(200).json({ sessionId: session._id, answer, sources });

    } catch (error) {
        console.error('Chat Error:', error);
        // Never return 500 — return a friendly message
        res.status(200).json({
            answer: `⚠️ Server error: ${error.message}`,
            sources: [],
            sessionId: null
        });
    }
};

export const getChatHistory = async (req, res) => {
    try {
        const { id } = req.params;
        const session = await ChatSession.findById(id);
        if (!session) {
            return res.status(404).json({ error: 'Chat session not found' });
        }
        res.status(200).json(session);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch chat history' });
    }
};

export const getAllSessions = async (req, res) => {
    try {
        const sessions = await ChatSession.find().select('title updatedAt').sort({ updatedAt: -1 });
        res.status(200).json(sessions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch chat sessions' });
    }
};

export const clearChatHistory = async (req, res) => {
    try {
        const { id } = req.params;
        const session = await ChatSession.findById(id);
        if (!session) {
            return res.status(404).json({ error: 'Chat session not found' });
        }
        await ChatSession.findByIdAndDelete(id);
        res.status(200).json({ message: 'Chat history cleared' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to clear chat history' });
    }
};
