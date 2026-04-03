import React, { useEffect, useRef, useState } from 'react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const GROQ_API_KEY = process.env.REACT_APP_GROQ_API_KEY;

const systemPrompt = `You are an AI assistant for a User Management app.
You MUST respond ONLY with a valid JSON object.
No extra text, no markdown, no explanation outside JSON.

Detect the user intent and extract information:

For SIGNUP (words: create account, sign up, register):
Extract username, email, password
Return: {"intent":"signup","username":"...","email":"...","password":"...","message":"Creating your account..."}

For LOGIN (words: login, log in, sign in):
Extract email, password
Return: {"intent":"login","email":"...","password":"...","message":"Logging you in..."}

For MISSING INFO:
Return: {"intent":"ask","message":"Please provide your [missing field]"}

For GREETING or HELP:
Return: {"intent":"help","message":"Hi! Say: create account username john email john@gmail.com password pass123 OR login with john@gmail.com password pass123"}

Always find email (has @ symbol), password (mentioned after password keyword or last value), username (name before email).
Return ONLY the JSON object, nothing else.`;

function AIAssistant({ setUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      type: 'info',
      text: 'Hi! I can help you sign up or log in using natural language.'
    }
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const addMessage = (text, type = 'normal', sender = 'assistant') => {
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        sender,
        type,
        text
      }
    ]);
  };

  const parseGroqResponse = (text) => {
    const cleanedText = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleanedText);
  };

  const getAIResult = async (userMessage) => {
    if (!GROQ_API_KEY || GROQ_API_KEY === 'your_groq_api_key_here') {
      throw new Error('Groq API key is missing. Add REACT_APP_GROQ_API_KEY to frontend/.env');
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + GROQ_API_KEY
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        max_tokens: 500,
        temperature: 0.1
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Unable to reach Groq right now. Please try again.');
    }

    const text = data?.choices?.[0]?.message?.content;

    if (!text) {
      throw new Error('Groq returned an empty response. Please try again.');
    }

    return parseGroqResponse(text);
  };

  const handleSignup = async ({ username, email, password }) => {
    if (!username || !email || !password) {
      addMessage('Please provide your username, email, and password.', 'warning');
      return;
    }

    const response = await fetch(`${API_URL}/api/users/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });

    const data = await response.json();

    if (response.ok) {
      addMessage('✅ Account created successfully! You can now login.', 'success');
    } else {
      addMessage(data.message || 'Signup failed. Please try again.', 'error');
    }
  };

  const handleLogin = async ({ email, password }) => {
    if (!email || !password) {
      addMessage('Please provide your email and password.', 'warning');
      return;
    }

    const response = await fetch(`${API_URL}/api/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      addMessage(`✅ Welcome back ${data.username || 'user'}! Logging you in...`, 'success');
      setTimeout(() => setUser(data), 700);
    } else {
      addMessage(data.message || 'Login failed. Please try again.', 'error');
    }
  };

  const handleSend = async () => {
    const userMessage = input.trim();

    if (!userMessage || loading) {
      return;
    }

    addMessage(userMessage, 'user', 'user');
    setInput('');
    setLoading(true);

    try {
      const result = await getAIResult(userMessage);

      if (result.message) {
        const messageType = result.intent === 'ask'
          ? 'warning'
          : result.intent === 'help'
            ? 'info'
            : 'normal';

        addMessage(result.message, messageType);
      }

      if (result.intent === 'signup') {
        await handleSignup(result);
      } else if (result.intent === 'login') {
        await handleLogin(result);
      } else if (result.intent !== 'ask' && result.intent !== 'help') {
        addMessage('I can help with account signup or login. Try one of the examples below.', 'info');
      }
    } catch (error) {
      addMessage(error.message || 'Something went wrong. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSend();
    }
  };

  const fillExample = (value) => {
    setInput(value);
  };

  return (
    <>
      <style>{`
        @keyframes messageIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }

        .ai-toggle:hover:not(:disabled) {
          transform: scale(1.02);
          box-shadow: 0 0 20px rgba(124, 58, 237, 0.5);
        }

        .ai-hint:hover:not(:disabled) {
          background: rgba(124, 58, 237, 0.16);
          color: #fff;
          border-color: rgba(168, 85, 247, 0.7);
        }

        .ai-send:hover:not(:disabled) {
          transform: scale(1.02);
          filter: brightness(1.05);
        }

        .ai-input::placeholder {
          color: #64748b;
        }
      `}</style>

      <div style={styles.wrapper}>
        <button
          type="button"
          style={styles.toggleButton}
          onClick={() => setIsOpen((prev) => !prev)}
          className="ai-toggle"
        >
          ✨ Try AI Assistant
        </button>

        {isOpen && (
          <div style={styles.chatCard}>
            <div style={styles.header}>
              <div style={styles.headerRow}>
                <span style={styles.onlineDot} />
                <div>
                  <div style={styles.headerTitle}>AI Assistant</div>
                  <div style={styles.headerSubtitle}>Powered by Groq • Llama 3.3 70B</div>
                </div>
              </div>
            </div>

            <div style={styles.hintRow}>
              <button
                type="button"
                style={styles.hintButton}
                onClick={() => fillExample('Create account username john email john@gmail.com password john123')}
                disabled={loading}
                className="ai-hint"
              >
                Create account
              </button>
              <button
                type="button"
                style={styles.hintButton}
                onClick={() => fillExample('Login with john@gmail.com password john123')}
                disabled={loading}
                className="ai-hint"
              >
                Login
              </button>
            </div>

            <div style={styles.messagesBox}>
              {messages.map((message) => {
                const bubbleStyle = message.sender === 'user'
                  ? styles.userBubble
                  : {
                      ...styles.assistantBubble,
                      ...(message.type === 'success'
                        ? styles.successBubble
                        : message.type === 'error'
                          ? styles.errorBubble
                          : message.type === 'warning'
                            ? styles.warningBubble
                            : message.type === 'info'
                              ? styles.infoBubble
                              : styles.normalBubble)
                    };

                return (
                  <div
                    key={message.id}
                    style={{
                      ...styles.messageRow,
                      justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <div style={bubbleStyle}>{message.text}</div>
                  </div>
                );
              })}

              {loading && (
                <div style={styles.messageRow}>
                  <div style={{ ...styles.assistantBubble, ...styles.infoBubble, ...styles.thinkingBubble }}>
                    <span style={styles.thinkingRow}>
                      <span>🤖 AI is thinking</span>
                      <span style={styles.thinkingDots}>
                        <span style={{ ...styles.dot, animation: 'bounce 1.4s infinite ease-in-out both' }} />
                        <span style={{ ...styles.dot, animation: 'bounce 1.4s infinite ease-in-out 0.16s both' }} />
                        <span style={{ ...styles.dot, animation: 'bounce 1.4s infinite ease-in-out 0.32s both' }} />
                      </span>
                    </span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div style={styles.inputRow}>
              <input
                className="ai-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message... (Press Enter to send)"
                style={styles.input}
                disabled={loading}
              />
              <button
                type="button"
                onClick={handleSend}
                style={styles.sendButton}
                disabled={loading}
                className="ai-send"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

const styles = {
  wrapper: {
    width: '100%',
    marginTop: '6px',
    fontFamily: "'Poppins', sans-serif"
  },
  toggleButton: {
    width: '100%',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    border: 'none',
    borderRadius: '12px',
    padding: '13px 16px',
    fontSize: '15px',
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    boxShadow: '0 12px 24px rgba(124, 58, 237, 0.25)'
  },
  chatCard: {
    marginTop: '12px',
    background: 'rgba(255, 255, 255, 0.05)',
    WebkitBackdropFilter: 'blur(20px)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '18px',
    overflow: 'hidden',
    boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
  },
  header: {
    background: 'linear-gradient(135deg, rgba(76, 29, 149, 0.95), rgba(124, 58, 237, 0.85))',
    color: '#fff',
    padding: '13px 14px',
    borderBottom: '1px solid rgba(255,255,255,0.08)'
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  onlineDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#10b981',
    display: 'inline-block',
    boxShadow: '0 0 10px rgba(16, 185, 129, 0.7)'
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: '15px'
  },
  headerSubtitle: {
    fontSize: '12px',
    color: '#d8b4fe',
    marginTop: '2px'
  },
  hintRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    padding: '12px',
    borderBottom: '1px solid rgba(255,255,255,0.08)'
  },
  hintButton: {
    flex: '1 1 140px',
    border: '1px solid rgba(124, 58, 237, 0.5)',
    background: 'rgba(15, 23, 42, 0.55)',
    color: '#c084fc',
    borderRadius: '20px',
    padding: '8px 12px',
    cursor: 'pointer',
    fontSize: '12px',
    transition: 'all 0.3s ease'
  },
  messagesBox: {
    height: '280px',
    overflowY: 'auto',
    padding: '12px',
    background: 'rgba(15, 23, 42, 0.35)'
  },
  messageRow: {
    display: 'flex',
    marginBottom: '10px'
  },
  assistantBubble: {
    maxWidth: '85%',
    padding: '10px 12px',
    borderRadius: '12px',
    fontSize: '14px',
    lineHeight: '1.5',
    whiteSpace: 'pre-wrap',
    animation: 'messageIn 0.3s ease'
  },
  userBubble: {
    maxWidth: '85%',
    padding: '10px 12px',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    fontSize: '14px',
    lineHeight: '1.5',
    whiteSpace: 'pre-wrap',
    animation: 'messageIn 0.3s ease',
    boxShadow: '0 12px 24px rgba(124, 58, 237, 0.2)'
  },
  normalBubble: {
    background: 'rgba(255,255,255,0.07)',
    color: '#cbd5e1',
    border: '1px solid rgba(255,255,255,0.08)'
  },
  successBubble: {
    background: 'rgba(16,185,129,0.2)',
    color: '#6ee7b7',
    border: '1px solid rgba(16,185,129,0.35)'
  },
  errorBubble: {
    background: 'rgba(239,68,68,0.2)',
    color: '#fca5a5',
    border: '1px solid rgba(239,68,68,0.35)'
  },
  warningBubble: {
    background: 'rgba(245, 158, 11, 0.18)',
    color: '#fcd34d',
    border: '1px solid rgba(245, 158, 11, 0.35)'
  },
  infoBubble: {
    background: 'rgba(6,182,212,0.2)',
    color: '#67e8f9',
    border: '1px solid rgba(6,182,212,0.35)'
  },
  thinkingBubble: {
    minWidth: '170px'
  },
  thinkingRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px'
  },
  thinkingDots: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px'
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'currentColor',
    display: 'inline-block'
  },
  inputRow: {
    display: 'flex',
    gap: '8px',
    padding: '12px',
    borderTop: '1px solid rgba(255,255,255,0.08)',
    background: 'rgba(15, 23, 42, 0.55)'
  },
  input: {
    flex: 1,
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px',
    padding: '11px 12px',
    fontSize: '14px',
    outline: 'none',
    background: 'rgba(255,255,255,0.04)',
    color: '#f8fafc',
    fontFamily: "'Poppins', sans-serif"
  },
  sendButton: {
    border: 'none',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    padding: '11px 16px',
    cursor: 'pointer',
    fontWeight: 700,
    transition: 'all 0.3s ease'
  }
};

export default AIAssistant;
