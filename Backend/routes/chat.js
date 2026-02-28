import express from 'express';
import { protect } from './auth.js';
import ChatSession from '../models/ChatSession.js';
import { generateRuleBasedResponse, generateEmbedding, semanticSearch } from '../utils/embeddings.js';
import Document from '../models/Document.js';

const router = express.Router();

/**
 * POST /api/chat/session
 * Create a new chat session
 */
router.post('/session', protect, async (req, res) => {
  try {
    const { title, mode } = req.body;
    const session = await ChatSession.create({
      userId: req.user._id,
      title: title || 'New Chat',
      mode: mode || 'general',
      messages: []
    });
    res.json({ session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/chat/sessions
 * Get all user chat sessions
 */
router.get('/sessions', protect, async (req, res) => {
  try {
    const sessions = await ChatSession.find({ userId: req.user._id })
      .select('title mode createdAt updatedAt')
      .sort({ updatedAt: -1 });
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/chat/session/:id
 * Get a specific chat session with messages
 */
router.get('/session/:id', protect, async (req, res) => {
  try {
    const session = await ChatSession.findOne({
      _id: req.params.id,
      userId: req.user._id
    });
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json({ session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/chat/message
 * Send a message and get AI response
 * Supports: general, rag, semantic modes
 */
router.post('/message', protect, async (req, res) => {
  try {
    const { sessionId, message, mode = 'general' } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    let session;
    if (sessionId) {
      session = await ChatSession.findOne({ _id: sessionId, userId: req.user._id });
    }
    if (!session) {
      session = await ChatSession.create({
        userId: req.user._id,
        title: message.substring(0, 50),
        mode,
        messages: []
      });
    }

    // Add user message
    session.messages.push({ role: 'user', content: message });

    let aiResponse = '';
    let metadata = {};

    // ─── Mode: RAG (Retrieval Augmented Generation) ───────────────────────────
    if (mode === 'rag') {
      const documents = await Document.find({ userId: req.user._id });
      
      if (!documents.length) {
        aiResponse = '⚠️ No documents found. Please upload documents first in the RAG section.';
      } else {
        const queryEmbedding = await generateEmbedding(message);
        const allChunks = [];
        for (const doc of documents) {
          for (const chunk of doc.chunks) {
            allChunks.push({ ...chunk.toObject(), documentTitle: doc.title });
          }
        }
        const relevant = semanticSearch(queryEmbedding, allChunks, 3);
        
        if (relevant.length > 0) {
          const context = relevant.map(c => c.text).join('\n\n');
          aiResponse = `📚 **RAG Answer** (from your documents):\n\n${context}\n\n---\n*Sources: ${relevant.map(c => c.documentTitle).join(', ')}*`;
          metadata.sources = relevant.map(c => ({ title: c.documentTitle, score: c.score }));
        } else {
          aiResponse = 'No relevant content found in your documents for this query.';
        }
      }
    }
    // ─── Mode: Semantic Search ────────────────────────────────────────────────
    else if (mode === 'semantic') {
      const documents = await Document.find({ userId: req.user._id });
      
      if (!documents.length) {
        aiResponse = '⚠️ No documents found. Please upload documents first.';
      } else {
        const queryEmbedding = await generateEmbedding(message);
        const allChunks = [];
        for (const doc of documents) {
          for (const chunk of doc.chunks) {
            allChunks.push({ ...chunk.toObject(), documentTitle: doc.title });
          }
        }
        const results = semanticSearch(queryEmbedding, allChunks, 5);
        
        aiResponse = `🔍 **Semantic Search Results** for: "${message}"\n\n`;
        results.forEach((r, i) => {
          aiResponse += `**${i + 1}. [${Math.round(r.score * 100)}% match]** from *${r.documentTitle}*\n${r.text.substring(0, 300)}...\n\n`;
        });
        metadata.searchResults = results;
      }
    }
    // ─── Mode: General (Rule-based fallback) ──────────────────────────────────
    else {
      aiResponse = generateRuleBasedResponse(message, null);
    }

    // Add assistant message
    session.messages.push({ role: 'assistant', content: aiResponse, metadata });
    
    // Auto-generate title from first message
    if (session.messages.length === 2) {
      session.title = message.substring(0, 60);
    }

    await session.save();

    res.json({
      sessionId: session._id,
      response: aiResponse,
      metadata,
      mode
    });

  } catch (err) {
    console.error('Chat Error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/chat/session/:id
 */
router.delete('/session/:id', protect, async (req, res) => {
  try {
    await ChatSession.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;