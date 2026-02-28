import React, { useState } from 'react';
import { useTransformers } from '../hooks/useTransformers';
import toast from 'react-hot-toast';

export default function TransformersDemo() {
  const { loadingModel, modelLoaded, analyzeSentiment, answerQuestion, summarize, cosineSimilarity, generateEmbedding } = useTransformers();
  
  const [activeDemo, setActiveDemo] = useState('sentiment');

  // Sentiment
  const [sentimentText, setSentimentText] = useState('');
  const [sentimentResult, setSentimentResult] = useState(null);
  const [sentimentLoading, setSentimentLoading] = useState(false);

  // QA
  const [qaContext, setQaContext] = useState('');
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaResult, setQaResult] = useState(null);
  const [qaLoading, setQaLoading] = useState(false);

  // Summarize
  const [sumText, setSumText] = useState('');
  const [summary, setSummary] = useState('');
  const [sumLoading, setSumLoading] = useState(false);

  // Similarity (client-side)
  const [simA, setSimA] = useState('');
  const [simB, setSimB] = useState('');
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);

  const handleSentiment = async () => {
    if (!sentimentText) return toast.error('Enter text');
    setSentimentLoading(true);
    try {
      const result = await analyzeSentiment(sentimentText);
      setSentimentResult(result);
      toast.success('Analysis complete!');
    } catch (err) {
      toast.error('Model loading failed. First run takes ~30s.');
    } finally { setSentimentLoading(false); }
  };

  const handleQA = async () => {
    if (!qaContext || !qaQuestion) return toast.error('Enter context and question');
    setQaLoading(true);
    try {
      const result = await answerQuestion(qaQuestion, qaContext);
      setQaResult(result);
    } catch (err) {
      toast.error('QA model failed. Try shorter text.');
    } finally { setQaLoading(false); }
  };

  const handleSummarize = async () => {
    if (!sumText) return toast.error('Enter text to summarize');
    if (sumText.split(' ').length < 50) return toast.error('Need at least 50 words for summarization');
    setSumLoading(true);
    try {
      const result = await summarize(sumText);
      setSummary(result);
    } catch (err) {
      toast.error('Summarization failed.');
    } finally { setSumLoading(false); }
  };

  const handleClientSimilarity = async () => {
    if (!simA || !simB) return toast.error('Enter both texts');
    setSimLoading(true);
    try {
      const [embA, embB] = await Promise.all([generateEmbedding(simA), generateEmbedding(simB)]);
      const score = cosineSimilarity(embA, embB);
      setSimResult({ score: Math.round(score * 100), raw: score.toFixed(4) });
    } catch (err) {
      toast.error('Embedding failed.');
    } finally { setSimLoading(false); }
  };

  const demos = ['sentiment', 'qa', 'summarize', 'similarity'];
  const demoLabels = {
    sentiment: '😊 Sentiment Analysis',
    qa: '❓ Question Answering',
    summarize: '📝 Summarization',
    similarity: '🔗 Similarity (Browser)'
  };

  return (
    <div className="page">
      <h1 className="page-title">⚡ Transformers.js — Browser AI</h1>
      <p className="page-subtitle">
        Run AI models <strong>entirely in your browser</strong> using WebAssembly. No server, no API key!
      </p>

      <div style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.3)', borderRadius: '10px', padding: '1rem', marginBottom: '2rem', fontSize: '0.9rem' }}>
        ℹ️ <strong>First run takes 20-60 seconds</strong> to download models from HuggingFace. They are then <strong>cached in your browser</strong> for instant future use.
        {loadingModel && <span style={{ color: 'var(--accent-secondary)', marginLeft: '0.5rem' }}>⏳ Loading model...</span>}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {demos.map(d => (
          <button key={d} className={`mode-tab ${activeDemo === d ? 'active' : ''}`} onClick={() => setActiveDemo(d)}>
            {demoLabels[d]}
          </button>
        ))}
      </div>

      {/* ─── Sentiment Analysis ─────────────────────────────────────────────── */}
      {activeDemo === 'sentiment' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>😊 Sentiment Analysis</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Model: <code>Xenova/distilbert-base-uncased-finetuned-sst-2-english</code> • Runs in browser!
          </p>

          <div className="input-group">
            <label className="input-label">Text to Analyze</label>
            <textarea className="input-field" placeholder="I absolutely love this product! It's amazing." value={sentimentText} onChange={e => setSentimentText(e.target.value)} rows={4} />
          </div>

          <button className="btn btn-primary" onClick={handleSentiment} disabled={sentimentLoading}>
            {sentimentLoading ? '⏳ Analyzing (loading model)...' : '🔬 Analyze Sentiment'}
          </button>

          {sentimentResult && (
            <div style={{
              marginTop: '1.5rem',
              background: sentimentResult.label === 'POSITIVE' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${sentimentResult.label === 'POSITIVE' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
              borderRadius: '12px', padding: '1.5rem', textAlign: 'center'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
                {sentimentResult.label === 'POSITIVE' ? '😊' : '😞'}
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem', color: sentimentResult.label === 'POSITIVE' ? '#10b981' : '#ef4444' }}>
                {sentimentResult.label}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                Confidence: <strong>{Math.round(sentimentResult.score * 100)}%</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── QA ──────────────────────────────────────────────────────────────── */}
      {activeDemo === 'qa' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>❓ Extractive Question Answering</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Model: <code>Xenova/distilbert-base-uncased-distilled-squad</code> • Extracts answer from context
          </p>

          <div className="input-group">
            <label className="input-label">Context / Passage</label>
            <textarea className="input-field" placeholder="The Eiffel Tower is a wrought-iron lattice tower on the Champ de Mars in Paris, France. It was designed and built by Gustave Eiffel in 1889 for the World's Fair." value={qaContext} onChange={e => setQaContext(e.target.value)} rows={5} />
          </div>

          <div className="input-group">
            <label className="input-label">Question</label>
            <input className="input-field" placeholder="Who built the Eiffel Tower?" value={qaQuestion} onChange={e => setQaQuestion(e.target.value)} />
          </div>

          <button className="btn btn-primary" onClick={handleQA} disabled={qaLoading}>
            {qaLoading ? '⏳ Thinking...' : '🤔 Answer Question'}
          </button>

          {qaResult && (
            <div style={{ marginTop: '1.5rem', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>🎯 Extracted Answer:</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-green)' }}>{qaResult.answer}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.5rem' }}>
                Confidence: {Math.round(qaResult.score * 100)}%
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── Summarize ────────────────────────────────────────────────────────── */}
      {activeDemo === 'summarize' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>📝 Text Summarization</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Model: <code>Xenova/distilbart-cnn-6-6</code> • Min 50 words needed
          </p>

          <div className="input-group">
            <label className="input-label">Text to Summarize (min 50 words)</label>
            <textarea className="input-field" placeholder="Paste a long article or paragraph here..." value={sumText} onChange={e => setSumText(e.target.value)} rows={8} />
          </div>

          <button className="btn btn-primary" onClick={handleSummarize} disabled={sumLoading}>
            {sumLoading ? '⏳ Summarizing...' : '✂️ Summarize'}
          </button>

          {summary && (
            <div style={{ marginTop: '1.5rem', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.3)', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>📋 Summary:</div>
              <p style={{ lineHeight: 1.7 }}>{summary}</p>
            </div>
          )}
        </div>
      )}

      {/* ─── Client-side Similarity ────────────────────────────────────────── */}
      {activeDemo === 'similarity' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>🔗 Semantic Similarity (Browser)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Model: <code>Xenova/all-MiniLM-L6-v2</code> • Everything runs in your browser tab!
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="input-group">
              <label className="input-label">Text A</label>
              <textarea className="input-field" placeholder="A dog playing in the park" value={simA} onChange={e => setSimA(e.target.value)} rows={4} />
            </div>
            <div className="input-group">
              <label className="input-label">Text B</label>
              <textarea className="input-field" placeholder="A puppy running outside" value={simB} onChange={e => setSimB(e.target.value)} rows={4} />
            </div>
          </div>

          <button className="btn btn-secondary" onClick={handleClientSimilarity} disabled={simLoading}>
            {simLoading ? '⏳ Computing in browser...' : '🧮 Compute Similarity'}
          </button>

          {simResult && (
            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '4rem', fontWeight: 900, color: simResult.score >= 70 ? '#10b981' : simResult.score >= 50 ? '#f59e0b' : '#ef4444' }}>
                {simResult.score}%
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Cosine Similarity: {simResult.raw}</div>
              <div style={{ marginTop: '0.5rem' }}>
                {simResult.score >= 70 ? '🟢 Highly Similar' : simResult.score >= 50 ? '🟡 Somewhat Similar' : '🔴 Different Topics'}
              </div>
              <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)', background: 'var(--bg-input)', padding: '0.75rem', borderRadius: '8px', display: 'inline-block' }}>
                ✅ This ran 100% in your browser — no server call made!
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
