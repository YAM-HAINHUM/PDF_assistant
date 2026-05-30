import dotenv from 'dotenv';
import chromaClient from '../config/chroma.js';

dotenv.config();

const COLLECTION_NAME = 'pdf_rag_collection';
const EMBEDDING_DIM = 384;

// Local embedding using simple hash-based vector (no API key needed)
export const getEmbedding = (text) => {
    const vec = new Array(EMBEDDING_DIM).fill(0);
    const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
    words.forEach((word) => {
        let h = 5381;
        for (let i = 0; i < word.length; i++) {
            h = ((h << 5) + h) ^ word.charCodeAt(i);
            h = h >>> 0;
        }
        const idx = h % EMBEDDING_DIM;
        vec[idx] += 1;
    });
    // Normalize
    const mag = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
    return vec.map(v => v / mag);
};

export const getOrCreateCollection = async () => {
    try {
        return await chromaClient.getOrCreateCollection({ name: COLLECTION_NAME });
    } catch (error) {
        console.error('ChromaDB not available:', error.message);
        return null;
    }
};

export const storeDocumentChunks = async (documentId, documentName, chunks, extraMetadata = {}) => {
    try {
        const collection = await getOrCreateCollection();
        if (!collection) return false;

        const ids = chunks.map((_, i) => `${documentId}_chunk_${i}`);
        const embeddings = chunks.map(text => getEmbedding(text));
        const metadatas = chunks.map(() => ({
            documentId: documentId.toString(),
            documentName,
            fileName: extraMetadata.fileName || documentName,
            pageNumber: (extraMetadata.pageNumber || 1).toString(),
            uploadTime: extraMetadata.uploadTime || new Date().toISOString()
        }));

        await collection.add({ ids, embeddings, metadatas, documents: chunks });
        console.log(`Stored ${chunks.length} chunks for ${documentName}`);
        return true;
    } catch (error) {
        console.error('Error storing chunks:', error.message);
        return false;
    }
};

export const searchSimilarChunks = async (queryText, limit = 5) => {
    try {
        const collection = await getOrCreateCollection();
        if (!collection) return [];

        const queryEmbedding = getEmbedding(queryText);
        const results = await collection.query({
            queryEmbeddings: [queryEmbedding],
            nResults: limit,
        });

        if (!results.ids[0] || results.ids[0].length === 0) return [];

        return results.ids[0].map((id, i) => ({
            id,
            documentId: results.metadatas[0][i].documentId,
            documentName: results.metadatas[0][i].documentName,
            pageNumber: results.metadatas[0][i].pageNumber || 1,
            text: results.documents[0][i],
            distance: results.distances[0][i],
            confidence: Math.max(0, 100 - (results.distances[0][i] * 50)).toFixed(1)
        }));
    } catch (error) {
        console.error('ChromaDB search error:', error.message);
        return [];
    }
};

export const deleteDocumentChunks = async (documentId) => {
    try {
        const collection = await getOrCreateCollection();
        if (!collection) return false;
        await collection.delete({ where: { documentId: documentId.toString() } });
        return true;
    } catch (error) {
        console.error('Error deleting chunks:', error.message);
        return false;
    }
};
