import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Quotations from './pages/Quotations';
import QuotationDetail from './pages/QuotationDetail';
import './index.css';

function PrivateRoute({ children, lang, setLang }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Layout lang={lang} setLang={setLang}>{children}</Layout>;
}

function AppRoutes() {
  const [lang, setLang] = useState('en');
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<PrivateRoute lang={lang} setLang={setLang}><Dashboard lang={lang} /></PrivateRoute>} />
      <Route path="/clients" element={<PrivateRoute lang={lang} setLang={setLang}><Clients lang={lang} /></PrivateRoute>} />
      <Route path="/quotations" element={<PrivateRoute lang={lang} setLang={setLang}><Quotations lang={lang} /></PrivateRoute>} />
      <Route path="/quotations/:id" element={<PrivateRoute lang={lang} setLang={setLang}><QuotationDetail lang={lang} /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
