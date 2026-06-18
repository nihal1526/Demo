import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import ConfigPanel from './components/ConfigPanel';
import DevConsole from './components/DevConsole';
import { sendWebhookRequest } from './utils/webhookHandler';

const initialAgents = [
  {
    id: 'n8n-bot',
    name: 'Customer Bot (n8n Webhook)',
    chatId: 'chat-n8n-' + Math.random().toString(36).substring(2, 9),
    webhookUrl: '', // To be filled by user
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    bodyTemplate: '{\n  "message": "{{message}}",\n  "chatId": "{{chatId}}",\n  "timestamp": "{{timestamp}}"\n}',
    responsePath: 'output', // n8n webhook nodes often return a JSON with key "output"
    forceSimulate: false,
    latency: 1000,
    avatarText: 'NB',
    statusText: 'online',
    typing: false,
    messages: [
      {
        id: 'init-1',
        sender: 'agent',
        text: 'Welcome to the *AgentSync Webhook Sandbox*! ⚡\n\nThis workspace is designed to test your AI chatbot API endpoints (like n8n) and verify integrations instantly.\n\n*Quick Start*:\n1. Click the *settings icon* (top-right) to paste your n8n URL and setup authorization headers.\n2. Click the *Quick Prompt pills* above the chat box to send template test queries immediately.\n3. Drag/Attach a file or record simulated voice notes to audit file upload configurations.\n4. Inspect raw outgoing and incoming payload structures in the *Terminal Console* below.',
        timestamp: new Date(Date.now() - 600000).toISOString(),
        status: 'read'
      }
    ]
  },
  {
    id: 'simulator-bot',
    name: 'Built-in Chat Simulator',
    chatId: 'chat-sim-' + Math.random().toString(36).substring(2, 9),
    webhookUrl: '',
    method: 'POST',
    headers: {},
    bodyTemplate: '{\n  "message": "{{message}}"\n}',
    responsePath: 'reply',
    forceSimulate: true,
    latency: 800,
    avatarText: 'CS',
    statusText: 'online',
    typing: false,
    messages: [
      {
        id: 'init-2',
        sender: 'agent',
        text: 'Welcome! I am running on the built-in *Local Chat Simulator*. Go ahead and test prompt entries, code blocks rendering, file downloads, and mock latency without setting up any endpoints. 🚀',
        timestamp: new Date(Date.now() - 1200000).toISOString(),
        status: 'read'
      }
    ]
  }
];

export default function App() {
  const [agents, setAgents] = useState(() => {
    const saved = localStorage.getItem('ai_tester_agents');
    return saved ? JSON.parse(saved) : initialAgents;
  });
  
  const [activeAgentId, setActiveAgentId] = useState(() => {
    return localStorage.getItem('ai_tester_active_id') || 'n8n-bot';
  });

  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem('ai_tester_logs');
    return saved ? JSON.parse(saved) : [];
  });

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('ai_tester_theme') || 'dark';
  });

  const [isConfigOpen, setIsConfigOpen] = useState(true);
  const [isConsoleOpen, setIsConsoleOpen] = useState(true);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('ai_tester_agents', JSON.stringify(agents));
  }, [agents]);

  useEffect(() => {
    localStorage.setItem('ai_tester_active_id', activeAgentId);
  }, [activeAgentId]);

  useEffect(() => {
    localStorage.setItem('ai_tester_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('ai_tester_theme', theme);
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light-mode');
    } else {
      root.classList.remove('light-mode');
    }
  }, [theme]);

  const activeAgent = agents.find(a => a.id === activeAgentId);

  // Theme Toggler
  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Add new agent
  const handleAddAgent = (newAgentData) => {
    const newAgent = {
      id: `agent-${Date.now()}`,
      name: newAgentData.name,
      chatId: 'chat-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6),
      webhookUrl: newAgentData.webhookUrl || '',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      bodyTemplate: '{\n  "message": "{{message}}",\n  "chatId": "{{chatId}}"\n}',
      responsePath: 'output',
      forceSimulate: !newAgentData.webhookUrl,
      latency: 1000,
      avatarText: newAgentData.avatarText,
      statusText: 'online',
      typing: false,
      messages: [
        {
          id: `init-${Date.now()}`,
          sender: 'agent',
          text: `Hi! I am ${newAgentData.name}. Let's test our webhook integrations.`,
          timestamp: new Date().toISOString(),
          status: 'read'
        }
      ]
    };
    setAgents(prev => [newAgent, ...prev]);
    setActiveAgentId(newAgent.id);
  };

  // Update specific agent configurations
  const handleUpdateAgent = (agentId, updatedFields) => {
    setAgents(prev => prev.map(agent => {
      if (agent.id === agentId) {
        return { ...agent, ...updatedFields };
      }
      return agent;
    }));
  };

  // Clear chat history for active agent
  const handleClearHistory = () => {
    if (!activeAgentId) return;
    const confirmClear = window.confirm(`Clear chat logs for ${activeAgent?.name}?`);
    if (confirmClear) {
      setAgents(prev => prev.map(agent => {
        if (agent.id === activeAgentId) {
          return { ...agent, messages: [] };
        }
        return agent;
      }));
    }
  };

  // Delete specific agent
  const handleDeleteAgent = (agentId) => {
    const agentToDelete = agents.find(a => a.id === agentId);
    if (!agentToDelete) return;

    const confirmDelete = window.confirm(`Are you sure you want to delete the agent "${agentToDelete.name}"?`);
    if (!confirmDelete) return;

    setAgents(prev => {
      const nextAgents = prev.filter(a => a.id !== agentId);
      
      // If we deleted the active agent, find another active agent
      if (agentId === activeAgentId) {
        if (nextAgents.length > 0) {
          setActiveAgentId(nextAgents[0].id);
        } else {
          setActiveAgentId('');
        }
      }
      return nextAgents;
    });
  };

  // Send message implementation
  const handleSendMessage = async (text, file = null) => {
    if (!activeAgent) return;

    const userMessageId = `msg-${Date.now()}`;
    const userMessage = {
      id: userMessageId,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
      status: 'sent', // Starts as sent
      file: file ? {
        id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        url: file.url // base64 representation or source url
      } : null
    };

    // 1. Add User message
    setAgents(prev => prev.map(a => {
      if (a.id === activeAgent.id) {
        return {
          ...a,
          messages: [...a.messages, userMessage],
          typing: true // Show typing status while waiting
        };
      }
      return a;
    }));



    // 2. Set status to delivered when network fetch triggers
    setTimeout(() => {
      setAgents(prev => prev.map(a => {
        if (a.id === activeAgent.id) {
          return {
            ...a,
            messages: a.messages.map(m => m.id === userMessageId ? { ...m, status: 'delivered' } : m)
          };
        }
        return a;
      }));
    }, 150);

    // Call callback to add logs
    const addLogCallback = (newLog) => {
      setLogs(prev => [newLog, ...prev]);
    };

    try {
      // 3. Make Webhook Call / Simulator response
      const replyText = await sendWebhookRequest({
        url: activeAgent.webhookUrl,
        method: activeAgent.method,
        headers: activeAgent.headers,
        bodyTemplate: activeAgent.bodyTemplate,
        responsePath: activeAgent.responsePath,
        messageText: text,
        chatId: activeAgent.chatId || activeAgent.id,
        agentName: activeAgent.name,
        fileData: userMessage.file,
        simulate: activeAgent.forceSimulate || !activeAgent.webhookUrl,
        latencyMs: activeAgent.latency,
        addLogCallback
      });

      // 4. Success state: Update message status to read & add agent reply
      setAgents(prev => prev.map(a => {
        if (a.id === activeAgent.id) {
          return {
            ...a,
            typing: false,
            messages: a.messages.map(m => m.id === userMessageId ? { ...m, status: 'read' } : m).concat({
              id: `reply-${Date.now()}`,
              sender: 'agent',
              text: replyText,
              timestamp: new Date().toISOString(),
              status: 'read'
            })
          };
        }
        return a;
      }));

    } catch (error) {
      // 5. Error state: Add system message indicating error and turn off typing status
      const errorMsg = error.message || 'CORS restriction or network connection failure.';
      
      setAgents(prev => prev.map(a => {
        if (a.id === activeAgent.id) {
          return {
            ...a,
            typing: false,
            messages: a.messages.concat([
              {
                id: `sys-err-${Date.now()}`,
                type: 'system',
                subType: 'error',
                text: `❌ Webhook Error: ${errorMsg}. (Check logs console below for payload details).`,
                timestamp: new Date().toISOString()
              }
            ])
          };
        }
        return a;
      }));
    }
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <div className={`app-container ${theme}-mode`}>
      {/* Sidebar - Left section */}
      <Sidebar
        agents={agents}
        activeAgentId={activeAgentId}
        onSelectAgent={setActiveAgentId}
        onAddAgent={handleAddAgent}
        onDeleteAgent={handleDeleteAgent}
        onClearHistory={handleClearHistory}
        theme={theme}
        onToggleTheme={toggleTheme}
        onToggleConfig={() => setIsConfigOpen(!isConfigOpen)}
      />

      {/* Chat canvas area - Middle section */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        
        {/* Active chat screen */}
        <div style={{ flex: 1, display: 'flex', width: '100%', position: 'relative', overflow: 'hidden' }}>
          <ChatWindow
            agent={activeAgent}
            onSendMessage={handleSendMessage}
            onToggleConfig={() => setIsConfigOpen(!isConfigOpen)}
            isConfigOpen={isConfigOpen}
          />

          {/* Webhook Configuration - Collapsible Right panel */}
          <ConfigPanel
            agent={activeAgent}
            onUpdateAgent={handleUpdateAgent}
            onClose={() => setIsConfigOpen(false)}
            isOpen={isConfigOpen}
          />
        </div>

        {/* Console Log panel - Bottom section */}
        <DevConsole
          logs={logs}
          onClearLogs={handleClearLogs}
          onClose={() => setIsConsoleOpen(false)}
          isOpen={isConsoleOpen}
        />

        {/* Small footer console toggler (visible when console is hidden) */}
        {!isConsoleOpen && (
          <div 
            onClick={() => setIsConsoleOpen(true)}
            style={{
              height: '28px',
              backgroundColor: 'var(--dev-header)',
              borderTop: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              fontSize: '11px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontWeight: 'bold',
              letterSpacing: '0.5px'
            }}
          >
            📟 SHOW DEV NETWORK LOGS ({logs.length})
          </div>
        )}
      </div>
    </div>
  );
}
