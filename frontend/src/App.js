import React, { useState, useEffect } from 'react';
import Login from './Login';
import Signup from './Signup';
import Dashboard from './Dashboard';
import AIAssistant from './AIAssistant';

function App() {
  const [user, setUser] = useState(null);
  const [showSignup, setShowSignup] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  if (user) {
    return <Dashboard user={user} setUser={setUser} />;
  }

  return (
    <>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .glass-card-hover:hover {
          transform: translateY(-2px);
          box-shadow: 0 30px 60px rgba(0, 0, 0, 0.55);
        }
      `}</style>

      <div style={styles.page}>
        <div style={styles.glowOne} />
        <div style={styles.glowTwo} />

        <div style={styles.content}>
          <div style={styles.hero}>
            <div style={styles.badge}>Secure • Fast • Intelligent</div>
            <h1 style={styles.title}>User Management Pro</h1>
            <p style={styles.subtitle}>
              Modern authentication with a clean, intelligent experience.
            </p>
          </div>

          <div style={styles.card} className="glass-card-hover">
            {showSignup ? (
              <>
                <Signup onSignupSuccess={() => setShowSignup(false)} />
                <p onClick={() => setShowSignup(false)} style={styles.link}>
                  Already have account? Login
                </p>
              </>
            ) : (
              <>
                <Login setUser={setUser} />
                <p onClick={() => setShowSignup(true)} style={styles.link}>
                  Create new account
                </p>
              </>
            )}

            <div style={styles.divider}>
              <span style={styles.dividerText}>── or use AI assistant ──</span>
            </div>

            <AIAssistant setUser={setUser} />
          </div>
        </div>
      </div>
    </>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)',
    position: 'relative',
    overflow: 'hidden',
    padding: '32px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Poppins', sans-serif"
  },
  glowOne: {
    position: 'absolute',
    top: '-80px',
    left: '-60px',
    width: '220px',
    height: '220px',
    borderRadius: '50%',
    background: 'rgba(124, 58, 237, 0.18)',
    filter: 'blur(24px)'
  },
  glowTwo: {
    position: 'absolute',
    right: '-80px',
    bottom: '80px',
    width: '240px',
    height: '240px',
    borderRadius: '50%',
    background: 'rgba(6, 182, 212, 0.16)',
    filter: 'blur(26px)'
  },
  content: {
    position: 'relative',
    zIndex: 1,
    maxWidth: '560px',
    width: '100%',
    margin: '0 auto',
    animation: 'fadeIn 0.5s ease'
  },
  hero: {
    textAlign: 'center',
    marginBottom: '22px'
  },
  badge: {
    display: 'inline-flex',
    padding: '8px 14px',
    borderRadius: '999px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#cbd5e1',
    fontSize: '12px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: '14px'
  },
  title: {
    margin: 0,
    fontSize: 'clamp(2rem, 5vw, 2.8rem)',
    fontWeight: 700,
    background: 'linear-gradient(90deg, #7c3aed, #06b6d4)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  subtitle: {
    margin: '10px 0 0',
    color: '#94a3b8',
    fontSize: '15px',
    lineHeight: 1.6
  },
  card: {
    background: 'rgba(255, 255, 255, 0.05)',
    WebkitBackdropFilter: 'blur(20px)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '20px',
    boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
    padding: '24px',
    transition: 'all 0.3s ease'
  },
  link: {
    color: '#06b6d4',
    cursor: 'pointer',
    marginTop: '14px',
    marginBottom: 0,
    textAlign: 'center',
    fontSize: '14px',
    fontWeight: 500
  },
  divider: {
    textAlign: 'center',
    margin: '24px 0 18px'
  },
  dividerText: {
    color: '#a855f7',
    fontSize: '13px',
    letterSpacing: '0.04em'
  }
};

export default App;