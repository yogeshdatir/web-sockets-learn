const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to server with ID:', socket.id);
});

socket.on('message', (data) => {
  console.log('Received from server:', data);

  socket.emit('message', 'Hello from client');
});
