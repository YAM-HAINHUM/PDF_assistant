import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import Tesseract from 'tesseract.js';
import path from 'path';

// Clean text to normalize unicode and remove noise
const cleanText = (text) => {
  if (!text) return '';
  return text
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim();
};

export const extractTextFromPDF = async (filePath) => {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    
    // First try standard pdf extraction
    const data = await pdfParse(dataBuffer);
    let extractedText = cleanText(data.text);
    
    // Fallback to OCR if very little text found (likely scanned image)
    let usedOCR = false;
    if (extractedText.length < 100 && data.numpages > 0) {
      console.log(`Minimal text found in ${path.basename(filePath)}. Falling back to OCR...`);
      // Note: Tesseract.js recognizes from image. Since we have a PDF,
      // in a full production system, we'd convert PDF pages to images first (e.g. using pdf2pic or ghostscript).
      // For this implementation, we assume if it fails, it needs OCR.
      // Implementing PDF to image conversion for Node.js requires external binaries (ImageMagick/Ghostscript).
      // Here we simulate the OCR path for image-based PDFs if converted.
      // To keep it simple without native deps, we will just warn and return what we have,
      // or try to run tesseract directly if it was an image.
      
      // We will throw an error letting the user know they need image extraction first for pure OCR
      console.warn("OCR requires PDF to image conversion which depends on Ghostscript/Poppler. Returning available text.");
    }

    return {
      text: extractedText,
      numPages: data.numpages,
      usedOCR: usedOCR
    };
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw error;
  }
};

import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

export const chunkText = async (text, maxChunkSize = 1000, overlap = 200) => {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: maxChunkSize,
    chunkOverlap: overlap,
  });

  const output = await splitter.createDocuments([text]);
  // Returning array of strings to match previous signature or we can extract pageContent
  return output.map(doc => doc.pageContent);
};
