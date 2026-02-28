
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const features = [
  {
    icon: '💬',
    title: 'AI Chatbot',
    desc: 'Multi-mode chatbot with general, RAG, and semantic search modes. Supports voice input & text-to-speech output.',
    path: '/chat',
    badge: 'Text + Voice'
  },
  {
    icon: '📚',
    title: 'RAG System',
    desc: 'Upload PDFs or text, generate embeddings, and ask questions. Retrieval Augmented Generation with semantic search.',
    path: '/rag',
    badge: 'RAG + Embeddings'
  },
  {
    icon: '🧮',
    title: 'Embeddings Lab',
    desc: 'Visualize and compare text embeddings. Measure cosine similarity between texts and explore semantic relationships.',
    path: '/embeddings',
    badge: 'Semantic Search'
  },
  {
    icon: '⚡',
    title: 'Transformers.js Demo',
    desc: 'Run AI models directly in your browser! Sentiment analysis, question answering, summarization — no API key needed.',
    path: '/transformers',
    badge: 'Client-side AI'
  }
];

const techStack = [
  { name: 'MongoDB', desc: 'Free Atlas cluster', icon: '🍃' },
  { name: 'Express.js', desc: 'REST API backend', icon: '⚡' },
  { name: 'React.js', desc: 'Frontend SPA', icon: '⚛️' },
  { name: 'Node.js', desc: 'Server runtime', icon: '💚' },
  { name: 'Transformers.js', desc: 'Browser-side AI', icon: '🤗' },
  { name: 'Web Speech API', desc: 'Free voice I/O', icon: '🎤' },
  { name: 'all-MiniLM-L6-v2', desc: 'Embedding model', icon: '🧠' },
  { name: 'DistilBERT', desc: 'QA model (free)', icon: '🤖' },
];

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="page">
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 className="page-title">
          Welcome back, {user?.username}! 👋
        </h1>
        <p className="page-subtitle">
          MERN Stack AI Lab — Transformers.js • RAG • Embeddings • Semantic Search • Voice Chatbot
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge-purple">100% Free</span>
          <span className="badge badge-cyan">No API Keys Needed</span>
          <span className="badge badge-green">Open Source Models</span>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="card-grid" style={{ marginBottom: '2.5rem' }}>
        {features.map(f => (
          <Link to={f.path} className="feature-card" key={f.path}>
            <div className="feature-icon">{f.icon}</div>
            <div className="feature-title">{f.title}</div>
            <div className="feature-desc" style={{ marginBottom: '1rem' }}>{f.desc}</div>
            <span className="badge badge-purple">{f.badge}</span>
          </Link>
        ))}
      </div>

      {/* Tech Stack */}
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>🛠️ Tech Stack (All Free!)</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
          {techStack.map(t => (
            <div key={t.name} style={{
              background: 'var(--bg-input)', borderRadius: '8px', padding: '0.75rem',
              display: 'flex', alignItems: 'center', gap: '0.75rem'
            }}>
              <span style={{ fontSize: '1.5rem' }}>{t.icon}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.name}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{t.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
