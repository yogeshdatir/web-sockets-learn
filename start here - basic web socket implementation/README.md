# Basic WebSocket Implementation

**Start here** - The simplest possible Socket.IO setup with vanilla JavaScript.

## What This Is

This is the **bare minimum** WebSocket implementation to understand the core concepts:
- Server creates a Socket.IO server
- Client connects via CDN
- Bi-directional communication (client ↔ server)

## Structure

```
├── server/
│   ├── server.js       ← Socket.IO server
│   └── package.json
└── client/
    ├── index.html      ← Loads Socket.IO via CDN
    └── index.js        ← Client-side WebSocket code
```

## How to Run

### 1. Start the Server

```bash
cd server
yarn install  # or npm install
node server.js
```

Server runs on `http://localhost:3000`

### 2. Open the Client

Open `client/index.html` with **Live Server** (VS Code extension) or any static server.

**Important:** Must use Live Server (runs on `http://127.0.0.1:5500`) - opening directly (`file://`) won't work due to CORS.

### 3. Check Console

Open browser DevTools → Console to see the messages:
- Client: "Connected to server with ID: [socket-id]"
- Client: "Received from server: Hello from server"
- Server: "Client connected: [socket-id]"
- Server: "Received from client: Hello from client"

## How It Works

### Server (`server.js`)

```javascript
const io = new Server(httpServer, {
  cors: { origin: 'http://127.0.0.1:5500' }  // Allow Live Server
});

io.on('connection', (socket) => {
  // When a client connects
  socket.emit('message', 'Hello from server');  // Send to client

  socket.on('message', (data) => {
    // Receive from client
    console.log(data);
  });
});
```

**Key Points:**
- `io` = Server instance (manages all connections)
- `socket` = Individual client connection
- `socket.emit()` = Send to THIS client
- `io.emit()` = Broadcast to ALL clients

### Client (`index.js`)

```javascript
const socket = io('http://localhost:3000');  // Connect to server

socket.on('connect', () => {
  // When connected
  console.log('Connected:', socket.id);
});

socket.on('message', (data) => {
  // Receive from server
  console.log(data);

  socket.emit('message', 'Hello from client');  // Send to server
});
```

## Next Steps

Once you understand this basic setup, see:

1. **`../multiplayer game score updates/`** - React implementation with state management
2. **`../REALTIME_ARCHITECTURE_GUIDE.md`** - When to use WebSockets vs alternatives
3. **`../WEBSOCKET_REAL_WORLD_PATTERNS.md`** - Production patterns (auth, reconnection, testing)

## Common Beginner Mistakes (Avoided Here)

✅ **Named server instance `io` (not `socket`)** - Prevents variable shadowing
✅ **CORS configured** - Allows client to connect from different origin
✅ **Clear console logs** - Shows what's happening
✅ **No unused parameters** - Clean, correct code

---

**This is your reference for understanding WebSocket basics without React complexity.**
