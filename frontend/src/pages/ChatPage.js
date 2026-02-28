import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { useVoice } from '../hooks/useVoice';

const MODES = [
  { id: 'general', label: '💬 General', desc: 'Rule-based conversation' },
  { id: 'rag', label: '📚 RAG', desc: 'Answer from your documents' },
  { id: 'semantic', label: '🔍 Semantic', desc: 'Search your documents' },
];

export default function ChatPage() {
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: '👋 Hello! I\'m your AI assistant. Select a mode above:\n\n- **General**: Basic conversation\n- **RAG**: Ask questions about your uploaded documents\n- **Semantic**: Search through documents\n\nYou can also use 🎤 voice input and 🔊 text-to-speech!'
  }]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('general');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [autoSpeak, setAutoSpeak] = useState(false);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  
  const { isListening, isSpeaking, supported, startListening, stopListening, speak, stopSpeaking } = useVoice();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const res = await axios.get('/api/chat/sessions');
      setSessions(res.data.sessions);
    } catch (err) { /* ignore */ }
  };

  const sendMessage = useCallback(async (text) => {
    const content = text || input.trim();
    if (!content || loading) return;
    
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content }]);
    setLoading(true);

    try {
      const res = await axios.post('/api/chat/message', {
        sessionId,
        message: content,
        mode
      });

      const aiMsg = { role: 'assistant', content: res.data.response, metadata: res.data.metadata };
      setMessages(prev => [...prev, aiMsg]);
      setSessionId(res.data.sessionId);
      
      if (autoSpeak && supported.synthesis) {
        const plainText = res.data.response.replace(/[*_#`]/g, '').substring(0, 500);
        speak(plainText);
      }

      loadSessions();
    } catch (err) {
      toast.error('Failed to send message');
      setMessages(prev => [...prev, { role: 'assistant', content: '❌ Error: ' + (err.response?.data?.error || 'Request failed') }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, sessionId, mode, autoSpeak, supported.synthesis, speak]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(
        (transcript) => {
          setInput(transcript);
        },
        () => {} // onEnd
      );
    }
  };

  const handleSpeakMessage = (text) => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      const plainText = text.replace(/[*_#`]/g, '');
      speak(plainText);
    }
  };

  const newChat = () => {
    setSessionId(null);
    setMessages([{ role: 'assistant', content: '👋 New chat started! How can I help you?' }]);
  };

  const loadSession = async (id) => {
    try {
      const res = await axios.get(`/api/chat/session/${id}`);
      setSessionId(id);
      setMessages(res.data.session.messages);
      setMode(res.data.session.mode);
    } catch { toast.error('Failed to load session'); }
  };

  return (
    <div className="chat-container">
      {/* Sidebar */}
      <div className="chat-sidebar">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={newChat}>
            ✏️ New Chat
          </button>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
          {sessions.map(s => (
            <button
              key={s._id}
              onClick={() => loadSession(s._id)}
              style={{
                width: '100%', textAlign: 'left', background: s._id === sessionId ? 'rgba(124,58,237,0.15)' : 'transparent',
                border: 'none', borderRadius: '8px', padding: '0.75rem', cursor: 'pointer',
                color: 'var(--text-primary)', marginBottom: '0.25rem'
              }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {new Date(s.updatedAt).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat */}
      <div className="chat-main">
        {/* Mode Tabs */}
        <div className="mode-tabs">
          {MODES.map(m => (
            <button
              key={m.id}
              className={`mode-tab ${mode === m.id ? 'active' : ''}`}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
          
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <input type="checkbox" checked={autoSpeak} onChange={e => setAutoSpeak(e.target.checked)} />
              Auto-speak
            </label>
          </div>
        </div>

        {/* Messages */}
        <div className="messages-list">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              {msg.role === 'assistant' ? (
                <>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  <button
                    onClick={() => handleSpeakMessage(msg.content)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}
                  >
                    {isSpeaking ? '⏹️ Stop' : '🔊 Speak'}
                  </button>
                </>
              ) : (
                msg.content
              )}
            </div>
          ))}
          
          {loading && (
            <div className="message assistant" style={{ opacity: 0.6 }}>
              <span style={{ animation: 'pulse 1s infinite' }}>🤔 Thinking...</span>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="message-input-area">
          <button
            className={`voice-btn ${isListening ? 'listening' : ''}`}
            onClick={handleVoiceInput}
            title={supported.recognition ? (isListening ? 'Stop listening' : 'Voice input') : 'Not supported'}
            disabled={!supported.recognition}
          >
            {isListening ? '⏹️' : '🎤'}
          </button>

          <textarea
            ref={inputRef}
            className="message-input"
            placeholder={`Message (${mode} mode)... Press Enter to send, Shift+Enter for new line`}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />

          <button
            className="btn btn-primary"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
          >
            {loading ? '⏳' : '➤ Send'}
          </button>
        </div>
        
        {isListening && (
          <div style={{ textAlign: 'center', padding: '0.5rem', background: 'rgba(239,68,68,0.1)', fontSize: '0.85rem', color: '#ef4444' }}>
            🎤 Listening... Speak now
          </div>
        )}
      </div>
    </div>
  );
}