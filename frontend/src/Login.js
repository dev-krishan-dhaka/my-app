import React, { useState } from 'react';

function Login({ setUser }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        setUser(data);
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }

        .login-input::placeholder {
          color: #64748b;
        }

        .login-input-shell:focus-within {
          border-color: rgba(255,255,255,0.3);
          box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.3);
        }

        .login-button:hover:not(:disabled) {
          transform: scale(1.02);
          filter: brightness(1.05);
        }
      `}</style>

      <form onSubmit={handleLogin} style={styles.form}>
        <div style={styles.header}>
          <h2 style={styles.title}>Welcome Back</h2>
          <p style={styles.subtitle}>Sign in to your account</p>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Email</label>
          <div style={styles.inputShell} className="login-input-shell">
            <span style={styles.icon}>✉</span>
            <input
              className="login-input"
              name="email"
              value={form.email}
              placeholder="Email address"
              onChange={handleChange}
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Password</label>
          <div style={styles.inputShell} className="login-input-shell">
            <span style={styles.icon}>🔒</span>
            <input
              className="login-input"
              name="password"
              type="password"
              value={form.password}
              placeholder="Password"
              onChange={handleChange}
              style={styles.input}
            />
          </div>
        </div>

        <button type="submit" disabled={loading} style={styles.button} className="login-button">
          {loading ? (
            <span style={styles.loadingRow}>
              <span style={{ ...styles.dot, animation: 'bounce 1.4s infinite ease-in-out both' }} />
              <span style={{ ...styles.dot, animation: 'bounce 1.4s infinite ease-in-out 0.16s both' }} />
              <span style={{ ...styles.dot, animation: 'bounce 1.4s infinite ease-in-out 0.32s both' }} />
              <span>Logging in...</span>
            </span>
          ) : (
            'Login'
          )}
        </button>
      </form>
    </>
  );
}

const styles = {
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    color: '#f1f5f9',
    fontFamily: "'Poppins', sans-serif"
  },
  header: {
    marginBottom: '4px'
  },
  title: {
    margin: 0,
    fontSize: '28px',
    fontWeight: 700,
    color: '#f1f5f9'
  },
  subtitle: {
    margin: '6px 0 0',
    color: '#94a3b8',
    fontSize: '14px'
  },
  errorBox: {
    background: 'rgba(239, 68, 68, 0.16)',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    color: '#fca5a5',
    borderRadius: '12px',
    padding: '12px 14px',
    fontSize: '14px'
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    color: '#cbd5e1',
    fontSize: '13px',
    fontWeight: 500
  },
  inputShell: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '12px',
    padding: '0 14px',
    transition: 'all 0.3s ease'
  },
  icon: {
    fontSize: '15px',
    opacity: 0.8
  },
  input: {
    width: '100%',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#f8fafc',
    padding: '14px 0',
    fontSize: '14px',
    fontFamily: "'Poppins', sans-serif"
  },
  button: {
    width: '100%',
    border: 'none',
    borderRadius: '12px',
    padding: '14px',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    fontWeight: 700,
    fontSize: '15px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    boxShadow: '0 12px 24px rgba(124, 58, 237, 0.28)'
  },
  loadingRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#fff',
    display: 'inline-block'
  }
};

export default Login;