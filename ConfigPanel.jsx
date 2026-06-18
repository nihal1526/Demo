import React, { useState, useEffect, useRef } from 'react';

export default function ConfigPanel({
  agent,
  onUpdateAgent,
  onClose,
  isOpen
}) {
  const [name, setName] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [method, setMethod] = useState('POST');
  const [headers, setHeaders] = useState([]);
  const [bodyTemplate, setBodyTemplate] = useState('{\n  "message": "{{message}}",\n  "chatId": "{{chatId}}",\n  "timestamp": "{{timestamp}}"\n}');
  const [responsePath, setResponsePath] = useState('output');
  const [forceSimulate, setForceSimulate] = useState(false);
  const [latency, setLatency] = useState(1000);
  const [chatId, setChatId] = useState('');

  const bodyTemplateRef = useRef(null);

  // Sync state with selected agent
  useEffect(() => {
    if (agent) {
      setName(agent.name || '');
      setWebhookUrl(agent.webhookUrl || '');
      setMethod(agent.method || 'POST');
      setBodyTemplate(agent.bodyTemplate || '{\n  "message": "{{message}}",\n  "chatId": "{{chatId}}",\n  "timestamp": "{{timestamp}}"\n}');
      setResponsePath(agent.responsePath || 'output');
      setForceSimulate(!!agent.forceSimulate);
      setLatency(agent.latency || 1000);
      setChatId(agent.chatId || '');

      // Convert headers object to key-value array for layout
      if (agent.headers) {
        const headerList = Object.entries(agent.headers).map(([key, value]) => ({
          id: Math.random().toString(),
          key,
          value
        }));
        setHeaders(headerList);
      } else {
        setHeaders([]);
      }
    }
  }, [agent?.id]); // Trigger when selected agent ID changes

  if (!agent) return null;

  const triggerUpdate = (updatedFields) => {
    onUpdateAgent(agent.id, updatedFields);
  };

  const handleFieldChange = (field, value) => {
    if (field === 'name') setName(value);
    if (field === 'webhookUrl') setWebhookUrl(value);
    if (field === 'method') setMethod(value);
    if (field === 'bodyTemplate') setBodyTemplate(value);
    if (field === 'responsePath') setResponsePath(value);
    if (field === 'forceSimulate') setForceSimulate(value);
    if (field === 'latency') setLatency(value);
    if (field === 'chatId') setChatId(value);

    triggerUpdate({ [field]: value });
  };

  // Cursor insertion logic for body templates
  const handleInsertTag = (tag) => {
    const textarea = bodyTemplateRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);

    const newTemplate = before + tag + after;
    setBodyTemplate(newTemplate);
    triggerUpdate({ bodyTemplate: newTemplate });

    // Reset cursor selection position
    setTimeout(() => {
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + tag.length;
    }, 0);
  };

  // Headers editing functions
  const handleAddHeader = () => {
    const updatedHeaders = [...headers, { id: Math.random().toString(), key: '', value: '' }];
    setHeaders(updatedHeaders);
    saveHeaders(updatedHeaders);
  };

  const handleHeaderChange = (id, field, value) => {
    const updatedHeaders = headers.map(h => {
      if (h.id === id) {
        return { ...h, [field]: value };
      }
      return h;
    });
    setHeaders(updatedHeaders);
    saveHeaders(updatedHeaders);
  };

  const handleRemoveHeader = (id) => {
    const updatedHeaders = headers.filter(h => h.id !== id);
    setHeaders(updatedHeaders);
    saveHeaders(updatedHeaders);
  };

  const saveHeaders = (headerList) => {
    const headersObj = {};
    headerList.forEach(h => {
      if (h.key.trim()) {
        headersObj[h.key.trim()] = h.value;
      }
    });
    triggerUpdate({ headers: headersObj });
  };

  return (
    <div className={`config-sidebar ${!isOpen ? 'collapsed' : ''}`}>
      {/* Header */}
      <div className="config-header">
        <button 
          className="input-icon-btn" 
          onClick={onClose} 
          title="Close Settings Drawer"
          style={{ background: 'none', border: 'none' }}
        >
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 18, height: 18 }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2>Endpoint Settings</h2>
      </div>

      {/* Agent Setup Card Section */}
      <div className="config-section">
        <span className="config-section-title">Agent Settings</span>
        
        <div className="form-group">
          <label>Name</label>
          <input
            type="text"
            className="form-control"
            value={name}
            onChange={(e) => handleFieldChange('name', e.target.value)}
            placeholder="Agent Name"
          />
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Chat Session ID (chatId)</span>
            <button 
              type="button" 
              onClick={() => handleFieldChange('chatId', 'chat-' + Math.random().toString(36).substring(2, 9))} 
              className="btn-add-header" 
              style={{ padding: '2px 6px', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px' }}
              title="Generate fresh session ID to clear chatbot memory"
            >
              🔄 Reset
            </button>
          </label>
          <input
            type="text"
            className="form-control code"
            value={chatId}
            onChange={(e) => handleFieldChange('chatId', e.target.value)}
            placeholder="e.g. chat-12345"
          />
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Used to load and verify persistent memory.
          </span>
        </div>
      </div>

      {/* Webhook Connection Section */}
      <div className="config-section">
        <span className="config-section-title">API Connection</span>

        <div className="form-group">
          <label>Webhook URL (n8n node URL)</label>
          <input
            type="url"
            className="form-control"
            value={webhookUrl}
            onChange={(e) => handleFieldChange('webhookUrl', e.target.value)}
            placeholder="https://n8n.example.com/webhook/..."
          />
        </div>

        <div className="form-group">
          <label>Method</label>
          <select
            className="form-control"
            value={method}
            onChange={(e) => handleFieldChange('method', e.target.value)}
          >
            <option value="POST">POST (Standard)</option>
            <option value="GET">GET</option>
            <option value="PUT">PUT</option>
          </select>
        </div>

        {/* Custom Header Grid */}
        <div className="form-group">
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>HTTP Headers</span>
            <button type="button" onClick={handleAddHeader} className="btn-add-header" style={{ padding: '2px 6px', fontSize: '10px' }}>
              + Add Header
            </button>
          </label>
          
          <div className="headers-grid">
            {headers.map((h) => (
              <div key={h.id} className="header-row">
                <input
                  type="text"
                  placeholder="Key"
                  className="form-control"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                  value={h.key}
                  onChange={(e) => handleHeaderChange(h.id, 'key', e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Value"
                  className="form-control"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                  value={h.value}
                  onChange={(e) => handleHeaderChange(h.id, 'value', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveHeader(h.id)}
                  className="btn-remove-header"
                  title="Delete Header"
                >
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 14, height: 14 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* JSON Payload Editor Section with Token Insertions */}
      <div className="config-section">
        <span className="config-section-title">Request Payload</span>

        <div className="form-group">
          <label>Body Template (JSON Format)</label>
          <textarea
            ref={bodyTemplateRef}
            className="form-control code"
            rows={7}
            value={bodyTemplate}
            onChange={(e) => handleFieldChange('bodyTemplate', e.target.value)}
            placeholder='{"message": "{{message}}"}'
          />
          <div className="template-tags-row">
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', width: '100%', marginBottom: '2px' }}>
              Click token to insert at cursor:
            </span>
            <button type="button" className="tag-badge" onClick={() => handleInsertTag('{{message}}')}>message</button>
            <button type="button" className="tag-badge" onClick={() => handleInsertTag('{{chatId}}')}>chatId</button>
            <button type="button" className="tag-badge" onClick={() => handleInsertTag('{{timestamp}}')}>timestamp</button>
            <button type="button" className="tag-badge" onClick={() => handleInsertTag('{{fileId}}')}>fileId</button>
            <button type="button" className="tag-badge" onClick={() => handleInsertTag('{{fileName}}')}>fileName</button>
            <button type="button" className="tag-badge" onClick={() => handleInsertTag('{{fileUrl}}')}>fileUrl</button>
          </div>
        </div>

        <div className="form-group">
          <label>Response JSON Path selector</label>
          <input
            type="text"
            className="form-control code"
            value={responsePath}
            onChange={(e) => handleFieldChange('responsePath', e.target.value)}
            placeholder="output"
          />
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Path to extract response text. E.g. <code>output</code>, <code>reply</code>, or <code>choices[0].message.content</code>.
          </span>
        </div>
      </div>

      {/* Latency & Local simulations */}
      <div className="config-section">
        <span className="config-section-title">Simulation Configuration</span>
        
        <div className="toggle-group">
          <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>Force Mock Reply</span>
          <label className="switch">
            <input
              type="checkbox"
              checked={forceSimulate}
              onChange={(e) => handleFieldChange('forceSimulate', e.target.checked)}
            />
            <span className="slider"></span>
          </label>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '-8px' }}>
          When enabled, the sandbox generates local responses without triggering webhooks.
        </span>

        <div className="form-group" style={{ marginTop: '10px' }}>
          <label style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Simulated Latency</span>
            <span className="range-val">{latency}ms</span>
          </label>
          <div className="range-slider-container">
            <input
              type="range"
              min="0"
              max="5000"
              step="100"
              value={latency}
              onChange={(e) => handleFieldChange('latency', parseInt(e.target.value, 10))}
            />
          </div>
        </div>
      </div>

      {/* CORS troubleshoot panel */}
      <div className="config-section" style={{ borderBottom: 'none' }}>
        <div className="cors-warning-banner">
          <div className="cors-warning-title">
            <svg fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" style={{ width: 14, height: 14 }}><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
            n8n Webhook Troubleshoot
          </div>
          <p style={{ lineHeight: '1.4' }}>
            Direct browser connections will trigger CORS exceptions if n8n is not configured to accept localhost headers.
          </p>
          <ol style={{ paddingLeft: '16px', margin: '4px 0', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <li>Install a browser extension like <em>"Allow CORS"</em> for instant bypass.</li>
            <li>Alternatively, configure your n8n server settings to permit credentials and origins.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
