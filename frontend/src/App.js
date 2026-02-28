import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ChatPage from './pages/ChatPage';
import RAGPage from './pages/RAGPage';
import EmbeddingsPage from './pages/EmbeddingsPage';
import TransformersDemo from './pages/TransformersDemo';
import Navbar from './components/Navbar';
import './App.css';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">⏳ Loading...</div>;
  return user ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={
            <PrivateRoute>
              <Navbar />
              <Dashboard />
            </PrivateRoute>
          } />
          <Route path="/chat" element={
            <PrivateRoute>
              <Navbar />
              <ChatPage />
            </PrivateRoute>
          } />
          <Route path="/rag" element={
            <PrivateRoute>
              <Navbar />
              <RAGPage />
            </PrivateRoute>
          } />
          <Route path="/embeddings" element={
            <PrivateRoute>
              <Navbar />
              <EmbeddingsPage />
            </PrivateRoute>
          } />
          <Route path="/transformers" element={
            <PrivateRoute>
              <Navbar />
              <TransformersDemo />
            </PrivateRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
