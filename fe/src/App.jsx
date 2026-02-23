import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Sun, Moon, Search } from 'lucide-react';
import Hero from './components/Hero';
import ProductCatalog from './components/ProductCatalog';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import CheckBookingModal from './components/CheckBookingModal';

// Public Landing Page Component
const LandingPage = ({ theme, toggleTheme }) => {
  const [showCheck, setShowCheck] = useState(false);

  return (
    <div className="app-container">
      <header style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        padding: '1rem 2rem',
        background: 'var(--surface-color)',
        zIndex: 100,
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/uploads/logo.png" alt="Company Logo" style={{ height: '44px', objectFit: 'contain' }} />
          <div style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.5px', color: 'var(--secondary-color)' }}>
            SEWA HT <span style={{ color: 'var(--primary-color)' }}>KEDIRI RAYA</span>
          </div>
        </div>
        <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <a href="#" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>Beranda</a>
          <button onClick={() => setShowCheck(true)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Search size={16} /> Cek Booking
          </button>
          <button onClick={toggleTheme} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </nav>
      </header>

      <main>
        <Hero />
        <ProductCatalog />
        {showCheck && <CheckBookingModal onClose={() => setShowCheck(false)} />}
      </main>

      <footer style={{
        borderTop: '1px solid var(--border-color)',
        padding: '3rem 2rem',
        textAlign: 'center',
        color: 'var(--text-muted)',
        marginTop: '4rem'
      }}>
        <p>&copy; 2026 Sewa HT Kediri Raya. All Rights Reserved.</p>
      </footer>
    </div>
  );
};

function App() {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard theme={theme} toggleTheme={toggleTheme} />} />
      </Routes>
    </Router>
  );
}

export default App;
