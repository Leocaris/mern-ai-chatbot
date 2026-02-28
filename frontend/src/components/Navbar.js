import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        🤖 MERN AI Lab
      </Link>
      
      <div className="navbar-links">
        <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
          🏠 Home
        </NavLink>
        <NavLink to="/chat" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          💬 Chat
        </NavLink>
        <NavLink to="/rag" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          📚 RAG
        </NavLink>
        <NavLink to="/embeddings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          🧮 Embeddings
        </NavLink>
        <NavLink to="/transformers" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          ⚡ Transformers.js
        </NavLink>
        
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>
          👤 {user?.username}
        </span>
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}
