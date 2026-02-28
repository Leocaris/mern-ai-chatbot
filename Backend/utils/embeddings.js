/**
 * Embedding Utility using @xenova/transformers
 * Uses: all-MiniLM-L6-v2 (free, runs locally, no API key needed)
 * 
 * This runs Transformers.js on Node.js server side.
 * Model is cached after first download (~25MB).
 */

import { pipeline, env } from '@xenova/transformers';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Cache models locally
env.cacheDir = join(__dirname, '../.model_cache');

let embeddingPipeline = null;
let qaAnsweringPipeline = null;

/**
 * Load embedding model (lazy load)
 */
async function getEmbeddingPipeline() {
  if (!embeddingPipeline) {
    console.log('⏳ Loading embedding model (first time takes ~30s)...');
    embeddingPipeline = await pipeline(
      'feature-extraction',
      'Xenova/all-MiniLM-L6-v2',
      { quantized: true }  // smaller, faster
    );
    console.log('✅ Embedding model loaded!');
  }
  return embeddingPipeline;
}

/**
 * Load QA model for RAG answer generation (lazy load)
 */
async function getQAPipeline() {
  if (!qaAnsweringPipeline) {
    console.log('⏳ Loading QA model...');
    qaAnsweringPipeline = await pipeline(
      'question-answering',
      'Xenova/distilbert-base-uncased-distilled-squad',
      { quantized: true }
    );
    console.log('✅ QA model loaded!');
  }
  return qaAnsweringPipeline;
}

/**
 * Generate embedding for a single text
 */
export async function generateEmbedding(text) {
  const pipe = await getEmbeddingPipeline();
  const output = await pipe(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data);
}

/**
 * Generate embeddings for multiple texts
 */
export async function generateEmbeddings(texts) {
  const embeddings = [];
  for (const text of texts) {
    const emb = await generateEmbedding(text);
    embeddings.push(emb);
  }
  return embeddings;
}

/**
 * Cosine similarity between two vectors
 */
export function cosineSimilarity(vecA, vecB) {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const normA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const normB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (normA * normB);
}

/**
 * Find top-K most similar chunks using cosine similarity (Semantic Search)
 */
export function semanticSearch(queryEmbedding, chunks, topK = 3) {
  const scored = chunks
    .filter(chunk => chunk.embedding && chunk.embedding.length > 0)
    .map(chunk => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored;
}

/**
 * Chunk text into overlapping windows for better RAG
 */
export function chunkText(text, chunkSize = 500, overlap = 50) {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const chunks = [];
  let currentChunk = '';
  let chunkIndex = 0;

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > chunkSize && currentChunk.length > 0) {
      chunks.push({ text: currentChunk.trim(), chunkIndex });
      // Overlap: keep last part
      const words = currentChunk.split(' ');
      currentChunk = words.slice(-overlap).join(' ') + ' ' + sentence;
      chunkIndex++;
    } else {
      currentChunk += (currentChunk ? '. ' : '') + sentence;
    }
  }

  if (currentChunk.trim()) {
    chunks.push({ text: currentChunk.trim(), chunkIndex });
  }

  return chunks;
}

/**
 * RAG: Answer question from context using QA model
 */
export async function answerFromContext(question, context) {
  try {
    const pipe = await getQAPipeline();
    const result = await pipe(question, context);
    return {
      answer: result.answer,
      score: result.score,
      start: result.start,
      end: result.end
    };
  } catch (err) {
    console.error('QA Error:', err);
    return { answer: 'Could not extract answer from context.', score: 0 };
  }
}

/**
 * Generate a simple response using rule-based fallback (no API needed)
 */
export function generateRuleBasedResponse(query, context) {
  const q = query.toLowerCase();
  
  if (context) {
    return `Based on the provided documents:\n\n${context}\n\n---\n*This answer was retrieved from your uploaded knowledge base.*`;
  }
  
  // Fallback responses
  const responses = {
    greeting: ['Hello! How can I help you today?', 'Hi there! What can I assist you with?'],
    thanks: ['You\'re welcome!', 'Happy to help!', 'My pleasure!'],
    help: ['I can help you with: answering questions from your documents, semantic search, and more!'],
  };

  if (/^(hi|hello|hey|greet)/.test(q)) return responses.greeting[Math.floor(Math.random() * 2)];
  if (/thank/.test(q)) return responses.thanks[Math.floor(Math.random() * 3)];
  if (/help|what can you/.test(q)) return responses.help[0];
  
  return `I understand you're asking about "${query}". Please upload documents to enable RAG-based answers, or switch to semantic search mode.`;
}







