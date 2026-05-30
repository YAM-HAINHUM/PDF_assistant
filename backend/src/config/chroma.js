import { ChromaClient } from 'chromadb';
import dotenv from 'dotenv';

dotenv.config();

const chromaUrl = process.env.CHROMA_URL || 'http://localhost:8000';

const chromaClient = new ChromaClient({
    path: chromaUrl
});

export const initChroma = async () => {
    try {
        await chromaClient.heartbeat();
        console.log(`ChromaDB Connected: ${chromaUrl}`);
        return chromaClient;
    } catch (error) {
        console.error('ChromaDB Connection Error:', error.message);
        console.warn('Is ChromaDB running? Ensure you have started it via Docker or chroma run');
        return chromaClient; // Return anyway, methods will fail gracefully later
    }
};

export default chromaClient;
