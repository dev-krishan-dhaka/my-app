import React, { useEffect, useState } from 'react';

const avatarGradients = [
  'linear-gradient(135deg, #7c3aed, #a855f7)',
  'linear-gradient(135deg, #06b6d4, #3b82f6)',
  'linear-gradient(135deg, #10b981, #14b8a6)',
  'linear-gradient(135deg, #f59e0b, #ef4444)'
];

function Dashboard({ user, setUser }) {
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    dob: '',
    fatherName: '',
    motherName: '',
    phone: '',
    address: '',
    favFood: '',
    bio: ''
  });
  
  const [users, setUsers] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [conversationList, setConversationList] = useState([]);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const token = localStorage.getItem('token');

  // Fetch profile
  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/api/profile/${user.id || user._id}`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.status === 404) {
        setProfile(null);
        return;
      }

      const data = await res.json();
      setProfile(data);
      setProfileForm({
        dob: data.dob ? data.dob.split('T')[0] : '',
        fatherName: data.fatherName || '',
        motherName: data.motherName || '',
        phone: data.phone || '',
        address: data.address || '',
        favFood: data.favFood || '',
        bio: data.bio || ''
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  // Fetch all users
  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/api/users`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        return;
      }

      const data = await res.json();
      const filteredUsers = data.filter(u => u.id !== (user.id || user._id));
      setUsers(filteredUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  // Fetch inbox
  const fetchInbox = async () => {
    try {
      const res = await fetch(`${API_URL}/api/messages`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      setConversationList(data);
    } catch (error) {
      console.error('Error fetching inbox:', error);
    }
  };

  // Fetch chat messages with user
  const fetchChatMessages = async (userId) => {
    try {
      const res = await fetch(`${API_URL}/api/messages/${userId}`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      setChatMessages(data);
      return data;
    } catch (error) {
      console.error('Error fetching messages:', error);
      return null;
    }
  };

  useEffect(() => {
    if (activeTab === 'profile') {
      fetchProfile();
    } else if (activeTab === 'messages') {
      fetchUsers();
      fetchInbox();
    }
  }, [activeTab]);

  const handleSaveProfile = async () => {
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/api/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profileForm)
      });

      const data = await res.json();

      if (res.ok) {
        setProfile(data.profile);
        setShowEditModal(false);
        setStatusMessage('Profile saved successfully!');
        setTimeout(() => setStatusMessage(''), 3000);
      } else {
        setStatusMessage(data.message || 'Error saving profile');
      }
    } catch (error) {
      setStatusMessage('An error occurred. Please try again.');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const res = await fetch(`${API_URL}/api/messages/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          receiverId: selectedChat.id,
          message: newMessage
        })
      });

      if (res.ok) {
        setNewMessage('');
        await fetchChatMessages(selectedChat.id);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  // Mark messages as read
  const markMessagesAsRead = async (messages) => {
    const unreadMessages = messages.filter(msg => !msg.isRead && msg.receiverId === (user.id || user._id));
    for (const msg of unreadMessages) {
      try {
        await fetch(`${API_URL}/api/messages/${msg.id}/read`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
      } catch (error) {
        console.error('Error marking message as read:', error);
      }
    }
  };

  const handleSelectChat = async (user) => {
    setSelectedChat(user);
    const messages = await fetchChatMessages(user.id);
    if (messages) {
      await markMessagesAsRead(messages);
      // Refresh to show updated read status
      await fetchChatMessages(user.id);
    }
  };

  const pollMessages = () => {
    if (selectedChat) {
      fetchChatMessages(selectedChat.id);
    }
    if (conversationList.length > 0) {
      fetchInbox();
    }
  };

  useEffect(() => {
    if (activeTab === 'messages' && selectedChat) {
      const interval = setInterval(pollMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [activeTab, selectedChat]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (selectedChat && chatMessages.length > 0) {
      const messagesBox = document.querySelector('.messages-box');
      if (messagesBox) {
        messagesBox.scrollTop = messagesBox.scrollHeight;
      }
    }
  }, [chatMessages, selectedChat]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const getAvatarStyle = (name = 'U') => {
    const index = name.charCodeAt(0) % avatarGradients.length;
    return { background: avatarGradients[index] };
  };

  return (
    <>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .tab-button {
          transition: all 0.3s ease;
        }

        .chat-message {
          animation: fadeIn 0.3s ease;
        }

        .user-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }

        button:hover:not(:disabled) {
          transform: scale(1.02);
        }

        input:focus, textarea:focus {
          outline: none;
        }
      `}</style>

      <div style={styles.page}>
        <div style={styles.container}>
          {/* Navbar */}
          <div style={styles.navbar}>
            <div>
              <div style={styles.brand}>User Management Pro</div>
              <div style={styles.navSubtitle}>Secure workspace</div>
            </div>
            <div style={styles.navActions}>
              <div style={{ ...styles.avatar, ...getAvatarStyle(user.username) }}>
                {(user.username || 'U').charAt(0).toUpperCase()}
              </div>
              <button onClick={handleLogout} style={styles.logoutBtn}>
                Logout
              </button>
            </div>
          </div>

          {/* User Info */}
          <div style={styles.welcomeSection}>
            <h1 style={styles.welcomeTitle}>Hello, {user.username} 👋</h1>
            <p style={styles.welcomeSubtitle}>{user.email}</p>
          </div>

          {/* Tabs */}
          <div style={styles.tabsContainer}>
            <button
              onClick={() => setActiveTab('profile')}
              style={{
                ...styles.tabButton,
                ...(activeTab === 'profile' ? styles.activeTab : styles.inactiveTab)
              }}
              className="tab-button"
            >
              👤 Profile
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              style={{
                ...styles.tabButton,
                ...(activeTab === 'messages' ? styles.activeTab : styles.inactiveTab)
              }}
              className="tab-button"
            >
              💬 Messages
            </button>
          </div>

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div style={styles.tabContent}>
              <div style={styles.card}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Personal Information</h2>
                  <button onClick={() => {
                    setShowEditModal(true);
                    setProfileForm({
                      dob: profile?.dob ? profile.dob.split('T')[0] : '',
                      fatherName: profile?.fatherName || '',
                      motherName: profile?.motherName || '',
                      phone: profile?.phone || '',
                      address: profile?.address || '',
                      favFood: profile?.favFood || '',
                      bio: profile?.bio || ''
                    });
                  }} style={styles.editBtn}>
                    Edit Profile
                  </button>
                </div>

                <div style={styles.profileInfo}>
                  {profile?.dob && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>📅 Date of Birth:</span>
                      <span style={styles.value}>{new Date(profile.dob).toLocaleDateString()}</span>
                    </div>
                  )}
                  {profile?.fatherName && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>👨 Father Name:</span>
                      <span style={styles.value}>{profile.fatherName}</span>
                    </div>
                  )}
                  {profile?.motherName && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>👩 Mother Name:</span>
                      <span style={styles.value}>{profile.motherName}</span>
                    </div>
                  )}
                  {profile?.phone && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>📱 Phone:</span>
                      <span style={styles.value}>{profile.phone}</span>
                    </div>
                  )}
                  {profile?.address && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>🏠 Address:</span>
                      <span style={styles.value}>{profile.address}</span>
                    </div>
                  )}
                  {profile?.favFood && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>🍽️ Favourite Food:</span>
                      <span style={styles.value}>{profile.favFood}</span>
                    </div>
                  )}
                  {profile?.bio && (
                    <div style={styles.infoCard}>
                      <span style={styles.label}>📝 Bio:</span>
                      <span style={styles.value}>{profile.bio}</span>
                    </div>
                  )}
                  {!profile || (profile && !profile.dob && !profile.fatherName && !profile.motherName && !profile.phone && !profile.address && !profile.favFood && !profile.bio) ? (
                    <p style={styles.emptyMessage}>No profile information yet. Click "Edit Profile" to add details.</p>
                  ) : null}
                </div>

                {statusMessage && (
                  <div style={{...styles.message, ...(statusMessage.includes('successfully') ? styles.successMsg : styles.errorMsg)}}>
                    {statusMessage}
                  </div>
                )}
              </div>

              {/* Edit Profile Modal */}
              {showEditModal && (
                <div style={styles.modalOverlay}>
                  <div style={styles.modalBox}>
                    <div style={styles.modalHeader}>
                      <h2 style={styles.modalTitle}>Edit Profile</h2>
                      <button onClick={() => setShowEditModal(false)} style={styles.closeBtn}>×</button>
                    </div>
                    <div style={styles.modalForm}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>📅 Date of Birth</label>
                        <input
                          type="date"
                          value={profileForm.dob}
                          onChange={(e) => setProfileForm({...profileForm, dob: e.target.value})}
                          style={styles.modalInput}
                        />
                      </div>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>👨 Father Name</label>
                        <input
                          type="text"
                          value={profileForm.fatherName}
                          onChange={(e) => setProfileForm({...profileForm, fatherName: e.target.value})}
                          placeholder="Enter father's name"
                          style={styles.modalInput}
                        />
                      </div>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>👩 Mother Name</label>
                        <input
                          type="text"
                          value={profileForm.motherName}
                          onChange={(e) => setProfileForm({...profileForm, motherName: e.target.value})}
                          placeholder="Enter mother's name"
                          style={styles.modalInput}
                        />
                      </div>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>📱 Phone</label>
                        <input
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                          placeholder="Enter phone number"
                          style={styles.modalInput}
                        />
                      </div>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>🏠 Address</label>
                        <textarea
                          value={profileForm.address}
                          onChange={(e) => setProfileForm({...profileForm, address: e.target.value})}
                          placeholder="Enter your address"
                          style={{...styles.modalInput, minHeight: '80px'}}
                        />
                      </div>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>🍽️ Favourite Food</label>
                        <input
                          type="text"
                          value={profileForm.favFood}
                          onChange={(e) => setProfileForm({...profileForm, favFood: e.target.value})}
                          placeholder="Enter your favourite food"
                          style={styles.modalInput}
                        />
                      </div>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>📝 Bio</label>
                        <textarea
                          value={profileForm.bio}
                          onChange={(e) => setProfileForm({...profileForm, bio: e.target.value})}
                          placeholder="Tell us about yourself"
                          style={{...styles.modalInput, minHeight: '100px'}}
                        />
                      </div>
                      <div style={styles.modalButtons}>
                        <button onClick={handleSaveProfile} style={styles.saveBtn}>
                          Save Profile
                        </button>
                        <button onClick={() => setShowEditModal(false)} style={styles.cancelBtn}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MESSAGES TAB */}
          {activeTab === 'messages' && (
            <div style={styles.messagesContainer}>
              {!selectedChat ? (
                <div style={styles.card}>
                  <h2 style={styles.cardTitle}>💬 Chat with Others</h2>
                  {users.length === 0 ? (
                    <p style={styles.emptyMessage}>No users available.</p>
                  ) : (
                    <div style={styles.usersGrid}>
                      {users.map((u) => (
                        <div key={u.id} style={styles.userCard} className="user-card">
                          <div style={{ ...styles.userCardAvatar, ...getAvatarStyle(u.username) }}>
                            {(u.username || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div style={styles.userCardInfo}>
                            <div style={styles.userCardName}>{u.username}</div>
                            <div style={styles.userCardEmail}>{u.email}</div>
                          </div>
                          <button
                            onClick={() => handleSelectChat(u)}
                            style={styles.messageBtn}
                          >
                            Message
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div style={styles.chatContainer}>
                  <div style={styles.chatHeader}>
                    <button onClick={() => setSelectedChat(null)} style={styles.backBtn}>
                      ← Back
                    </button>
                    <div style={styles.chatHeaderInfo}>
                      <div style={{ ...styles.chatAvatar, ...getAvatarStyle(selectedChat.username) }}>
                        {(selectedChat.username || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={styles.chatHeaderName}>{selectedChat.username}</div>
                        <div style={styles.chatHeaderEmail}>{selectedChat.email}</div>
                      </div>
                    </div>
                  </div>

                  <div style={styles.messagesBox} className="messages-box">
                    {chatMessages.length === 0 ? (
                      <p style={styles.noMessagesText}>No messages yet. Start the conversation!</p>
                    ) : (
                      chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          style={{
                            ...styles.messageBubble,
                            ...(msg.senderId === (user.id || user._id) ? styles.myMessage : styles.theirMessage)
                          }}
                          className="chat-message"
                        >
                          {msg.senderId !== (user.id || user._id) && (
                            <div style={styles.senderName}>{msg.sender.username}</div>
                          )}
                          <div style={styles.msgText}>{msg.message}</div>
                          <div style={styles.msgFooter}>
                            <span style={styles.msgTime}>
                              {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                            </span>
                            {msg.senderId === (user.id || user._id) && (
                              <span style={styles.readStatus}>{msg.isRead ? '✓✓' : '✓'}</span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div style={styles.inputContainer}>
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      style={styles.messageInput}
                    />
                    <button onClick={handleSendMessage} style={styles.sendBtn}>
                      Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)',
    padding: '24px 16px 40px',
    fontFamily: "'Poppins', sans-serif"
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto'
  },
  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '28px',
    flexWrap: 'wrap'
  },
  brand: {
    fontSize: '24px',
    fontWeight: 700,
    background: 'linear-gradient(90deg, #7c3aed, #06b6d4)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  navSubtitle: {
    color: '#94a3b8',
    fontSize: '13px',
    marginTop: '4px'
  },
  navActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  avatar: {
    width: '42px',
    height: '42px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: 700,
    boxShadow: '0 12px 24px rgba(0,0,0,0.25)'
  },
  logoutBtn: {
    padding: '10px 16px',
    borderRadius: '12px',
    border: '1px solid rgba(239, 68, 68, 0.4)',
    background: 'transparent',
    color: '#fca5a5',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontWeight: 600
  },
  welcomeSection: {
    marginBottom: '24px'
  },
  welcomeTitle: {
    margin: 0,
    color: '#f1f5f9',
    fontSize: 'clamp(1.9rem, 4vw, 2.7rem)'
  },
  welcomeSubtitle: {
    margin: '8px 0 0',
    color: '#94a3b8',
    fontSize: '15px'
  },
  tabsContainer: {
    display: 'flex',
    gap: '12px',
    marginBottom: '24px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    paddingBottom: '12px'
  },
  tabButton: {
    padding: '12px 20px',
    borderRadius: '12px',
    border: 'none',
    background: 'transparent',
    color: '#f1f5f9',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '15px',
    transition: 'all 0.3s ease'
  },
  activeTab: {
    background: 'rgba(124, 58, 237, 0.3)',
    color: '#a78bfa',
    borderBottom: '2px solid #7c3aed'
  },
  inactiveTab: {
    color: '#94a3b8'
  },
  tabContent: {
    animation: 'fadeIn 0.5s ease'
  },
  card: {
    background: 'rgba(255, 255, 255, 0.05)',
    WebkitBackdropFilter: 'blur(20px)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '20px',
    boxShadow: '0 25px 50px rgba(0, 0, 0, 0.35)',
    padding: '24px',
    animation: 'fadeIn 0.5s ease'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  cardTitle: {
    margin: 0,
    color: '#f1f5f9',
    fontSize: '20px',
    fontWeight: 700
  },
  editBtn: {
    padding: '8px 16px',
    borderRadius: '10px',
    border: 'none',
    background: 'rgba(124, 58, 237, 0.3)',
    color: '#a78bfa',
    cursor: 'pointer',
    fontWeight: 600,
    transition: 'all 0.3s ease'
  },
  profileInfo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '16px'
  },
  infoCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '16px',
    background: 'rgba(255, 255, 255, 0.04)',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.08)'
  },
  infoRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '12px 16px',
    background: 'rgba(255, 255, 255, 0.04)',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.08)'
  },
  label: {
    color: '#94a3b8',
    fontSize: '13px',
    fontWeight: 600
  },
  value: {
    color: '#f1f5f9',
    fontSize: '15px'
  },
  emptyMessage: {
    color: '#94a3b8',
    textAlign: 'center',
    padding: '20px'
  },
  formContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  input: {
    padding: '12px 16px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    background: 'rgba(255, 255, 255, 0.08)',
    color: '#f1f5f9',
    fontFamily: "'Poppins', sans-serif",
    fontSize: '14px',
    transition: 'all 0.3s ease'
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px',
    gridColumn: '1 / -1',
    marginTop: '12px'
  },
  saveBtn: {
    padding: '12px 24px',
    borderRadius: '12px',
    border: 'none',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    cursor: 'pointer',
    fontWeight: 700,
    transition: 'all 0.3s ease'
  },
  cancelBtn: {
    padding: '12px 24px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    background: 'transparent',
    color: '#f1f5f9',
    cursor: 'pointer',
    fontWeight: 600,
    transition: 'all 0.3s ease'
  },
  message: {
    marginTop: '16px',
    padding: '12px 16px',
    borderRadius: '12px',
    textAlign: 'center',
    fontSize: '14px',
    fontWeight: 600
  },
  successMsg: {
    background: 'rgba(16, 185, 129, 0.2)',
    color: '#86efac',
    border: '1px solid rgba(16, 185, 129, 0.3)'
  },
  errorMsg: {
    background: 'rgba(239, 68, 68, 0.2)',
    color: '#fca5a5',
    border: '1px solid rgba(239, 68, 68, 0.3)'
  },
  messagesContainer: {
    animation: 'fadeIn 0.5s ease'
  },
  usersGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '16px',
    marginTop: '20px'
  },
  userCard: {
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '16px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    transition: 'all 0.3s ease',
    cursor: 'pointer'
  },
  userCardAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: 700,
    fontSize: '20px'
  },
  userCardInfo: {
    textAlign: 'center'
  },
  userCardName: {
    color: '#f1f5f9',
    fontWeight: 700,
    fontSize: '15px'
  },
  userCardEmail: {
    color: '#94a3b8',
    fontSize: '12px',
    marginTop: '4px'
  },
  messageBtn: {
    padding: '8px 16px',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    cursor: 'pointer',
    fontWeight: 600,
    width: '100%',
    transition: 'all 0.3s ease'
  },
  chatContainer: {
    background: 'rgba(255, 255, 255, 0.05)',
    WebkitBackdropFilter: 'blur(20px)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '20px',
    display: 'flex',
    flexDirection: 'column',
    height: '600px',
    animation: 'fadeIn 0.5s ease'
  },
  chatHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
  },
  backBtn: {
    padding: '8px 12px',
    borderRadius: '10px',
    border: 'none',
    background: 'transparent',
    color: '#f1f5f9',
    cursor: 'pointer',
    fontSize: '18px',
    fontWeight: 700
  },
  chatHeaderInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flex: 1
  },
  chatAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: 700
  },
  chatHeaderName: {
    color: '#f1f5f9',
    fontWeight: 700
  },
  chatHeaderEmail: {
    color: '#94a3b8',
    fontSize: '12px'
  },
  messagesBox: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  noMessagesText: {
    color: '#94a3b8',
    textAlign: 'center',
    margin: 'auto'
  },
  messageBubble: {
    padding: '12px 16px',
    borderRadius: '14px',
    maxWidth: '70%',
    wordWrap: 'break-word',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  myMessage: {
    alignSelf: 'flex-end',
    background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    color: '#fff',
    borderBottomRightRadius: '4px'
  },
  theirMessage: {
    alignSelf: 'flex-start',
    background: 'rgba(255, 255, 255, 0.1)',
    color: '#f1f5f9',
    borderBottomLeftRadius: '4px'
  },
  senderName: {
    fontSize: '12px',
    color: '#94a3b8',
    fontWeight: 600
  },
  msgText: {
    fontSize: '14px',
    wordBreak: 'break-word'
  },
  msgFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '4px'
  },
  msgTime: {
    fontSize: '11px',
    opacity: 0.7
  },
  readStatus: {
    fontSize: '11px',
    marginLeft: '4px'
  },
  inputContainer: {
    display: 'flex',
    gap: '12px',
    padding: '16px 20px',
    borderTop: '1px solid rgba(255, 255, 255, 0.1)'
  },
  messageInput: {
    flex: 1,
    padding: '12px 16px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    background: 'rgba(255, 255, 255, 0.08)',
    color: '#f1f5f9',
    fontFamily: "'Poppins', sans-serif",
    fontSize: '14px'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    background: 'rgba(0,0,0,0.75)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalBox: {
    background: '#1a1a2e',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    padding: '32px',
    width: '500px',
    maxWidth: '90vw',
    maxHeight: '80vh',
    overflowY: 'auto'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px'
  },
  modalTitle: {
    margin: 0,
    color: '#f1f5f9',
    fontSize: '24px',
    fontWeight: 700
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#f1f5f9',
    fontSize: '28px',
    cursor: 'pointer',
    padding: '0',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalForm: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '16px'
  },
  modalInput: {
    width: '100%',
    padding: '12px',
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '8px',
    color: '#f1f5f9',
    fontFamily: "'Poppins', sans-serif",
    fontSize: '14px'
  },
  modalButtons: {
    display: 'flex',
    gap: '12px',
    marginTop: '12px'
  }
};

export default Dashboard;