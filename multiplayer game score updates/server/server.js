const { createServer } = require('http');
const { Server } = require('socket.io');

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
  },
});

const playerScores = [];

io.on('connection', (socket) => {
  socket.emit('get_scores', playerScores);

  socket.on('update_scores', (data) => {
    console.log(data);

    playerScores.push({ ...data, socketId: socket.id });

    io.emit('get_scores', playerScores);
  });

  // setInterval(() => {
  //   socket.emit('get_scores', playerScores);
  // }, 5000);
});

httpServer.listen(3000, () => {
  console.log('Server is connected!');
});
