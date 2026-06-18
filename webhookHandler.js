/**
 * Webhook handler and response parser for AI Agent Testing
 */

/**
 * Resolves a simple JSON path like "$.choices[0].message.content" or "output" or "[0].text" from an object.
 */
export function getValueByPath(obj, path) {
  if (!obj) return null;
  if (!path || path.trim() === '' || path.trim() === '$') return JSON.stringify(obj, null, 2);

  // Clean path: remove leading $. or $
  let cleanPath = path.trim().replace(/^\$?\./, '').replace(/^\$/, '');
  
  if (cleanPath === '') return obj;

  // Tokenize path handling brackets for array indices, e.g. "choices[0].message" -> ["choices", "0", "message"]
  const tokens = [];
  let currentToken = '';
  
  for (let i = 0; i < cleanPath.length; i++) {
    const char = cleanPath[i];
    if (char === '.' || char === '[') {
      if (currentToken) {
        tokens.push(currentToken);
        currentToken = '';
      }
    } else if (char === ']') {
      if (currentToken) {
        tokens.push(currentToken);
        currentToken = '';
      }
    } else {
      currentToken += char;
    }
  }
  if (currentToken) {
    tokens.push(currentToken);
  }

  // Traverse object
  let current = obj;
  for (const token of tokens) {
    if (current === null || current === undefined) return null;
    
    // Check if token is index or key
    if (Array.isArray(current)) {
      const idx = parseInt(token, 10);
      if (!isNaN(idx)) {
        current = current[idx];
      } else {
        // Try accessing property of array or filter (fallback)
        current = current[token];
      }
    } else if (typeof current === 'object') {
      current = current[token];
    } else {
      return null;
    }
  }

  return current;
}

/**
 * Replaces placeholders in request template
 * placeholders: {{message}}, {{chatId}}, {{agentName}}, {{timestamp}}
 */
export function interpolateTemplate(templateStr, values) {
  if (!templateStr) return '';
  let result = templateStr;
  for (const [key, value] of Object.entries(values)) {
    // Regex to match {{key}}
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, value);
  }
  return result;
}

/**
 * Mock chatbot engine that simulates a realistic WhatsApp agent interaction
 */
const mockAgentResponses = [
  "Hey there! I received your message. How can I help you today? 👋",
  "I'm running in *Simulator Mode* because no Webhook URL is configured, or you turned on simulated replies. Once you plug in your n8n webhook, I'll send inputs there directly!",
  "Let me look into that for you. 🔍 Could you tell me more about your requirements?",
  "That sounds interesting! Here is a code block example for testing markdown:\n```js\nconst greet = () => {\n  console.log('Hello from AI Agent!');\n};\ngreet();\n```",
  "Got it! Let's perform a simulated delay. You can adjust response latency in the configuration sidebar on the right.",
  "Check out my developer panel below! It shows you exactly what outgoing JSON request would be sent to your webhook, and what the parsed response is.",
  "Sorry, I didn't quite catch that. Could you repeat it? Or type `/help` to see what I can do."
];

export async function simulateAgentResponse(messageText, latencyMs = 1000) {
  await new Promise((resolve) => setTimeout(resolve, latencyMs));
  
  // Basic trigger simulation
  const lowerMsg = messageText.toLowerCase();
  if (lowerMsg.includes('hello') || lowerMsg.includes('hi') || lowerMsg.includes('hey')) {
    return "Hello! Chatbot Simulator here. Ready to test. 🤖";
  }
  if (lowerMsg.includes('help')) {
    return "Available commands in Simulator:\n- *hello*: Greeting\n- *help*: Show this list\n- *test*: Trigger code display\n- Or any other text to get a random mock answer!";
  }
  if (lowerMsg.includes('test')) {
    return "Testing format capabilities:\n\n*Bold text* & _Italics_\n\n> Blockquote simulation\n\nHope this looks clean!";
  }

  const randomIndex = Math.floor(Math.random() * mockAgentResponses.length);
  return mockAgentResponses[randomIndex];
}

/**
 * Executes the Webhook call and captures logs
 */
export async function sendWebhookRequest({
  url,
  method = 'POST',
  headers = {},
  bodyTemplate = '{"message": "{{message}}"}',
  responsePath = 'output',
  messageText,
  chatId,
  agentName,
  fileData = null,
  simulate = false,
  latencyMs = 1000,
  addLogCallback = () => {}
}) {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();

  // 1. Check if we should simulate
  if (simulate || !url) {
    addLogCallback({
      id: `log-${Date.now()}`,
      timestamp,
      method: simulate ? 'SIMULATE' : 'MOCK (No URL)',
      url: url || 'Internal Simulator',
      requestHeaders: {},
      requestBody: { message: messageText, chatId, agentName, file: fileData },
      responseStatus: 200,
      responseHeaders: { 'Content-Type': 'application/json' },
      responseBody: { reply: 'SIMULATED_REPLY' },
      responseTime: Date.now() - startTime,
      isError: false
    });

    const reply = await simulateAgentResponse(
      fileData ? `[File: ${fileData.name}] ${messageText}` : messageText, 
      latencyMs
    );
    return reply;
  }

  // 2. Build Request Body & Headers
  let processedBody = null;
  const values = {
    message: JSON.stringify(messageText).slice(1, -1), // Safe escape string quotes
    chatId: chatId || 'chat-1',
    agentName: agentName || 'Agent',
    timestamp,
    fileId: fileData ? fileData.id : '',
    fileName: fileData ? fileData.name : '',
    fileType: fileData ? fileData.type : '',
    fileUrl: fileData ? fileData.url : ''
  };

  let interpolatedBodyStr = interpolateTemplate(bodyTemplate, values);
  
  let headersObj = {
    'Content-Type': 'application/json'
  };

  // Merge custom headers
  Object.keys(headers).forEach(key => {
    if (key.trim()) {
      headersObj[key.trim()] = headers[key];
    }
  });

  let options = {
    method: method.toUpperCase(),
    headers: headersObj
  };

  if (options.method !== 'GET' && options.method !== 'HEAD') {
    options.body = interpolatedBodyStr;
  }

  let logEntry = {
    id: `log-${Date.now()}`,
    timestamp,
    method: options.method,
    url,
    requestHeaders: headersObj,
    requestBody: null,
    responseStatus: null,
    responseHeaders: null,
    responseBody: null,
    responseTime: 0,
    isError: false,
    errorMessage: null
  };

  try {
    try {
      logEntry.requestBody = JSON.parse(interpolatedBodyStr);
    } catch {
      logEntry.requestBody = interpolatedBodyStr; // fallback if plain text
    }
  } catch (e) {
    logEntry.requestBody = interpolatedBodyStr;
  }

  try {
    const response = await fetch(url, options);
    logEntry.responseStatus = response.status;
    logEntry.responseTime = Date.now() - startTime;

    // Read headers
    const respHeaders = {};
    response.headers.forEach((val, key) => {
      respHeaders[key] = val;
    });
    logEntry.responseHeaders = respHeaders;

    // Check content type and parse body
    const contentType = response.headers.get('content-type') || '';
    let responseData;
    let rawText = await response.text();

    if (contentType.includes('application/json') || rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
      try {
        responseData = JSON.parse(rawText);
        logEntry.responseBody = responseData;
      } catch {
        responseData = rawText;
        logEntry.responseBody = { rawText };
      }
    } else {
      responseData = rawText;
      logEntry.responseBody = { rawText };
    }

    // Check if JSON response payload contains custom API error codes
    if (responseData && typeof responseData === 'object' && (responseData.error || responseData.errors)) {
      logEntry.isError = true;
      logEntry.errorMessage = responseData.error 
        ? (typeof responseData.error === 'object' ? JSON.stringify(responseData.error) : String(responseData.error))
        : (typeof responseData.errors === 'object' ? JSON.stringify(responseData.errors) : String(responseData.errors));
    }

    if (!response.ok) {
      logEntry.isError = true;
      logEntry.errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
      throw new Error(logEntry.errorMessage);
    }

    // Parse Response Path
    let parsedReply;
    if (typeof responseData === 'object') {
      parsedReply = getValueByPath(responseData, responsePath);
    } else {
      parsedReply = responseData;
    }

    if (parsedReply === null || parsedReply === undefined) {
      // If we got an object but couldn't find the key, let's fall back to stringifying the whole object or check common keys
      if (typeof responseData === 'object') {
        // common fallbacks
        parsedReply = responseData.output || responseData.reply || responseData.response || responseData.message || JSON.stringify(responseData);
      } else {
        parsedReply = String(responseData);
      }
    }

    if (typeof parsedReply === 'object') {
      parsedReply = JSON.stringify(parsedReply, null, 2);
    }

    addLogCallback(logEntry);
    return String(parsedReply);

  } catch (error) {
    if (logEntry.responseStatus === null) {
      logEntry.responseStatus = 'NET_ERROR';
    }
    logEntry.isError = true;
    logEntry.errorMessage = error.message || 'Network fetch failed (possible CORS issue)';
    logEntry.responseTime = Date.now() - startTime;
    addLogCallback(logEntry);
    throw error;
  }
}
