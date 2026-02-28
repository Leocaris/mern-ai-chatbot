
import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

export default function EmbeddingsPage() {
  const [activeTab, setActiveTab] = useState('similarity');
  const [loading, setLoading] = useState(false);
  
  // Similarity state
  const [text1, setText1] = useState('');
  const [text2, setText2] = useState('');
  const [simResult, setSimResult] = useState(null);

  // Batch compare state
  const [query, setQuery] = useState('');
  const [texts, setTexts] = useState('');
  const [batchResult, setBatchResult] = useState(null);

  // Generate single embedding
  const [singleText, setSingleText] = useState('');
  const [embedding, setEmbedding] = useState(null);

  const handleSimilarity = async () => {
    if (!text1 || !text2) return toast.error('Both texts required');
    setLoading(true);
    try {
      const res = await axios.post('/api/embeddings/similarity', { text1, text2 });
      setSimResult(res.data);
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setLoading(false); }
  };

  const handleBatch = async () => {
    if (!query || !texts) return toast.error('Query and texts required');
    setLoading(true);
    try {
      const textList = texts.split('\n').filter(t => t.trim());
      const res = await axios.post('/api/embeddings/compare-batch', { query, texts: textList });
      setBatchResult(res.data);
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setLoading(false); }
  };

  const handleGenerate = async () => {
    if (!singleText) return toast.error('Text required');
    setLoading(true);
    try {
      const res = await axios.post('/api/embeddings/generate', { text: singleText });
      setEmbedding(res.data);
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setLoading(false); }
  };

  const getColorForScore = (score) => {
    if (score >= 0.8) return '#10b981';
    if (score >= 0.6) return '#f59e0b';
    if (score >= 0.4) return '#f97316';
    return '#ef4444';
  };

  return (
    <div className="page">
      <h1 className="page-title">🧮 Embeddings Laboratory</h1>
      <p className="page-subtitle">
        Explore text embeddings, cosine similarity, and semantic relationships using all-MiniLM-L6-v2 (384 dimensions)
      </p>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        {['similarity', 'batch', 'generate'].map(tab => (
          <button key={tab} className={`mode-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
            {tab === 'similarity' ? '🔗 Similarity' : tab === 'batch' ? '📊 Batch Compare' : '🧠 Generate Embedding'}
          </button>
        ))}
      </div>

      {/* ─── Similarity Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'similarity' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>🔗 Cosine Similarity</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Compare two texts. Cosine similarity measures the angle between their embedding vectors (0 = different, 1 = identical).
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Text A</label>
              <textarea className="input-field" placeholder="The cat sat on the mat." value={text1} onChange={e => setText1(e.target.value)} rows={4} />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Text B</label>
              <textarea className="input-field" placeholder="A feline rested on the rug." value={text2} onChange={e => setText2(e.target.value)} rows={4} />
            </div>
          </div>

          <button className="btn btn-primary" onClick={handleSimilarity} disabled={loading}>
            {loading ? '⏳ Computing...' : '⚡ Compare Similarity'}
          </button>

          {simResult && (
            <div style={{ marginTop: '1.5rem', background: 'var(--bg-input)', borderRadius: '12px', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3>Result</h3>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: getColorForScore(simResult.similarity) }}>
                  {simResult.similarityPercent}%
                </span>
              </div>
              
              <div className="progress-bar-bg" style={{ marginBottom: '0.75rem' }}>
                <div className="progress-bar-fill" style={{ width: `${simResult.similarityPercent}%`, background: getColorForScore(simResult.similarity) }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Cosine Score: <strong>{simResult.similarity}</strong></span>
                <span style={{ color: getColorForScore(simResult.similarity), fontWeight: 700 }}>{simResult.interpretation}</span>
              </div>
            </div>
          )}

          <div style={{ marginTop: '1.5rem', background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: '10px', padding: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            💡 <strong>How it works:</strong> Text → Tokenize → BERT encoder → 384-dim vector → Cosine similarity formula: <code>cos(θ) = A·B / (|A|×|B|)</code>
          </div>
        </div>
      )}

      {/* ─── Batch Compare Tab ─────────────────────────────────────────────── */}
      {activeTab === 'batch' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>📊 Batch Semantic Ranking</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Compare a query against multiple texts. This is the core of semantic search!
          </p>

          <div className="input-group">
            <label className="input-label">Search Query</label>
            <input className="input-field" placeholder="machine learning algorithms" value={query} onChange={e => setQuery(e.target.value)} />
          </div>

          <div className="input-group">
            <label className="input-label">Texts to Compare (one per line)</label>
            <textarea
              className="input-field"
              placeholder={"Deep learning neural networks\nCooking pasta recipes\nGradient descent optimization\nPython programming basics\nBackpropagation in AI"}
              value={texts}
              onChange={e => setTexts(e.target.value)}
              rows={6}
            />
          </div>

          <button className="btn btn-secondary" onClick={handleBatch} disabled={loading}>
            {loading ? '⏳ Ranking...' : '🔍 Rank by Semantic Similarity'}
          </button>

          {batchResult && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>📊 Ranked Results for: <em>"{batchResult.query}"</em></h3>
              {batchResult.results.map((r, i) => (
                <div key={i} style={{
                  background: 'var(--bg-input)', borderRadius: '8px', padding: '0.75rem',
                  marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '1rem'
                }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(124,58,237,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ marginBottom: '0.25rem' }}>{r.text}</div>
                    <div className="progress-bar-bg">
                      <div className="progress-bar-fill" style={{ width: `${r.score * 100}%`, background: getColorForScore(r.score) }} />
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, color: getColorForScore(r.score), minWidth: '45px', textAlign: 'right' }}>
                    {Math.round(r.score * 100)}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Generate Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'generate' && (
        <div className="card">
          <h2 style={{ marginBottom: '0.5rem' }}>🧠 Generate Embedding Vector</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            See the actual embedding vector generated by all-MiniLM-L6-v2 (384 dimensions total)
          </p>

          <div className="input-group">
            <label className="input-label">Text</label>
            <textarea className="input-field" placeholder="Enter any text to embed..." value={singleText} onChange={e => setSingleText(e.target.value)} rows={3} />
          </div>

          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? '⏳ Generating...' : '🧠 Generate Embedding'}
          </button>

          {embedding && (
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ background: 'var(--bg-input)', borderRadius: '10px', padding: '1rem', marginBottom: '1rem' }}>
                <p><strong>Model:</strong> all-MiniLM-L6-v2</p>
                <p><strong>Dimensions:</strong> {embedding.fullDimensions}</p>
                <p><strong>Text:</strong> "{embedding.text}"</p>
              </div>
              
              <h3 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>First 10 Dimensions (of {embedding.fullDimensions}):</h3>
              
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {embedding.embedding.map((val, i) => (
                  <div key={i} style={{
                    background: val > 0 ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                    border: `1px solid ${val > 0 ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
                    borderRadius: '6px', padding: '0.4rem 0.6rem',
                    fontSize: '0.8rem', fontFamily: 'monospace'
                  }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>dim[{i}]</div>
                    <div style={{ fontWeight: 600 }}>{val.toFixed(4)}</div>
                  </div>
                ))}
                <div style={{ padding: '0.4rem 0.6rem', color: 'var(--text-muted)', fontSize: '0.85rem', alignSelf: 'center' }}>
                  ...+{embedding.fullDimensions - 10} more
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
