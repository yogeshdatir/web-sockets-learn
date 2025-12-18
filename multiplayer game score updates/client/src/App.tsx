/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import './App.css';
import { io, Socket } from 'socket.io-client';

function App() {
  const [data, setData] = useState({});
  const [playerScores, setPlayerScores] = useState([]);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const newSocket = io('http://localhost:3000');
    socketRef.current = newSocket;

    // newSocket.on('connect', () => {
    //   console.log('here', newSocket.id);
    // });

    newSocket.on('get_scores', (scores) => {
      // console.log({ scores });
      setPlayerScores(scores);
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) =>
    setData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = () => {
    if (socketRef.current) {
      socketRef.current.emit('update_scores', data);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <h1>Multiplayer game score</h1>
      <input
        name="name"
        placeholder="Enter player name..."
        type="text"
        onChange={handleChange}
      />
      <input
        name="score"
        placeholder="Enter player score..."
        type="number"
        onChange={handleChange}
      />
      <button onClick={handleSubmit}>Publish Score</button>

      <table>
        <thead>
          <tr>
            <th>Player Name</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {playerScores.map((scoreData: any, index) => {
            return (
              <tr key={index}>
                <td>{scoreData.name}</td>
                <td>{scoreData.score}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default App;
