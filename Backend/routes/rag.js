import express from 'express';
import multer from 'multer';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { protect } from './auth.js';
import Document from '../models/Document.js';
import {
  generateEmbedding,
  generateEmbeddings,
  semanticSearch,
  chunkText,
  answerFromContext
} from '../utils/embeddings.js';

const router = express.Router();
const __dirname = dirname(fileURLToPath(import.meta.url));

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: join(__dirname, '../uploads'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB

/**
 * POST /api/rag/upload
 * Upload a document (PDF or TXT) and generate embeddings
 */
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  try {
    let textContent = '';
    const file = req.file;

    if (!file && !req.body.text) {
      return res.status(400).json({ error: 'No file or text provided' });
    }

    // Handle text input
    if (req.body.text) {
      textContent = req.body.text;
    } else {
      // Read file content
      const fs = await import('fs');
      const fileBuffer = fs.readFileSync(file.path);

      if (file.mimetype === 'application/pdf') {
        const pdfParse = (await import('pdf-parse')).default;
        const pdfData = await pdfParse(fileBuffer);
        textContent = pdfData.text;
      } else {
        textContent = fileBuffer.toString('utf-8');
      }
    }

    console.log(`📄 Processing document: ${textContent.length} characters`);

    // Step 1: Chunk the text
    const rawChunks = chunkText(textContent, 500, 50);
    console.log(`🔪 Created ${rawChunks.length} chunks`);

    // Step 2: Generate embeddings for each chunk
    const chunkTexts = rawChunks.map(c => c.text);
    const embeddings = await generateEmbeddings(chunkTexts);

    // Step 3: Combine chunks with embeddings
    const chunks = rawChunks.map((chunk, i) => ({
      ...chunk,
      embedding: embeddings[i]
    }));

    // Step 4: Save to MongoDB
    const doc = await Document.create({
      userId: req.user._id,
      title: req.body.title || file?.originalname || 'Untitled Document',
      content: textContent,
      chunks,
      fileType: req.body.text ? 'manual' : (file.mimetype === 'application/pdf' ? 'pdf' : 'txt'),
      fileName: file?.originalname || 'manual-input'
    });

    res.json({
      success: true,
      document: {
        id: doc._id,
        title: doc.title,
        chunks: chunks.length,
        characters: textContent.length
      },
      message: `✅ Document processed: ${chunks.length} chunks with embeddings generated`
    });

  } catch (err) {
    console.error('RAG Upload Error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/rag/query
 * Perform RAG: semantic search + answer extraction
 */
router.post('/query', protect, async (req, res) => {
  try {
    const { question, topK = 3 } = req.body;
    if (!question) return res.status(400).json({ error: 'Question required' });

    // Step 1: Generate query embedding
    console.log(`🔍 RAG Query: "${question}"`);
    const queryEmbedding = await generateEmbedding(question);

    // Step 2: Get all user documents with chunks
    const documents = await Document.find({ userId: req.user._id });
    if (!documents.length) {
      return res.json({
        answer: 'No documents found. Please upload documents first.',
        sources: [],
        context: ''
      });
    }

    // Step 3: Flatten all chunks from all documents
    const allChunks = [];
    for (const doc of documents) {
      for (const chunk of doc.chunks) {
        allChunks.push({
          ...chunk.toObject(),
          documentTitle: doc.title,
          documentId: doc._id
        });
      }
    }

    // Step 4: Semantic search — find top-K relevant chunks
    const relevantChunks = semanticSearch(queryEmbedding, allChunks, topK);

    if (!relevantChunks.length) {
      return res.json({ answer: 'No relevant content found.', sources: [], context: '' });
    }

    // Step 5: Build context from top chunks
    const context = relevantChunks.map(c => c.text).join('\n\n---\n\n');

    // Step 6: Extract answer using QA model (Transformers.js)
    const qaResult = await answerFromContext(question, context);

    res.json({
      answer: qaResult.answer,
      confidence: Math.round(qaResult.score * 100),
      context,
      sources: relevantChunks.map(c => ({
        documentTitle: c.documentTitle,
        text: c.text.substring(0, 200) + '...',
        similarity: Math.round(c.score * 100)
      }))
    });

  } catch (err) {
    console.error('RAG Query Error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/rag/documents
 * Get all user documents
 */
router.get('/documents', protect, async (req, res) => {
  try {
    const docs = await Document.find({ userId: req.user._id })
      .select('title fileType fileName chunks createdAt')
      .lean();
    
    res.json({ documents: docs.map(d => ({ ...d, chunkCount: d.chunks.length })) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/rag/documents/:id
 * Delete a document
 */
router.delete('/documents/:id', protect, async (req, res) => {
  try {
    await Document.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;



