import express from 'express';
import { handleChat, getChatHistory, getAllSessions, clearChatHistory } from '../controllers/chatController.js';

const router = express.Router();

router.post('/', handleChat);
router.get('/sessions', getAllSessions);
router.get('/sessions/:id', getChatHistory);
router.delete('/sessions/:id', clearChatHistory);

export default router;
