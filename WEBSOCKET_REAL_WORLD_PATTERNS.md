# WebSocket Real-World Patterns - Production Guide

## Overview

Moving from "hello world" WebSocket examples to production-ready implementations requires handling **authentication, reconnection, offline scenarios, and testing**. This guide covers practical patterns you'll encounter as a senior frontend developer.

---

## 1. Authentication Over WebSocket

### The Problem

Unlike HTTP where you send credentials with every request, WebSocket is a **persistent connection**. You need to authenticate once, but securely.

### ❌ Bad Approach (Don't Do This)

```javascript
// INSECURE - token in URL visible in logs/proxies
const socket = io('http://localhost:3000?token=abc123');
```

### ✅ Pattern 1: Auth via Handshake (Recommended)

**Client:**
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: {
    token: localStorage.getItem('authToken')
  }
});

// Server will validate before connection completes
socket.on('connect', () => {
  console.log('Authenticated and connected');
});

socket.on('connect_error', (error) => {
  if (error.message === 'Authentication failed') {
    // Redirect to login
    window.location.href = '/login';
  }
});
```

**Server:**
```javascript
io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  try {
    // Verify JWT or session token
    const user = verifyToken(token);
    socket.userId = user.id; // Attach user to socket
    next(); // Allow connection
  } catch (err) {
    next(new Error('Authentication failed'));
  }
});

io.on('connection', (socket) => {
  console.log(`User ${socket.userId} connected`);

  // Now you can use socket.userId for authorization
  socket.on('get_private_data', () => {
    const data = getDataForUser(socket.userId);
    socket.emit('private_data', data);
  });
});
```

### ✅ Pattern 2: Post-Connection Auth (Alternative)

**Client:**
```javascript
const socket = io('http://localhost:3000');

socket.on('connect', () => {
  // Send auth after connection
  socket.emit('authenticate', {
    token: localStorage.getItem('authToken')
  });
});

socket.on('authenticated', () => {
  console.log('Auth successful');
  // Now safe to emit sensitive events
});

socket.on('unauthorized', () => {
  window.location.href = '/login';
});
```

**Server:**
```javascript
io.on('connection', (socket) => {
  let authenticated = false;

  socket.on('authenticate', async (data) => {
    try {
      const user = await verifyToken(data.token);
      socket.userId = user.id;
      authenticated = true;
      socket.emit('authenticated');
    } catch (err) {
      socket.emit('unauthorized');
      socket.disconnect();
    }
  });

  // Protect other events
  socket.on('sensitive_action', (data) => {
    if (!authenticated) {
      socket.emit('error', 'Not authenticated');
      return;
    }
    // Process action
  });
});
```

### ✅ Pattern 3: Token Refresh (For Long-Lived Connections)

**Problem:** JWT tokens expire, but WebSocket stays connected.

**Client:**
```javascript
const socket = io('http://localhost:3000', {
  auth: (cb) => {
    // Callback allows async token fetching
    cb({ token: localStorage.getItem('authToken') });
  }
});

// Listen for token expiration
socket.on('token_expired', async () => {
  // Refresh token
  const newToken = await refreshAuthToken();
  localStorage.setItem('authToken', newToken);

  // Reconnect with new token
  socket.auth.token = newToken;
  socket.disconnect();
  socket.connect();
});
```

**Server:**
```javascript
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;

  try {
    const decoded = verifyToken(token);

    // Check if token expires soon
    const expiresIn = decoded.exp - Date.now() / 1000;
    if (expiresIn < 300) { // Less than 5 minutes
      socket.emit('token_expired');
      return next(new Error('Token expired'));
    }

    socket.userId = decoded.userId;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});
```

### React Hook Pattern for Authenticated Socket

```typescript
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export const useAuthenticatedSocket = (url: string) => {
  const socketRef = useRef<Socket | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('authToken');

    if (!token) {
      setError('No auth token found');
      return;
    }

    const socket = io(url, {
      auth: { token }
    });

    socket.on('connect', () => {
      console.log('Connected');
      setIsAuthenticated(true);
      setError(null);
    });

    socket.on('connect_error', (err) => {
      console.error('Connection error:', err.message);
      setError(err.message);
      setIsAuthenticated(false);
    });

    socket.on('disconnect', () => {
      setIsAuthenticated(false);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [url]);

  return {
    socket: socketRef.current,
    isAuthenticated,
    error
  };
};

// Usage
function ChatComponent() {
  const { socket, isAuthenticated, error } = useAuthenticatedSocket('http://localhost:3000');

  if (error) return <div>Error: {error}</div>;
  if (!isAuthenticated) return <div>Connecting...</div>;

  // Use socket safely here
  return <Chat socket={socket} />;
}
```

---

## 2. Reconnection Strategies

### The Problem

Networks are unreliable. Users switch WiFi, go through tunnels, lose mobile signal. Your app must handle disconnections gracefully.

### Built-in Reconnection (Socket.IO)

Socket.IO has **automatic reconnection** built-in:

```javascript
const socket = io('http://localhost:3000', {
  reconnection: true,              // Enable auto-reconnection (default: true)
  reconnectionAttempts: 5,         // Max attempts before giving up
  reconnectionDelay: 1000,         // Initial delay (ms)
  reconnectionDelayMax: 5000,      // Max delay (ms)
  randomizationFactor: 0.5         // Randomize to avoid thundering herd
});
```

**Reconnection delays grow exponentially:**
- Attempt 1: 1000ms
- Attempt 2: 2000ms
- Attempt 3: 4000ms
- Attempt 4: 5000ms (capped at max)
- Attempt 5: 5000ms

### ✅ Pattern 1: Show Connection Status to User

```typescript
import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';

export const useConnectionStatus = (socket: Socket | null) => {
  const [status, setStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  useEffect(() => {
    if (!socket) return;

    socket.on('connect', () => {
      setStatus('connected');
      setReconnectAttempt(0);
    });

    socket.on('disconnect', () => {
      setStatus('disconnected');
    });

    socket.io.on('reconnect_attempt', (attempt) => {
      setStatus('connecting');
      setReconnectAttempt(attempt);
    });

    socket.io.on('reconnect_failed', () => {
      setStatus('disconnected');
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.io.off('reconnect_attempt');
      socket.io.off('reconnect_failed');
    };
  }, [socket]);

  return { status, reconnectAttempt };
};

// Usage
function App() {
  const socketRef = useRef(io('http://localhost:3000'));
  const { status, reconnectAttempt } = useConnectionStatus(socketRef.current);

  return (
    <div>
      {status === 'connected' && (
        <div className="status-connected">✓ Connected</div>
      )}
      {status === 'connecting' && (
        <div className="status-connecting">
          Reconnecting... (attempt {reconnectAttempt})
        </div>
      )}
      {status === 'disconnected' && (
        <div className="status-disconnected">
          ✗ Disconnected. <button onClick={() => socketRef.current.connect()}>Retry</button>
        </div>
      )}

      {/* Your app content */}
    </div>
  );
}
```

### ✅ Pattern 2: Sync State After Reconnect

**Problem:** User disconnects, misses messages, then reconnects. State is stale.

```typescript
const useSocketWithSync = (url: string) => {
  const socketRef = useRef<Socket | null>(null);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<number>(Date.now());

  useEffect(() => {
    const socket = io(url);

    socket.on('connect', () => {
      // Request missed data since last sync
      socket.emit('sync_request', { since: lastSyncTimestamp });
    });

    socket.on('sync_response', (data) => {
      // Apply missed updates
      applyMissedUpdates(data.updates);
      setLastSyncTimestamp(Date.now());
    });

    socketRef.current = socket;

    return () => socket.disconnect();
  }, [url]);

  return socketRef.current;
};
```

**Server:**
```javascript
io.on('connection', (socket) => {
  socket.on('sync_request', ({ since }) => {
    // Get all events since timestamp
    const missedUpdates = getUpdatesSince(since);
    socket.emit('sync_response', { updates: missedUpdates });
  });
});
```

### ✅ Pattern 3: Exponential Backoff (Custom Implementation)

For native WebSocket (without Socket.IO):

```typescript
class ReconnectingWebSocket {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000; // Start at 1 second
  private maxReconnectDelay = 30000; // Max 30 seconds

  constructor(url: string) {
    this.url = url;
    this.connect();
  }

  connect() {
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      console.log('Connected');
      this.reconnectAttempts = 0;
      this.reconnectDelay = 1000; // Reset delay
    };

    this.ws.onclose = () => {
      this.handleReconnect();
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;

    // Exponential backoff with jitter
    const delay = Math.min(
      this.reconnectDelay * Math.pow(2, this.reconnectAttempts),
      this.maxReconnectDelay
    );
    const jitter = delay * 0.3 * Math.random();

    console.log(`Reconnecting in ${delay + jitter}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect();
    }, delay + jitter);
  }

  send(data: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(data);
    } else {
      console.warn('Cannot send, socket not connected');
    }
  }

  disconnect() {
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent auto-reconnect
    this.ws?.close();
  }
}
```

---

## 3. Offline Queue Management

### The Problem

User sends messages while offline. What happens to them?

### ✅ Pattern 1: Queue Messages While Disconnected

```typescript
type QueuedMessage = {
  id: string;
  event: string;
  data: any;
  timestamp: number;
};

export const useOfflineQueue = (socket: Socket | null) => {
  const [queue, setQueue] = useState<QueuedMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;

    socket.on('connect', () => {
      setIsConnected(true);

      // Flush queue
      queue.forEach((msg) => {
        socket.emit(msg.event, msg.data);
      });
      setQueue([]);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
    };
  }, [socket, queue]);

  const emit = (event: string, data: any) => {
    if (isConnected && socket) {
      // Send immediately
      socket.emit(event, data);
    } else {
      // Queue for later
      setQueue((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          event,
          data,
          timestamp: Date.now()
        }
      ]);
    }
  };

  return { emit, queueSize: queue.length, isConnected };
};

// Usage
function ChatInput() {
  const socket = useRef(io('http://localhost:3000'));
  const { emit, queueSize, isConnected } = useOfflineQueue(socket.current);

  const sendMessage = (text: string) => {
    emit('message', { text });
  };

  return (
    <div>
      {!isConnected && queueSize > 0 && (
        <div className="offline-notice">
          {queueSize} message(s) queued. Will send when reconnected.
        </div>
      )}
      <input onSubmit={(text) => sendMessage(text)} />
    </div>
  );
}
```

### ✅ Pattern 2: Optimistic Updates with Rollback

**Problem:** User sends message while offline. Show it immediately (optimistic), but mark as "pending".

```typescript
type Message = {
  id: string;
  text: string;
  status: 'pending' | 'sent' | 'failed';
  timestamp: number;
};

export const useChatWithOptimistic = (socket: Socket | null) => {
  const [messages, setMessages] = useState<Message[]>([]);

  const sendMessage = (text: string) => {
    const tempId = `temp-${Date.now()}`;

    // Optimistically add to UI
    const newMessage: Message = {
      id: tempId,
      text,
      status: 'pending',
      timestamp: Date.now()
    };

    setMessages((prev) => [...prev, newMessage]);

    if (socket?.connected) {
      // Send to server
      socket.emit('send_message', { text, tempId }, (response: any) => {
        if (response.success) {
          // Replace temp with real message
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempId
                ? { ...msg, id: response.messageId, status: 'sent' }
                : msg
            )
          );
        } else {
          // Mark as failed
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempId ? { ...msg, status: 'failed' } : msg
            )
          );
        }
      });
    }
  };

  const retryFailedMessage = (tempId: string) => {
    const message = messages.find((m) => m.id === tempId);
    if (message) {
      sendMessage(message.text);
      // Remove old failed message
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    }
  };

  return { messages, sendMessage, retryFailedMessage };
};

// Usage in component
function ChatMessages() {
  const socket = useRef(io('http://localhost:3000'));
  const { messages, sendMessage, retryFailedMessage } = useChatWithOptimistic(socket.current);

  return (
    <div>
      {messages.map((msg) => (
        <div key={msg.id} className={`message ${msg.status}`}>
          <span>{msg.text}</span>
          {msg.status === 'pending' && <span className="status">Sending...</span>}
          {msg.status === 'failed' && (
            <button onClick={() => retryFailedMessage(msg.id)}>Retry</button>
          )}
        </div>
      ))}
    </div>
  );
}
```

### ✅ Pattern 3: Persistent Queue (LocalStorage)

**Problem:** User closes tab with queued messages. They're lost.

```typescript
const QUEUE_STORAGE_KEY = 'websocket_queue';

export const usePersistentQueue = (socket: Socket | null) => {
  const [queue, setQueue] = useState<QueuedMessage[]>(() => {
    // Load from localStorage on init
    const stored = localStorage.getItem(QUEUE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  // Persist to localStorage whenever queue changes
  useEffect(() => {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  }, [queue]);

  useEffect(() => {
    if (!socket) return;

    socket.on('connect', () => {
      // Flush persistent queue
      queue.forEach((msg) => {
        socket.emit(msg.event, msg.data);
      });
      setQueue([]);
      localStorage.removeItem(QUEUE_STORAGE_KEY);
    });
  }, [socket, queue]);

  const emit = (event: string, data: any) => {
    if (socket?.connected) {
      socket.emit(event, data);
    } else {
      setQueue((prev) => [
        ...prev,
        { id: crypto.randomUUID(), event, data, timestamp: Date.now() }
      ]);
    }
  };

  return { emit, queueSize: queue.length };
};
```

---

## 4. Testing WebSocket Components

### The Problem

WebSockets introduce async behavior, external dependencies, and complex state. How do you test them?

### ✅ Pattern 1: Mock Socket.IO Client

```typescript
// __mocks__/socket.io-client.ts
export const mockSocket = {
  on: jest.fn(),
  off: jest.fn(),
  emit: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(),
  connected: true,
  id: 'mock-socket-id'
};

export const io = jest.fn(() => mockSocket);
```

**Test:**
```typescript
import { render, screen, waitFor } from '@testing-library/react';
import { mockSocket } from 'socket.io-client';
import ChatComponent from './ChatComponent';

describe('ChatComponent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('connects to socket on mount', () => {
    render(<ChatComponent />);
    expect(io).toHaveBeenCalledWith('http://localhost:3000');
  });

  test('displays messages received from socket', async () => {
    render(<ChatComponent />);

    // Find the 'message' event handler
    const messageHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'message'
    )?.[1];

    // Simulate receiving a message
    messageHandler({ text: 'Hello from test', user: 'TestUser' });

    await waitFor(() => {
      expect(screen.getByText('Hello from test')).toBeInTheDocument();
    });
  });

  test('emits message when send button clicked', async () => {
    const { getByRole, getByPlaceholderText } = render(<ChatComponent />);

    const input = getByPlaceholderText('Type message...');
    const sendButton = getByRole('button', { name: /send/i });

    userEvent.type(input, 'Test message');
    userEvent.click(sendButton);

    expect(mockSocket.emit).toHaveBeenCalledWith('send_message', {
      text: 'Test message'
    });
  });

  test('disconnects socket on unmount', () => {
    const { unmount } = render(<ChatComponent />);
    unmount();
    expect(mockSocket.disconnect).toHaveBeenCalled();
  });
});
```

### ✅ Pattern 2: Socket.IO Mock Server (Integration Tests)

```typescript
// test-utils/mockSocketServer.ts
import { Server } from 'socket.io';
import { createServer } from 'http';

export const createMockSocketServer = (port: number = 3001) => {
  const httpServer = createServer();
  const io = new Server(httpServer, {
    cors: { origin: '*' }
  });

  const messages: any[] = [];

  io.on('connection', (socket) => {
    // Echo messages back
    socket.on('send_message', (data) => {
      messages.push(data);
      io.emit('message', data);
    });
  });

  httpServer.listen(port);

  return {
    io,
    httpServer,
    messages,
    close: () => {
      io.close();
      httpServer.close();
    }
  };
};
```

**Integration Test:**
```typescript
import { createMockSocketServer } from './test-utils/mockSocketServer';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChatComponent from './ChatComponent';

describe('ChatComponent Integration', () => {
  let server: ReturnType<typeof createMockSocketServer>;

  beforeAll(() => {
    server = createMockSocketServer(3001);
  });

  afterAll(() => {
    server.close();
  });

  test('sends and receives messages through real socket', async () => {
    render(<ChatComponent serverUrl="http://localhost:3001" />);

    await waitFor(() => {
      expect(screen.getByText(/connected/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText('Type message...');
    const sendButton = screen.getByRole('button', { name: /send/i });

    userEvent.type(input, 'Integration test message');
    userEvent.click(sendButton);

    await waitFor(() => {
      expect(screen.getByText('Integration test message')).toBeInTheDocument();
    });

    expect(server.messages).toHaveLength(1);
    expect(server.messages[0].text).toBe('Integration test message');
  });
});
```

### ✅ Pattern 3: Test Custom Hooks

```typescript
import { renderHook, act, waitFor } from '@testing-library/react';
import { mockSocket } from 'socket.io-client';
import { useAuthenticatedSocket } from './useAuthenticatedSocket';

describe('useAuthenticatedSocket', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem('authToken', 'test-token');
  });

  test('authenticates with token from localStorage', () => {
    renderHook(() => useAuthenticatedSocket('http://localhost:3000'));

    expect(io).toHaveBeenCalledWith('http://localhost:3000', {
      auth: { token: 'test-token' }
    });
  });

  test('sets authenticated to true on connect', async () => {
    const { result } = renderHook(() =>
      useAuthenticatedSocket('http://localhost:3000')
    );

    // Find connect handler
    const connectHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'connect'
    )?.[1];

    act(() => {
      connectHandler();
    });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  test('sets error on connect_error', async () => {
    const { result } = renderHook(() =>
      useAuthenticatedSocket('http://localhost:3000')
    );

    const errorHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'connect_error'
    )?.[1];

    act(() => {
      errorHandler(new Error('Auth failed'));
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Auth failed');
      expect(result.current.isAuthenticated).toBe(false);
    });
  });
});
```

### ✅ Pattern 4: E2E Testing with Playwright/Cypress

**Cypress Example:**
```typescript
// cypress/e2e/chat.cy.ts
describe('Chat Application', () => {
  beforeEach(() => {
    cy.visit('http://localhost:3000');
    cy.login(); // Custom command to authenticate
  });

  it('sends and receives messages in real-time', () => {
    // Open in two "tabs" (windows)
    cy.visit('http://localhost:3000');

    cy.get('[data-testid="message-input"]').type('Hello from Cypress');
    cy.get('[data-testid="send-button"]').click();

    // Verify message appears
    cy.contains('Hello from Cypress').should('be.visible');

    // Open another window and verify message syncs
    cy.window().then((win) => {
      const newWindow = win.open('http://localhost:3000');
      cy.wrap(newWindow).its('document').should('exist');
      cy.wrap(newWindow).its('document').contains('Hello from Cypress');
    });
  });

  it('shows reconnection status when network lost', () => {
    // Simulate network failure
    cy.window().then((win) => {
      win.dispatchEvent(new Event('offline'));
    });

    cy.contains(/reconnecting/i).should('be.visible');

    // Restore network
    cy.window().then((win) => {
      win.dispatchEvent(new Event('online'));
    });

    cy.contains(/connected/i).should('be.visible');
  });
});
```

---

## Complete Production-Ready Pattern

Here's a full example combining all patterns:

```typescript
// hooks/useProductionSocket.ts
import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

type SocketStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

type QueuedMessage = {
  id: string;
  event: string;
  data: any;
  timestamp: number;
};

export const useProductionSocket = (url: string) => {
  const socketRef = useRef<Socket | null>(null);
  const [status, setStatus] = useState<SocketStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueuedMessage[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('authToken');

    if (!token) {
      setStatus('error');
      setError('No authentication token');
      return;
    }

    const socket = io(url, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });

    // Connection events
    socket.on('connect', () => {
      console.log('Connected to WebSocket');
      setStatus('connected');
      setError(null);

      // Flush queue
      queue.forEach((msg) => {
        socket.emit(msg.event, msg.data);
      });
      setQueue([]);
    });

    socket.on('disconnect', (reason) => {
      console.log('Disconnected:', reason);
      setStatus('disconnected');
    });

    socket.on('connect_error', (err) => {
      console.error('Connection error:', err.message);
      setStatus('error');
      setError(err.message);
    });

    socket.io.on('reconnect_attempt', () => {
      setStatus('connecting');
    });

    socket.io.on('reconnect_failed', () => {
      setStatus('error');
      setError('Failed to reconnect after multiple attempts');
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [url]);

  const emit = useCallback((event: string, data: any, callback?: (response: any) => void) => {
    const socket = socketRef.current;

    if (!socket) {
      console.warn('Socket not initialized');
      return;
    }

    if (socket.connected) {
      // Send immediately
      if (callback) {
        socket.emit(event, data, callback);
      } else {
        socket.emit(event, data);
      }
    } else {
      // Queue for later
      console.log('Queueing message:', event);
      setQueue((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          event,
          data,
          timestamp: Date.now()
        }
      ]);
    }
  }, []);

  const on = useCallback((event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.on(event, handler);
    return () => socketRef.current?.off(event, handler);
  }, []);

  return {
    socket: socketRef.current,
    status,
    error,
    queueSize: queue.length,
    emit,
    on
  };
};

// Usage
function ProductionChatApp() {
  const { socket, status, error, queueSize, emit, on } = useProductionSocket('http://localhost:3000');
  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {
    if (!socket) return;

    const cleanup = on('message', (data) => {
      setMessages((prev) => [...prev, data]);
    });

    return cleanup;
  }, [socket, on]);

  const sendMessage = (text: string) => {
    emit('send_message', { text }, (response) => {
      if (response.success) {
        console.log('Message sent successfully');
      }
    });
  };

  return (
    <div>
      {/* Status indicator */}
      <div className={`status-${status}`}>
        {status === 'connected' && '✓ Connected'}
        {status === 'connecting' && '⟳ Connecting...'}
        {status === 'disconnected' && '✗ Disconnected'}
        {status === 'error' && `✗ Error: ${error}`}
        {queueSize > 0 && ` (${queueSize} queued)`}
      </div>

      {/* Messages */}
      <div className="messages">
        {messages.map((msg, i) => (
          <div key={i}>{msg.text}</div>
        ))}
      </div>

      {/* Input */}
      <input
        onSubmit={(text) => sendMessage(text)}
        disabled={status === 'error'}
      />
    </div>
  );
}
```

---

## Key Takeaways

### Authentication
- ✅ Use `auth` option in Socket.IO (secure)
- ✅ Validate tokens in middleware on server
- ✅ Handle token expiration gracefully
- ❌ Never put tokens in URL query params

### Reconnection
- ✅ Use Socket.IO's built-in reconnection (exponential backoff)
- ✅ Show connection status to users
- ✅ Sync state after reconnection
- ✅ Set reasonable max attempts (5-10)

### Offline Queue
- ✅ Queue messages when disconnected
- ✅ Flush queue when reconnected
- ✅ Show pending/failed status to users
- ✅ Allow retry for failed messages
- ⚠️ Consider persisting queue to localStorage for critical operations

### Testing
- ✅ Mock socket.io-client for unit tests
- ✅ Use real Socket.IO server for integration tests
- ✅ Test hooks with @testing-library/react
- ✅ E2E test with Cypress/Playwright for critical flows
- ✅ Test connection/disconnection scenarios

---

## Interview Talking Points

> "In production WebSocket applications, I focus on four key areas:
>
> **Authentication:** I use Socket.IO's `auth` option to send tokens securely during the handshake, validate them in middleware on the server, and handle token expiration with refresh flows.
>
> **Reconnection:** Socket.IO provides built-in exponential backoff reconnection. I surface connection status to users with clear UI indicators and sync any missed state after reconnecting.
>
> **Offline handling:** I queue messages when disconnected and flush the queue on reconnect. For critical apps, I use optimistic updates with pending/failed status and allow users to retry.
>
> **Testing:** I mock socket.io-client for unit tests, spin up real Socket.IO servers for integration tests, and use Cypress for E2E testing of connection scenarios. The key is testing both the happy path and failure cases like disconnections."

---

**Last Updated:** 2025-12-19
**Use Case:** Production WebSocket patterns for senior frontend developers
