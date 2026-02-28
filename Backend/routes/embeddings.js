import express from 'express';
import { protect } from './auth.js';
import { generateEmbedding, cosineSimilarity } from '../utils/embeddings.js';

const router = express.Router();

/**
 * POST /api/embeddings/generate
 * Generate embedding for a text (demo endpoint)
 */
router.post('/generate', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Text required' });

    console.log(`🧠 Generating embedding for: "${text.substring(0, 50)}..."`);
    const embedding = await generateEmbedding(text);

    res.json({
      text,
      embedding: embedding.slice(0, 10), // Show first 10 dimensions
      fullDimensions: embedding.length,
      message: `Generated ${embedding.length}-dimensional embedding vector`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/embeddings/similarity
 * Compare similarity between two texts
 */
router.post('/similarity', protect, async (req, res) => {
  try {
    const { text1, text2 } = req.body;
    if (!text1 || !text2) return res.status(400).json({ error: 'Both text1 and text2 required' });

    const [emb1, emb2] = await Promise.all([
      generateEmbedding(text1),
      generateEmbedding(text2)
    ]);

    const similarity = cosineSimilarity(emb1, emb2);

    res.json({
      text1,
      text2,
      similarity: Math.round(similarity * 100) / 100,
      similarityPercent: Math.round(similarity * 100),
      interpretation: similarity > 0.8 ? '🟢 Very Similar' :
                      similarity > 0.6 ? '🟡 Somewhat Similar' :
                      similarity > 0.4 ? '🟠 Loosely Related' : '🔴 Different Topics'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/embeddings/compare-batch
 * Compare one query against multiple texts
 */
router.post('/compare-batch', protect, async (req, res) => {
  try {
    const { query, texts } = req.body;
    if (!query || !texts?.length) return res.status(400).json({ error: 'Query and texts array required' });

    const queryEmb = await generateEmbedding(query);
    const results = [];

    for (const text of texts) {
      const emb = await generateEmbedding(text);
      const score = cosineSimilarity(queryEmb, emb);
      results.push({ text, score: Math.round(score * 100) / 100 });
    }

    results.sort((a, b) => b.score - a.score);

    res.json({ query, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


export default router;