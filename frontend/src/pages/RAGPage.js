import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

export default function RAGPage() {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [manualText, setManualText] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [activeTab, setActiveTab] = useState('query');

  useEffect(() => { loadDocuments(); }, []);

  const loadDocuments = async () => {
    try {
      const res = await axios.get('/api/rag/documents');
      setDocuments(res.data.documents);
    } catch { /* ignore */ }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name);

    try {
      const res = await axios.post('/api/rag/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`✅ ${res.data.document.chunks} chunks embedded!`);
      loadDocuments();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleManualUpload = async () => {
    if (!manualText.trim()) return toast.error('Please enter some text');
    setUploading(true);
    try {
      const res = await axios.post('/api/rag/upload', {
        text: manualText,
        title: manualTitle || 'Manual Text'
      });
      toast.success(`✅ ${res.data.document.chunks} chunks embedded!`);
      setManualText('');
      setManualTitle('');
      loadDocuments();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleQuery = async () => {
    if (!question.trim()) return toast.error('Please enter a question');
    setQuerying(true);
    setAnswer(null);
    try {
      const res = await axios.post('/api/rag/query', { question, topK: 3 });
      setAnswer(res.data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Query failed');
    } finally {
      setQuerying(false);
    }
  };

  const deleteDocument = async (id) => {
    try {
      await axios.delete(`/api/rag/documents/${id}`);
      toast.success('Document deleted');
      loadDocuments();
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="page">
      <h1 className="page-title">📚 RAG — Retrieval Augmented Generation</h1>
      <p className="page-subtitle">Upload documents → Generate embeddings → Ask questions using semantic search</p>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        {['query', 'upload', 'documents'].map(tab => (
          <button
            key={tab}
            className={`mode-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'query' ? '❓ Ask Questions' : tab === 'upload' ? '📤 Upload' : '📁 Documents'}
          </button>
        ))}
      </div>

      {/* ─── Query Tab ─────────────────────────────────────────────────────── */}
      {activeTab === 'query' && (
        <div className="card">
          <h2 style={{ marginBottom: '1rem' }}>❓ Ask Your Documents</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            Your question → Embedding → Semantic Search → Top-K chunks → QA Model → Answer
          </p>

          <div className="input-group">
            <label className="input-label">Your Question</label>
            <input
              className="input-field"
              placeholder="What is the main topic of the document?"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleQuery()}
            />
          </div>

          <button className="btn btn-primary" onClick={handleQuery} disabled={querying}>
            {querying ? '⏳ Searching...' : '🔍 Ask (RAG)'}
          </button>

          {answer && (
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <strong style={{ color: 'var(--accent-green)' }}>🎯 Answer</strong>
                  <span className="badge badge-green">{answer.confidence}% confidence</span>
                </div>
                <p style={{ fontSize: '1rem', lineHeight: 1.7 }}>{answer.answer}</p>
              </div>

              {answer.sources?.length > 0 && (
                <>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>📌 Sources Used (Top {answer.sources.length} chunks)</h3>
                  {answer.sources.map((src, i) => (
                    <div key={i} className="source-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                        <strong style={{ fontSize: '0.85rem' }}>📄 {src.documentTitle}</strong>
                        <span className="badge badge-cyan">{src.similarity}% match</span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5 }}>{src.text}</p>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── Upload Tab ───────────────────────────────────────────────────── */}
      {activeTab === 'upload' && (
        <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: '1fr 1fr' }}>
          <div className="card">
            <h2 style={{ marginBottom: '0.5rem' }}>📄 Upload File</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>PDF or TXT files (max 10MB)</p>
            
            <label style={{ cursor: 'pointer', display: 'block', border: '2px dashed var(--border)', borderRadius: '12px', padding: '2rem', textAlign: 'center', transition: 'border-color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent-primary)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📁</div>
              <div style={{ color: 'var(--text-secondary)' }}>Click to upload PDF or TXT</div>
              <input type="file" accept=".pdf,.txt" onChange={handleFileUpload} style={{ display: 'none' }} disabled={uploading} />
            </label>

            {uploading && (
              <div style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--accent-primary)' }}>
                ⏳ Processing & generating embeddings...
              </div>
            )}
          </div>

          <div className="card">
            <h2 style={{ marginBottom: '0.5rem' }}>✏️ Enter Text Manually</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Paste any text content to add to your knowledge base</p>
            
            <div className="input-group">
              <label className="input-label">Document Title</label>
              <input className="input-field" placeholder="My Knowledge Base" value={manualTitle} onChange={e => setManualTitle(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Content</label>
              <textarea className="input-field" placeholder="Paste your text here..." value={manualText} onChange={e => setManualText(e.target.value)} rows={8} />
            </div>
            <button className="btn btn-primary" onClick={handleManualUpload} disabled={uploading || !manualText.trim()}>
              {uploading ? '⏳ Processing...' : '⚡ Generate Embeddings'}
            </button>
          </div>
        </div>
      )}

      {/* ─── Documents Tab ────────────────────────────────────────────────── */}
      {activeTab === 'documents' && (
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>📁 Knowledge Base ({documents.length} documents)</h2>
          
          {documents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
              <p>No documents yet. Upload some to get started!</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {documents.map(doc => (
                <div key={doc._id} style={{ background: 'var(--bg-input)', borderRadius: '10px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{doc.title}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      <span className="badge badge-cyan" style={{ marginRight: '0.5rem' }}>{doc.fileType}</span>
                      {doc.chunkCount} chunks • {new Date(doc.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button className="btn btn-danger" onClick={() => deleteDocument(doc._id)} style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>
                    🗑️ Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

