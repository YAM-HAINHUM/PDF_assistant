import path from 'path';
import fs from 'fs';
import Document from '../models/Document.js';
import { extractTextFromPDF, chunkText } from '../services/pdfService.js';
import { storeDocumentChunks, deleteDocumentChunks } from '../services/embeddingService.js';

export const uploadDocuments = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded.' });
        }

        const uploadedDocs = [];

        for (const file of req.files) {
            const newDoc = new Document({
                filename: file.filename,
                originalName: file.originalname,
                path: file.path,
                size: file.size,
                status: 'processing'
            });

            await newDoc.save();

            // Process asynchronously (or synchronously for simple wait)
            // Here we do it sequentially for safety, but could be parallelized
            try {
                const { text, numPages, usedOCR } = await extractTextFromPDF(file.path);
                
                newDoc.totalPages = numPages;
                newDoc.processedByOCR = usedOCR;

                if (text.length > 0) {
                    const chunks = await chunkText(text, 1000, 200);
                    
                    const metadata = {
                        fileName: file.originalname,
                        pageNumber: numPages, // Using total pages as a fallback since pdf-parse extracts all text together
                        uploadTime: new Date().toISOString()
                    };

                    await storeDocumentChunks(newDoc._id, newDoc.originalName, chunks, metadata);
                    newDoc.status = 'completed';
                } else {
                    newDoc.status = 'failed';
                    console.error(`No text could be extracted from ${file.originalname}`);
                }
            } catch (err) {
                newDoc.status = 'failed';
                console.error(`Error processing ${file.originalname}:`, err);
            }

            await newDoc.save();
            uploadedDocs.push(newDoc);
        }

        res.status(200).json({
            message: 'Documents processed successfully',
            documents: uploadedDocs
        });

    } catch (error) {
        console.error('Upload Error:', error);
        res.status(500).json({ error: 'Server error during upload.' });
    }
};

export const getDocuments = async (req, res) => {
    try {
        const docs = await Document.find().sort({ uploadDate: -1 });
        res.status(200).json(docs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch documents.' });
    }
};

export const deleteDocument = async (req, res) => {
    try {
        const { id } = req.params;
        const doc = await Document.findById(id);
        
        if (!doc) {
            return res.status(404).json({ error: 'Document not found.' });
        }

        // Delete file from disk
        if (fs.existsSync(doc.path)) {
            fs.unlinkSync(doc.path);
        }

        // We should also delete from ChromaDB
        await deleteDocumentChunks(id);
        
        await Document.findByIdAndDelete(id);
        res.status(200).json({ message: 'Document deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete document.' });
    }
};
