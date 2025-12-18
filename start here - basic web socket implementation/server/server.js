const { createServer } = require('http');
const { Server } = require('socket.io');

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: 'http://127.0.0.1:5500',
  },
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.emit('message', 'Hello from server');

  socket.on('message', (data) => {
    console.log('Received from client:', data);
  });
});

httpServer.listen(3000, () => {
  console.log('Server is connected!');
});
