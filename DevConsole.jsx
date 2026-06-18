import React, { useState } from 'react';

export default function DevConsole({
  logs,
  onClearLogs,
  onClose,
  isOpen
}) {
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [filterType, setFilterType] = useState('ALL'); // ALL, SUCCESS, ERROR

  const toggleExpand = (id) => {
    if (expandedLogId === id) {
      setExpandedLogId(null);
    } else {
      setExpandedLogId(id);
    }
  };

  const copyToClipboard = (text, e) => {
    e.stopPropagation(); // Avoid closing/opening log accordion
    navigator.clipboard.writeText(typeof text === 'object' ? JSON.stringify(text, null, 2) : String(text));
    
    // Simple transient feedback alert
    const btn = e.currentTarget;
    const originalText = btn.innerHTML;
    btn.innerHTML = '✅ Copied!';
    setTimeout(() => {
      btn.innerHTML = originalText;
    }, 1500);
  };

  const filteredLogs = logs.filter(log => {
    if (filterType === 'SUCCESS') return !log.isError;
    if (filterType === 'ERROR') return log.isError;
    return true;
  });

  return (
    <div className={`dev-console-layout ${!isOpen ? 'collapsed' : ''}`}>
      {/* SaaS Dev Terminal Header */}
      <div className="dev-console-header">
        <div className="dev-console-title">
          HTTP Console Logs ({logs.length})
        </div>
        
        <div className="dev-console-actions">
          {/* Logs category filtering tabs */}
          <button 
            className={`dev-btn ${filterType === 'ALL' ? 'active' : ''}`}
            onClick={() => setFilterType('ALL')}
          >
            All Logs
          </button>
          <button 
            className={`dev-btn ${filterType === 'SUCCESS' ? 'active' : ''}`}
            onClick={() => setFilterType('SUCCESS')}
            style={{ color: 'var(--accent-success)' }}
          >
            Success
          </button>
          <button 
            className={`dev-btn ${filterType === 'ERROR' ? 'active' : ''}`}
            onClick={() => setFilterType('ERROR')}
            style={{ color: 'var(--accent-error)' }}
          >
            Errors
          </button>

          <span style={{ color: 'var(--border-light)', margin: '0 8px' }}>|</span>

          {/* Wipe log logs */}
          <button className="dev-btn" onClick={onClearLogs} title="Clear terminal logs">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 14, height: 14 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear Terminal
          </button>

          {/* Dock panel height down button */}
          <button className="dev-btn" onClick={onClose} title="Dock panel down">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 14, height: 14 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            Minimize
          </button>
        </div>
      </div>

      {/* Terminal log logs Stream */}
      <div className="dev-log-stream">
        {filteredLogs.length === 0 ? (
          <div className="dev-log-placeholder">
            Console idle. Send prompt inputs to chatbot agents to render HTTP logs.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isExpanded = expandedLogId === log.id;
            
            return (
              <div key={log.id} className="log-entry">
                {/* Header Accordion Click Row */}
                <div className="log-entry-header" onClick={() => toggleExpand(log.id)}>
                  <div className="log-entry-info">
                    <span className={`log-method ${log.method}`}>
                      {log.method}
                    </span>
                    <span className="log-url" title={log.url} style={{ fontFamily: 'var(--font-mono)' }}>
                      {log.url}
                    </span>
                  </div>

                  <div className="log-entry-info">
                    <span className="log-time" style={{ fontFamily: 'var(--font-mono)' }}>
                      {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                    </span>
                    <span className={`log-status ${log.isError ? 'error' : 'success'}`}>
                      {log.responseStatus}
                    </span>
                    <span className="log-time">
                      {log.responseTime}ms
                    </span>
                    <span>
                      {isExpanded ? (
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 12, height: 12 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                      ) : (
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: 12, height: 12 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      )}
                    </span>
                  </div>
                </div>

                {/* Expanded HTTP parameters details */}
                {isExpanded && (
                  <div className="log-entry-details">
                    {log.isError && log.errorMessage && (
                      <div className="log-detail-section">
                        <span className="log-detail-title" style={{ color: 'var(--accent-error)' }}>API Handshake Exception</span>
                        <div className="log-code-block" style={{ color: 'var(--accent-error)', borderLeft: '3px solid var(--accent-error)' }}>
                          {log.errorMessage}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                      {/* Outgoing Call details */}
                      <div className="log-detail-section">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="log-detail-title">Outgoing Headers</span>
                          <button className="dev-btn" style={{ fontSize: '9.5px', padding: '2px 6px' }} onClick={(e) => copyToClipboard(log.requestHeaders, e)}>
                            Copy
                          </button>
                        </div>
                        <pre className="log-code-block">
                          {JSON.stringify(log.requestHeaders, null, 2)}
                        </pre>
                        
                        {log.requestBody && (
                          <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                              <span className="log-detail-title">Outgoing Payload (JSON)</span>
                              <button className="dev-btn" style={{ fontSize: '9.5px', padding: '2px 6px' }} onClick={(e) => copyToClipboard(log.requestBody, e)}>
                                Copy JSON
                              </button>
                            </div>
                            <pre className="log-code-block">
                              {typeof log.requestBody === 'object' 
                                ? JSON.stringify(log.requestBody, null, 2) 
                                : String(log.requestBody)
                              }
                            </pre>
                          </>
                        )}
                      </div>

                      {/* Incoming Return details */}
                      <div className="log-detail-section">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="log-detail-title">Response Headers</span>
                          <button className="dev-btn" style={{ fontSize: '9.5px', padding: '2px 6px' }} onClick={(e) => copyToClipboard(log.responseHeaders, e)}>
                            Copy
                          </button>
                        </div>
                        <pre className="log-code-block">
                          {log.responseHeaders 
                            ? JSON.stringify(log.responseHeaders, null, 2) 
                            : 'N/A'
                          }
                        </pre>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                          <span className="log-detail-title">Response Body</span>
                          <button className="dev-btn" style={{ fontSize: '9.5px', padding: '2px 6px' }} onClick={(e) => copyToClipboard(log.responseBody, e)}>
                            Copy Body
                          </button>
                        </div>
                        <pre className="log-code-block">
                          {log.responseBody 
                            ? (typeof log.responseBody === 'object'
                              ? JSON.stringify(log.responseBody, null, 2)
                              : String(log.responseBody))
                            : 'N/A'
                          }
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
