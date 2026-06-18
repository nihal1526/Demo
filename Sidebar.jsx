import React, { useState } from 'react';

export default function Sidebar({
  agents,
  activeAgentId,
  onSelectAgent,
  onAddAgent,
  onDeleteAgent,
  onClearHistory,
  theme,
  onToggleTheme,
  onToggleConfig
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentWebhook, setNewAgentWebhook] = useState('');

  const filteredAgents = agents.filter(agent =>
    agent.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newAgentName.trim()) return;
    onAddAgent({
      name: newAgentName.trim(),
      webhookUrl: newAgentWebhook.trim(),
      statusText: 'active',
      avatarText: newAgentName.trim().substring(0, 2).toUpperCase()
    });
    setNewAgentName('');
    setNewAgentWebhook('');
    setShowAddForm(false);
  };

  return (
    <div className="sidebar-left">
      {/* SaaS Sidebar Header */}
      <div className="header-bar">
        <div className="header-profile-section">
          {/* Dashboard Icon */}
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            backgroundColor: 'var(--accent-primary)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '15px'
          }}>
            ⚡
          </div>
          <div className="header-info">
            <span className="header-title" style={{ fontWeight: '700', fontSize: '14px', letterSpacing: '-0.3px' }}>AgentSync</span>
            <span className="header-status" style={{ fontSize: '11px' }}>
              Sandbox Console
            </span>
          </div>
        </div>
        
        <div className="header-actions">
          {/* Add Agent Trigger Button */}
          <button 
            className={`input-icon-btn ${showAddForm ? 'active' : ''}`}
            onClick={() => setShowAddForm(!showAddForm)}
            title="Create New Agent Route"
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 16, height: 16 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>

          {/* Theme Toggle Button */}
          <button 
            className="input-icon-btn" 
            onClick={onToggleTheme} 
            title={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          >
            {theme === 'dark' ? (
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 16, height: 16 }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            ) : (
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 16, height: 16 }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>

          {/* Clear Conversations Button */}
          <button 
            className="input-icon-btn" 
            onClick={onClearHistory} 
            title="Wipe Chat logs"
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 16, height: 16 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Modern Pop-up Agent Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-header)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            New Chatbot Agent
          </div>
          <input
            type="text"
            placeholder="Agent Name (e.g. Support Bot)"
            value={newAgentName}
            onChange={(e) => setNewAgentName(e.target.value)}
            className="form-control"
            required
            style={{ padding: '8px 12px', fontSize: '12.5px' }}
          />
          <input
            type="url"
            placeholder="Webhook URL (optional)"
            value={newAgentWebhook}
            onChange={(e) => setNewAgentWebhook(e.target.value)}
            className="form-control"
            style={{ padding: '8px 12px', fontSize: '12.5px' }}
          />
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button 
              type="button" 
              onClick={() => setShowAddForm(false)} 
              className="btn-add-header" 
              style={{ padding: '4px 10px', border: 'none', fontSize: '11.5px' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary" 
              style={{ padding: '6px 14px', borderRadius: '6px', fontSize: '11.5px', boxShadow: 'none' }}
            >
              Add Agent
            </button>
          </div>
        </form>
      )}

      {/* Search Widget */}
      <div className="search-container">
        <div className="search-box">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search active agents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Custom Agent Navigation Items */}
      <div className="chat-list">
        {filteredAgents.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No agents configured
          </div>
        ) : (
          filteredAgents.map(agent => {
            const lastMessage = agent.messages && agent.messages.length > 0 
              ? agent.messages[agent.messages.length - 1] 
              : null;
            
            return (
              <div
                key={agent.id}
                className={`chat-item ${agent.id === activeAgentId ? 'active' : ''}`}
                onClick={() => onSelectAgent(agent.id)}
                style={{ position: 'relative' }}
              >
                <div 
                  className="avatar" 
                  style={{ 
                    backgroundColor: agent.id === 'simulator-bot' ? 'rgba(111, 66, 193, 0.15)' : 'rgba(99, 102, 241, 0.15)', 
                    color: agent.id === 'simulator-bot' ? '#c084fc' : '#818cf8',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    border: '1px solid currentColor'
                  }}
                >
                  {agent.avatarText || agent.name.substring(0, 2).toUpperCase()}
                </div>
                
                <div className="chat-item-details">
                  <div className="chat-item-header">
                    <span className="chat-item-name">{agent.name}</span>
                    <span className="chat-item-time">
                      {lastMessage ? new Date(lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : ''}
                    </span>
                  </div>
                  
                  <div className="chat-item-body">
                    <span className="chat-item-message">
                      {lastMessage ? (
                        lastMessage.sender === 'user' ? `You: ${lastMessage.text}` : lastMessage.text
                      ) : (
                        `Status: ${agent.statusText}`
                      )}
                    </span>
                    
                    {agent.webhookUrl ? (
                      <span className="chat-item-webhook-badge active" title={agent.webhookUrl}>
                        API
                      </span>
                    ) : (
                      <span className="chat-item-webhook-badge" title="Local Simulator active">
                        Mock
                      </span>
                    )}
                  </div>
                </div>

                {/* Delete Agent Icon Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteAgent(agent.id);
                  }}
                  className="input-icon-btn delete-agent-btn"
                  title={`Delete ${agent.name}`}
                  style={{
                    padding: '6px',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 14, height: 14, color: 'var(--accent-error)' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
