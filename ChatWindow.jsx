import React, { useState, useRef, useEffect } from 'react';

// Basic parser for WhatsApp-style markdown: *bold*, _italics_, ~strike~, `code`, and ```code blocks```
function formatMessage(text) {
  if (!text) return '';
  
  let formatted = text;

  // 1. Code blocks: ```js ... ```
  formatted = formatted.replace(/```([\s\S]+?)```/g, (match, code) => {
    return `<pre><code>${escapeHTML(code.trim())}</code></pre>`;
  });

  // 2. Inline code: `code`
  formatted = formatted.replace(/`([^`]+)`/g, (match, code) => {
    return `<code>${escapeHTML(code)}</code>`;
  });

  // 3. Bold: *text*
  formatted = formatted.replace(/\*([^*]+)\*/g, '<strong>$1</strong>');

  // 4. Italics: _text_
  formatted = formatted.replace(/_([^_]+)_/g, '<em>$1</em>');

  // 5. Strikethrough: ~text~
  formatted = formatted.replace(/~([^~]+)~/g, '<del>$1</del>');

  // 6. Blockquote: > text
  if (formatted.startsWith('&gt; ') || formatted.startsWith('> ')) {
    formatted = `<blockquote>${formatted.substring(formatted.indexOf(' ') + 1)}</blockquote>`;
  }

  // Convert newlines to breaks (except inside pre blocks)
  return formatted.split('\n').map((line, i) => {
    if (line.startsWith('<pre>') || line.endsWith('</pre>') || line.startsWith('<blockquote>') || line.endsWith('</blockquote>')) {
      return line;
    }
    return line + '<br/>';
  }).join('');
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export default function ChatWindow({
  agent,
  onSendMessage,
  onToggleConfig,
  isConfigOpen
}) {
  const [inputText, setInputText] = useState('');
  const [showEmojiTray, setShowEmojiTray] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  
  // File upload states
  const [attachedFile, setAttachedFile] = useState(null);
  const [lightboxFile, setLightboxFile] = useState(null);
  
  const messagesEndRef = useRef(null);
  const recordTimerRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [agent?.messages, agent?.typing]);

  // Voice note timer logic
  useEffect(() => {
    if (isRecording) {
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(recordTimerRef.current);
      setRecordSeconds(0);
    }
    return () => clearInterval(recordTimerRef.current);
  }, [isRecording]);

  // Adjust textarea height automatically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputText]);

  if (!agent) {
    return (
      <div className="welcome-screen">
        <svg className="welcome-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <h1 className="welcome-title">AI Agent Sandbox Tester</h1>
        <p className="welcome-subtitle">
          A premium SaaS playground to trace, log, and validate your AI Agent Webhook triggers.
          Perfect for inspecting inputs, checking memory session IDs, and debugging JSON outputs from n8n or custom flow architectures.
        </p>
        <div style={{ color: 'var(--text-muted)', fontSize: '13px', borderTop: '1px solid var(--border-color)', paddingTop: '15px' }}>
          Select an agent in the left sidebar or create a new route configuration to get started.
        </div>
      </div>
    );
  }

  const handleSend = () => {
    if (!inputText.trim() && !attachedFile) return;
    onSendMessage(inputText, attachedFile);
    setInputText('');
    setAttachedFile(null);
    setShowEmojiTray(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Trigger File Input Click
  const handleAttachmentClick = (acceptTypes) => {
    setShowAttachmentMenu(false);
    if (fileInputRef.current) {
      fileInputRef.current.accept = acceptTypes;
      fileInputRef.current.click();
    }
  };

  // Handle selected file logic
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setAttachedFile({
        name: file.name,
        size: file.size,
        type: file.type,
        url: event.target.result // Base64 Data URL
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleVoiceRecording = () => {
    if (isRecording) {
      const durationStr = `${Math.floor(recordSeconds / 60)}:${String(recordSeconds % 60).padStart(2, '0')}`;
      onSendMessage(`🎤 Simulated Voice Note (${durationStr})`);
      setIsRecording(false);
    } else {
      setIsRecording(true);
    }
  };

  const addEmoji = (emoji) => {
    setInputText(prev => prev + emoji);
  };

  const formatDuration = (sec) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // Quick Prompt template triggers
  const triggerQuickPrompt = (promptText) => {
    onSendMessage(promptText);
  };

  return (
    <div className="chat-area">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {/* Modern SaaS Header */}
      <div className="header-bar">
        <div className="header-profile-section">
          <div 
            className="avatar" 
            style={{ 
              backgroundColor: agent.id === 'simulator-bot' ? 'rgba(168, 85, 247, 0.15)' : 'rgba(99, 102, 241, 0.15)', 
              color: agent.id === 'simulator-bot' ? '#c084fc' : '#818cf8',
              fontWeight: 'bold',
              border: '1px solid currentColor',
              borderRadius: '6px'
            }}
          >
            {agent.avatarText || agent.name.substring(0, 2).toUpperCase()}
          </div>
          <div className="header-info">
            <span className="header-title">{agent.name}</span>
            <span className="header-status">
              {agent.typing ? (
                <span className="header-status typing">Agent is typing response...</span>
              ) : agent.webhookUrl ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--accent-success)' }}></span>
                  Endpoint: {agent.webhookUrl}
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--text-muted)' }}></span>
                  Simulator mode active
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="header-actions">
          {/* Webhook Endpoint indicator card */}
          {agent.chatId && (
            <div 
              style={{
                fontSize: '11px',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                padding: '4px 8px',
                color: 'var(--text-secondary)',
                fontFamily: 'var(--font-mono)',
                marginRight: '8px',
                display: 'none' // Hidden on narrow viewports but loaded
              }}
              className="chat-id-badge"
            >
              Session: {agent.chatId}
            </div>
          )}

          {/* Webhook Settings Panel button */}
          <button 
            className={`input-icon-btn ${isConfigOpen ? 'active' : ''}`}
            onClick={onToggleConfig}
            title="Endpoint Settings"
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 18, height: 18 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages Canvas */}
      <div className="messages-container">
        {/* Intro notice banner */}
        <div className="system-alert">
          ⚡ Sandbox active. Outgoing HTTP network payloads and incoming parsed strings are tracked below.
        </div>

        {agent.messages.length === 0 && (
          <div className="system-date-separator">Conversation Started</div>
        )}

        {agent.messages.map((msg, index) => {
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className={`system-alert ${msg.subType === 'error' ? 'error' : ''}`}>
                {msg.text}
              </div>
            );
          }

          const showDateSeparator = index === 0 || 
            new Date(agent.messages[index - 1].timestamp).toDateString() !== new Date(msg.timestamp).toDateString();

          return (
            <React.Fragment key={msg.id}>
              {showDateSeparator && (
                <div className="system-date-separator">
                  {new Date(msg.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              )}
              
              {/* SaaS message box with headers */}
              <div className={`message-bubble ${msg.sender === 'user' ? 'sent' : 'received'}`}>
                {/* Bubble Sender Label */}
                <div style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  color: msg.sender === 'user' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '4px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span>{msg.sender === 'user' ? 'CLIENT REQUEST' : 'AGENT REPLY'}</span>
                  {msg.sender === 'agent' && (
                    <span style={{ fontSize: '9px', fontWeight: 'normal', color: 'var(--text-muted)' }}>
                      JSON Path Parsed
                    </span>
                  )}
                </div>

                {/* File Attachment Render */}
                {msg.file && (
                  <div style={{ width: '100%' }}>
                    {msg.file.type.startsWith('image/') ? (
                      <div style={{ marginBottom: '8px', borderRadius: '8px', overflow: 'hidden', maxWidth: '300px', maxHeight: '250px', border: '1px solid var(--border-color)' }}>
                        <img 
                          src={msg.file.url} 
                          alt={msg.file.name} 
                          style={{ width: '100%', height: '100%', maxHeight: '250px', objectFit: 'contain', display: 'block', cursor: 'pointer', backgroundColor: 'rgba(0,0,0,0.1)' }} 
                          onClick={() => setLightboxFile({ url: msg.file.url, name: msg.file.name })} 
                        />
                      </div>
                    ) : (
                      <div 
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          backgroundColor: 'var(--bg-app)',
                          padding: '12px',
                          borderRadius: '8px',
                          marginBottom: '8px',
                          border: '1px solid var(--border-color)',
                          cursor: 'pointer',
                          transition: 'var(--transition-fast)'
                        }} 
                        onClick={(e) => {
                          e.stopPropagation();
                          const link = document.createElement('a');
                          link.href = msg.file.url;
                          link.download = msg.file.name;
                          link.style.display = 'none';
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="file-card"
                        title="Download file"
                      >
                        <span style={{ fontSize: '24px' }}>📄</span>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-primary)' }}>
                            {msg.file.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {(msg.file.size / 1024).toFixed(1)} KB • Download
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {msg.text && (
                  <div 
                    className="message-text"
                    dangerouslySetInnerHTML={{ __html: formatMessage(msg.text) }}
                  />
                )}
                
                <div className="message-meta">
                  <span>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
                  </span>
                  
                  {msg.sender === 'user' && (
                    <span>
                      {msg.status === 'sent' && (
                        <svg viewBox="0 0 16 15" width="14" height="14" fill="currentColor">
                          <path fill="currentColor" d="M10.91 3.264a.5.5 0 0 0-.705.024L5.592 8.784L3.8 6.91a.5.5 0 0 0-.72.693l2.16 2.24a.5.5 0 0 0 .713-.016l4.98-5.86a.5.5 0 0 0-.023-.703z"/>
                        </svg>
                      )}
                      {msg.status === 'delivered' && (
                        <svg viewBox="0 0 16 15" width="14" height="14" fill="currentColor">
                          <path fill="currentColor" d="M15.01 3.316a.5.5 0 0 0-.707-.022L9.28 8.858L7.887 7.43a.5.5 0 1 0-.717.698l1.719 1.755a.5.5 0 0 0 .714-.012l5.385-6.072a.5.5 0 0 0-.177-.483zM10.01 3.316a.5.5 0 0 0-.707-.022L4.28 8.858L2.887 7.43a.5.5 0 1 0-.717.698l1.719 1.755a.5.5 0 0 0 .714-.012l5.385-6.072a.5.5 0 0 0-.177-.483z"/>
                        </svg>
                      )}
                      {msg.status === 'read' && (
                        <svg className="check-read" viewBox="0 0 16 15" width="14" height="14" fill="currentColor">
                          <path fill="currentColor" d="M15.01 3.316a.5.5 0 0 0-.707-.022L9.28 8.858L7.887 7.43a.5.5 0 1 0-.717.698l1.719 1.755a.5.5 0 0 0 .714-.012l5.385-6.072a.5.5 0 0 0-.177-.483zM10.01 3.316a.5.5 0 0 0-.707-.022L4.28 8.858L2.887 7.43a.5.5 0 1 0-.717.698l1.719 1.755a.5.5 0 0 0 .714-.012l5.385-6.072a.5.5 0 0 0-.177-.483z"/>
                        </svg>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        })}

        {/* Typing Bubble */}
        {agent.typing && (
          <div className="typing-bubble">
            <span className="typing-dot"></span>
            <span className="typing-dot"></span>
            <span className="typing-dot"></span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Attachment Submenu Drawer */}
      {showAttachmentMenu && (
        <div className="attachment-panel" style={{ bottom: '80px', left: '24px' }}>
          <div className="attachment-item" onClick={() => handleAttachmentClick('*/*')}>
            <svg fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" /></svg>
            Attach Document
          </div>
          <div className="attachment-item" onClick={() => handleAttachmentClick('image/*')}>
            <svg fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" /></svg>
            Attach Image File
          </div>
        </div>
      )}

      {/* Emoji Submenu Tray */}
      {showEmojiTray && (
        <div className="attachment-panel" style={{ bottom: '80px', left: '70px', width: '280px', flexFlow: 'row wrap', display: 'flex', gap: '8px' }}>
          {['🤖', '💬', '🚀', '🔥', '⚙️', '👍', '👋', '🎉', '💡', '⚠️', '❤️', '✅', '❌', '👀', '📌', '🔍'].map(emoji => (
            <span 
              key={emoji} 
              style={{ fontSize: '20px', cursor: 'pointer', padding: '4px' }} 
              onClick={() => addEmoji(emoji)}
            >
              {emoji}
            </span>
          ))}
        </div>
      )}

      {/* Attachment Selected Preview Deck */}
      {attachedFile && (
        <div style={{
          padding: '12px 24px',
          backgroundColor: 'var(--bg-header)',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          zIndex: 5
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, overflow: 'hidden' }}>
            {attachedFile.type.startsWith('image/') ? (
              <img 
                src={attachedFile.url} 
                alt="Upload thumbnail" 
                style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover', border: '1px solid var(--border-color)' }} 
              />
            ) : (
              <div 
                style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '6px', 
                  backgroundColor: 'var(--accent-primary)', 
                  color: '#fff', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  fontSize: '18px'
                }}
              >
                📄
              </div>
            )}
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-primary)' }}>
                {attachedFile.name}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {(attachedFile.size / 1024).toFixed(1)} KB • Attachment Loaded
              </div>
            </div>
          </div>
          <button 
            onClick={() => setAttachedFile(null)} 
            className="btn-remove-header"
            style={{ 
              backgroundColor: 'rgba(244, 63, 94, 0.1)', 
              borderRadius: '6px', 
              width: '28px', 
              height: '28px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              border: 'none',
              cursor: 'pointer'
            }}
            title="Cancel upload"
          >
            <span style={{ color: 'var(--accent-error)', fontSize: '11px' }}>❌</span>
          </button>
        </div>
      )}

      {/* Input Panel with SaaS Quick Prompts */}
      <div className="input-bar">
        
        {/* Quick Prompts Deck (Highly user friendly feature) */}
        {!isRecording && !attachedFile && (
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center', fontWeight: 'bold', textTransform: 'uppercase', marginRight: '4px' }}>
              Prompts:
            </span>
            <button 
              className="tag-badge" 
              onClick={() => triggerQuickPrompt('Hello chatbot! Are you ready for some webhook tests?')}
              type="button"
            >
              👋 Greet Agent
            </button>
            <button 
              className="tag-badge" 
              onClick={() => triggerQuickPrompt('Let\'s test some formatting capabilities:\n\n*Bold*, _Italic_, and ~Strikethrough~.\n\n> This is a blockquote simulation.\n\nEnjoy!')}
              type="button"
            >
              📝 Test Markdown
            </button>
            <button 
              className="tag-badge" 
              onClick={() => triggerQuickPrompt('Write a quick JavaScript function to print hello world inside code brackets.')}
              type="button"
            >
              💻 Test Code Block
            </button>
          </div>
        )}

        <div className="input-container-row">
          {/* Emoji Button */}
          <button 
            type="button"
            className={`input-icon-btn ${showEmojiTray ? 'active' : ''}`}
            onClick={() => { setShowEmojiTray(!showEmojiTray); setShowAttachmentMenu(false); }}
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 20, height: 20 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          {/* Attachment Button */}
          <button 
            type="button"
            className={`input-icon-btn ${showAttachmentMenu ? 'active' : ''}`}
            onClick={() => { setShowAttachmentMenu(!showAttachmentMenu); setShowEmojiTray(false); }}
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 20, height: 20 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>

          {/* Multi-line Auto-sizing prompt Area */}
          <div className="input-container">
            {isRecording ? (
              <div style={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between', color: 'var(--accent-error)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="typing-dot" style={{ backgroundColor: 'var(--accent-error)' }}></span>
                  <span style={{ fontSize: '13px', fontWeight: 'bold' }}>Recording Voice Simulation...</span>
                </div>
                <span style={{ fontSize: '13px', fontWeight: '700' }}>{formatDuration(recordSeconds)}</span>
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                rows={1}
                placeholder={attachedFile ? "Add a file caption..." : "Write a prompt, or paste JSON... (Shift+Enter for newline)"}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            )}
          </div>

          {/* Send / Microphone Actions */}
          {(inputText.trim() === '' && !attachedFile) ? (
            <button 
              type="button"
              className={`input-icon-btn ${isRecording ? 'active' : ''}`} 
              onClick={toggleVoiceRecording}
              style={isRecording ? { color: 'var(--accent-error)', backgroundColor: 'rgba(244,63,94,0.1)', borderColor: 'rgba(244,63,94,0.2)' } : {}}
              title={isRecording ? "Send recording" : "Record voice input"}
            >
              {isRecording ? (
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 20, height: 20 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 11l3-3m0 0l3 3m-3-3v8m0-13a9 9 0 110 18 9 9 0 010-18z" />
                </svg>
              ) : (
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 20, height: 20 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              )}
            </button>
          ) : (
            <button 
              type="button"
              className="btn-primary" 
              onClick={handleSend} 
              title="Run Agent Trigger"
              style={{ height: '42px', padding: '0 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <span>Send</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M1.101 21.757L23.8 12.028 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Lightbox Modal Image Preview (In-App Modal) */}
      {lightboxFile && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            cursor: 'zoom-out'
          }}
          onClick={() => setLightboxFile(null)}
        >
          {/* Close button */}
          <button 
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#fff',
              fontSize: '20px',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.2s'
            }}
            onClick={() => setLightboxFile(null)}
          >
            ✕
          </button>
          
          {/* Image */}
          <img 
            src={lightboxFile.url} 
            alt={lightboxFile.name} 
            style={{ 
              maxWidth: '90%', 
              maxHeight: '80%', 
              objectFit: 'contain',
              borderRadius: '8px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
            }} 
            onClick={(e) => e.stopPropagation()} 
          />
          
          {/* File description caption */}
          <div style={{ marginTop: '16px', color: '#fff', fontSize: '14px', fontWeight: '600', fontFamily: 'var(--font-secondary)' }}>
            {lightboxFile.name}
          </div>
        </div>
      )}
    </div>
  );
}
