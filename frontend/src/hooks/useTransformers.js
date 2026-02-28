import { useState, useRef, useCallback } from 'react';

/**
 * useTransformers - Custom hook to run Transformers.js in the browser
 * 
 * This runs AI models ENTIRELY IN THE BROWSER using WebAssembly!
 * NO API KEY NEEDED! NO SERVER CALLS!
 * 
 * Models are downloaded from HuggingFace CDN and cached in browser.
 */
export function useTransformers() {
  const [loadingModel, setLoadingModel] = useState(false);
  const [modelLoaded, setModelLoaded] = useState({});
  const [progress, setProgress] = useState({});
  
  const pipelinesRef = useRef({});

  /**
   * Load a pipeline (lazy - only loads when first used)
   */
  const loadPipeline = useCallback(async (task, model) => {
    const key = `${task}:${model}`;
    
    if (pipelinesRef.current[key]) return pipelinesRef.current[key];
    
    setLoadingModel(true);
    setProgress(prev => ({ ...prev, [key]: 0 }));

    try {
      // Dynamic import of Transformers.js (runs in browser!)
      const { pipeline, env } = await import('@xenova/transformers');
      
      // Use browser cache
      env.allowLocalModels = false;

      const pipe = await pipeline(task, model, {
        progress_callback: (progressInfo) => {
          if (progressInfo.status === 'downloading') {
            const pct = Math.round((progressInfo.loaded / progressInfo.total) * 100);
            setProgress(prev => ({ ...prev, [key]: pct }));
          }
        }
      });

      pipelinesRef.current[key] = pipe;
      setModelLoaded(prev => ({ ...prev, [key]: true }));
      setProgress(prev => ({ ...prev, [key]: 100 }));
      return pipe;

    } catch (err) {
      console.error(`Failed to load model ${model}:`, err);
      throw err;
    } finally {
      setLoadingModel(false);
    }
  }, []);

  /**
   * Generate text embedding in browser
   */
  const generateEmbedding = useCallback(async (text) => {
    const pipe = await loadPipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    const output = await pipe(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  }, [loadPipeline]);

  /**
   * Sentiment analysis in browser
   */
  const analyzeSentiment = useCallback(async (text) => {
    const pipe = await loadPipeline('sentiment-analysis', 'Xenova/distilbert-base-uncased-finetuned-sst-2-english');
    const result = await pipe(text);
    return result[0]; // { label: 'POSITIVE'|'NEGATIVE', score: 0.99 }
  }, [loadPipeline]);

  /**
   * Text classification in browser
   */
  const classifyText = useCallback(async (text, candidateLabels) => {
    const pipe = await loadPipeline('zero-shot-classification', 'Xenova/distilbart-mnli-12-3');
    const result = await pipe(text, candidateLabels);
    return result;
  }, [loadPipeline]);

  /**
   * Question answering in browser
   */
  const answerQuestion = useCallback(async (question, context) => {
    const pipe = await loadPipeline(
      'question-answering',
      'Xenova/distilbert-base-uncased-distilled-squad'
    );
    const result = await pipe(question, context);
    return result; // { answer, score, start, end }
  }, [loadPipeline]);

  /**
   * Summarize text in browser
   */
  const summarize = useCallback(async (text, options = {}) => {
    const pipe = await loadPipeline('summarization', 'Xenova/distilbart-cnn-6-6');
    const result = await pipe(text, {
      max_length: options.maxLength || 150,
      min_length: options.minLength || 30,
    });
    return result[0].summary_text;
  }, [loadPipeline]);

  /**
   * Cosine similarity (pure math, no model needed)
   */
  const cosineSimilarity = useCallback((vecA, vecB) => {
    const dot = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const normA = Math.sqrt(vecA.reduce((s, a) => s + a * a, 0));
    const normB = Math.sqrt(vecB.reduce((s, b) => s + b * b, 0));
    return dot / (normA * normB);
  }, []);

  return {
    loadingModel,
    modelLoaded,
    progress,
    generateEmbedding,
    analyzeSentiment,
    classifyText,
    answerQuestion,
    summarize,
    cosineSimilarity
  };
}


